<script setup lang="ts">
import { computed,ref,nextTick,onUnmounted,defineAsyncComponent,type DeepReadonly } from 'vue'
import { useRouter } from 'vue-router'
import { useProjects } from '../stores/projects'
import type {Project} from '../models/project'
import {exportProjectText,parseProjectFile,validateProject} from '../services/projectValidation'
import SectionHeading from '../components/SectionHeading.vue'
import ResourceState from '../components/ResourceState.vue'
import WholeHomeDesign from '../components/WholeHomeDesign.vue'
import LiquidTabs from '../components/LiquidTabs.vue'
import QuickDesign from '../components/QuickDesign.vue'
import UiIcon from '../components/UiIcon.vue'
import PlanPreview from '../components/PlanPreview.vue'
import ProjectVersions from '../components/ProjectVersions.vue'
const RenderedPlan=defineAsyncComponent(()=>import('../components/RenderedPlan.vue'))
const previewModes=ref<Record<string,string>>({}),previewOptions=[{id:'2d',label:'2D'},{id:'render',label:'渲染'}]
const router=useRouter(),store=useProjects(),name=ref(''),query=ref(''),message=ref(''),notice=ref(''),versionId=ref(''),fileInput=ref<HTMLInputElement>(),importing=ref(false)
const list=computed(()=>[...store.projects.value].filter(p=>p.name.includes(query.value.trim())).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)))
const createDialog=ref<HTMLDialogElement>(),createMode=ref<'blank'|'room'|'whole'>('blank')
const createTitle=computed(()=>({blank:'新建空白方案',room:'单间快速设计',whole:'整屋快速生成'})[createMode.value])
const dialogOpen=ref(false)
function openCreate(mode:typeof createMode.value){if(store.error.value)return;message.value='';createMode.value=mode;createDialog.value?.showModal();dialogOpen.value=true}
// Warm only inside an open dialog, and only off the main thread. Keep the
// whole-home panel alive across its tabs; dismissing the dialog releases it.
const canWarmPreviews=typeof Worker!=='undefined'
let resizeMotion:Animation|undefined,resizeToken=0
const modes=[{id:'blank',label:'空白方案'},{id:'room',label:'单间快速设计'},{id:'whole',label:'整屋快速生成'}]
function resetResize(){resizeToken++;resizeMotion?.cancel();resizeMotion=undefined;createDialog.value?.removeAttribute('data-resizing')}
async function switchMode(mode:string){
 if(mode!=='blank'&&mode!=='room'&&mode!=='whole'||mode===createMode.value)return
 const el=createDialog.value;if(!el)return;const old=el.getBoundingClientRect(),token=++resizeToken
 resizeMotion?.cancel();resizeMotion=undefined;el.removeAttribute('data-resizing')
 createMode.value=mode
 await nextTick();if(token!==resizeToken||!el.open)return
 const dest=el.getBoundingClientRect()
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 // Lay the content out once at its real size. FLIP uses the compositor
 // instead of laying out a dialog full of SVGs on every animation frame.
 if(!dest.width||!dest.height)return
 el.dataset.resizing='true'
 const from='translate('+(old.x-dest.x)+'px,'+(old.y-dest.y)+'px) scale('+(old.width/dest.width)+','+(old.height/dest.height)+')'
 const motion=el.animate([{transform:from,transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{duration:240,easing:'cubic-bezier(.22,.75,.25,1)'})
 resizeMotion=motion
 void motion.finished.then(()=>{if(token===resizeToken){el.removeAttribute('data-resizing');resizeMotion=undefined}},()=>{})
}
function closeCreate(){resetResize();createDialog.value?.close()}
function onCreateClosed(){dialogOpen.value=false;resetResize();createMode.value='blank'}
onUnmounted(resetResize)
const versionProject=computed(()=>store.projects.value.find(p=>p.id===versionId.value))
function act(fn:()=>void){message.value='';notice.value='';try{fn()}catch(e){message.value=e instanceof Error?e.message:'操作失败'}}
function create(){act(()=>{const p=store.create(name.value);name.value='';closeCreate();void router.push({name:'editor',params:{id:p.id}})})}
function remove(id:string,label:string){if(!window.confirm('删除方案「'+label+'」？此操作无法撤销。'))return;act(()=>{store.remove(id);if(versionId.value===id)versionId.value='';notice.value='方案已删除'})}
function duplicate(id:string){act(()=>{const p=store.duplicate(id);notice.value='已创建独立副本：'+p.name;query.value=''})}
function download(project:DeepReadonly<Project>){act(()=>{const text=exportProjectText(validateProject(project));const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=project.name.replace(/[\\/:*?"<>|]/g,'_')+'.roomlab.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notice.value='已生成方案文件'})}
async function importFile(e:Event){const input=e.target as HTMLInputElement,file=input.files?.[0];if(!file)return;message.value='';notice.value='';importing.value=true;try{if(file.size>8_000_000)throw new Error('文件超过 8 MB');const p=store.importProject(parseProjectFile(await file.text()));notice.value='已导入方案：'+p.name;query.value=''}catch(e){message.value=e instanceof Error?e.message:'导入失败'}finally{input.value='';importing.value=false}}
function snapshot(label:string){if(versionId.value)act(()=>{store.createSnapshot(versionId.value,label);notice.value='快照已保存'})}
function restore(sid:string){if(!versionId.value||!window.confirm('恢复将替换当前布局，建议先保存当前快照。继续？'))return;act(()=>{store.restoreSnapshot(versionId.value,sid);notice.value='已恢复历史版本'})}
function deleteSnapshot(sid:string){if(!versionId.value||!window.confirm('删除此历史快照？'))return;act(()=>store.deleteSnapshot(versionId.value,sid))}
</script>
<template><section class="content-page projects-page">
<SectionHeading title="我的方案"/><input ref="fileInput" data-testid="project-import" type="file" accept=".json,application/json" hidden @change="importFile">
<button class="project-fab" aria-label="新增方案" title="新增方案" :disabled="!!store.error.value" @click="openCreate('blank')"><UiIcon name="plus" :size="27"/><span>新增方案</span></button>
<dialog ref="createDialog" class="create-dialog" :data-mode="createMode" aria-labelledby="create-dialog-title" @close="onCreateClosed"><header class="create-dialog-header"><h2 id="create-dialog-title">{{createTitle}}</h2><button type="button" aria-label="关闭新增弹窗" @click="closeCreate">×</button></header><LiquidTabs class="create-dialog-tabs" :model-value="createMode" :options="modes" label="创建类型" @change="switchMode"/><div v-if="createMode!=='whole'" :key="createMode" class="create-mode-content"><form v-if="createMode==='blank'" class="create-form" @submit.prevent="create"><label for="project-name">方案名称</label><input id="project-name" v-model="name" maxlength="60" required placeholder="例如：南向公寓"><button class="button primary" :disabled="!!store.error.value">创建方案</button><p v-if="message" role="alert" class="error-text">{{message}}</p></form><QuickDesign v-else/></div>
<div v-if="dialogOpen" v-show="createMode==='whole'" class="create-mode-content"><WholeHomeDesign :preview-enabled="canWarmPreviews||createMode==='whole'"/></div><button class="button secondary import-dialog" :disabled="importing||!!store.error.value" @click="closeCreate();fileInput?.click()"><UiIcon name="upload"/>导入方案 JSON</button></dialog>
<p v-if="message&&!createDialog?.open" role="alert" class="error-text">{{message}}</p><p v-if="notice" role="status" class="project-notice">{{notice}}</p>
<div class="project-list-heading"><h2>全部方案 <span>{{list.length}}</span></h2><label class="search-label"><UiIcon name="search"/><span class="sr-only">查找方案</span><input v-model="query" placeholder="输入方案名称" aria-label="查找方案"></label></div>
<ResourceState :error="store.error.value" :empty="!list.length" empty-text="没有符合条件的方案，创建一个新方案开始设计。" @retry="store.reload"><div class="project-grid"><article v-for="p in list" :key="p.id" class="surface project-card"><div class="project-visual"><RouterLink class="project-image" :to="{name:'editor',params:{id:p.id}}" :aria-label="'预览 '+p.name"><Suspense v-if="(p.walls.length||p.furniture.length)&&previewModes[p.id]==='render'"><RenderedPlan :plan="p"/><template #fallback><PlanPreview :plan="p"/></template></Suspense><PlanPreview v-else-if="p.walls.length||p.furniture.length" :plan="p"/><span v-else class="empty-plan"><UiIcon name="plan" :size="48"/></span></RouterLink><LiquidTabs v-if="p.walls.length||p.furniture.length" class="preview-mode" :options="previewOptions" :model-value="previewModes[p.id]??'2d'" :label="'预览样式 '+p.name" @change="previewModes[p.id]=$event"/></div><div class="project-card-body"><h2>{{p.name}}</h2><p>{{p.walls.length}} 墙段 · {{p.openings.length}} 门窗 · {{p.furniture.length}} 家具</p><time :datetime="p.updatedAt">{{new Date(p.updatedAt).toLocaleDateString('zh-CN')}}</time><RouterLink class="button primary project-open" :to="{name:'editor',params:{id:p.id}}">打开方案<UiIcon name="arrow" :size="17"/></RouterLink><div class="project-actions"><button @click="duplicate(p.id)" title="复制方案"><UiIcon name="copy" :size="17"/>复制方案</button><button @click="versionId=versionId===p.id?'':p.id"><UiIcon name="clock" :size="17"/>历史版本 ({{p.snapshots.length}})</button><button @click="download(p)"><UiIcon name="download" :size="17"/>导出 JSON</button><button class="delete-action" @click="remove(p.id,p.name)"><UiIcon name="trash" :size="17"/>删除</button></div></div></article></div></ResourceState>
<div v-if="versionProject" class="project-history"><h2>{{versionProject.name}} / 版本管理</h2><ProjectVersions :snapshots="versionProject.snapshots" @create="snapshot" @restore="restore" @remove="deleteSnapshot"/></div></section></template>
<style scoped>.project-head-actions{display:flex;gap:8px}.project-create-grid{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.6fr);gap:16px}.create-heading{display:flex;align-items:center;gap:12px;margin-bottom:20px}.create-heading h2{margin:0;font-size:18px}.section-icon{width:40px;height:40px;display:grid;place-items:center;background:var(--sage-light);color:var(--sage);border-radius:10px}.create-form{display:grid;gap:8px}.create-form label{font-size:14px}.create-form .button{margin-top:8px}.project-list-heading{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin:32px 0 16px}.project-list-heading h2{font-size:21px}.project-list-heading h2 span{font-size:14px;font-weight:400;color:var(--muted);margin-left:6px}.project-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:16px}.project-card{padding:0;overflow:hidden}.project-image{display:grid;place-items:center;background:#f0f0f3;aspect-ratio:1.65;overflow:hidden}.project-image :deep(svg){width:100%;height:100%;border:0;border-radius:0}.empty-plan{display:grid;place-items:center;width:100%;height:100%;color:var(--sage);background-image:linear-gradient(#dcdce1 1px,transparent 1px),linear-gradient(90deg,#dcdce1 1px,transparent 1px);background-size:18px 18px}.project-card-body{padding:16px}.project-card h2{margin:0 0 6px;overflow-wrap:anywhere}.project-card p,.project-card time{font-size:14px;color:var(--muted)}.project-card time{display:block;margin-top:5px}.project-open{display:flex;margin-top:16px;justify-content:space-between}.project-actions{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:12px}.project-actions button{display:flex;align-items:center;gap:7px;text-align:left;min-height:44px;padding:8px;border:0;border-radius:8px;background:var(--panel-soft);font-size:13px;color:var(--ink)}.project-actions button:hover{background:var(--sage-light)}.project-actions .delete-action{color:var(--danger)}.project-history{margin-top:24px}.project-notice{margin-top:12px;color:var(--sage)}.sr-only{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}@media(max-width:900px){.project-create-grid{grid-template-columns:1fr}.project-list-heading{margin-top:24px}}
.projects-page{padding-bottom:110px}.quick-entry-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:760px}.quick-entry{display:flex;align-items:center;gap:12px;border:1px solid var(--line);background:var(--panel);border-radius:16px;padding:12px 14px;text-align:left;min-width:0;min-height:66px}.quick-entry:hover{border-color:var(--accent)}.quick-entry .entry-icon{flex:none;width:42px;height:42px;border-radius:12px;background:#f5f5f7;color:var(--accent);display:grid;place-items:center}.quick-entry>span:nth-child(2){flex:1;display:grid;gap:2px;min-width:0}.quick-entry strong{font-size:15px;font-weight:600}.quick-entry>span:nth-child(2)>span{font-size:12px;color:var(--muted)}.quick-entry>svg{flex:none;color:var(--muted)}.project-list-heading{margin:24px 0 14px}.project-fab{position:fixed;z-index:8;bottom:28px;right:clamp(20px,4vw,56px);display:flex;align-items:center;gap:6px;padding:13px 19px;border:0;background:var(--accent);color:white;border-radius:999px;box-shadow:0 8px 28px #0066cc30;font-weight:500;font-size:14px}.project-fab:hover{background:var(--accent-hover)}.create-dialog{border:1px solid var(--line);border-radius:24px;width:min(620px,calc(100% - 24px));max-height:calc(100dvh - 24px);padding:24px;background:#fff;color:var(--ink);box-shadow:0 24px 90px #00000024;overflow:auto}.create-dialog::backdrop{background:#00000045;backdrop-filter:blur(3px)}.create-dialog-header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}.create-dialog-header h2{font-size:23px;letter-spacing:-.02em}.create-dialog-header button{border:0;background:#f5f5f7;color:var(--muted);width:36px;height:36px;border-radius:50%;font-size:24px}.create-dialog-tabs{display:flex;gap:4px;border-radius:12px;padding:4px;background:#f5f5f7;margin-bottom:20px}.create-dialog-tabs button{flex:1;border:1px solid transparent;background:transparent;border-radius:9px;color:var(--muted);padding:8px;font-size:14px}.create-dialog-tabs button[aria-pressed=true]{background:#fff;color:var(--accent);border-color:var(--line)}.create-dialog :deep(.quick-panel){border:0;padding:0}.create-dialog :deep(.quick-title){display:none}.project-card{border-radius:20px}.project-actions button{background:transparent}.project-actions button:hover{background:var(--accent-soft)}.project-open{background:#f5f5f7!important;color:var(--accent)!important;border:0}.project-open:hover{background:var(--accent-soft)!important}
@media(max-width:600px){.quick-entry-row{grid-template-columns:1fr;gap:8px}.quick-entry{min-height:58px;padding:8px 12px}.project-fab{right:16px;bottom:16px}.create-dialog{padding:16px}.create-dialog-header h2{font-size:20px}}
.import-dialog{width:100%;margin-top:16px}.project-list-heading{margin-top:0}.create-dialog-tabs button{white-space:normal}
.create-dialog{animation:none!important;margin:auto}.create-dialog-tabs{margin-bottom:20px;display:grid;padding:4px;border-radius:999px}.create-dialog-tabs :deep(button){border:0;border-radius:999px;background:transparent!important;box-shadow:none}.create-dialog-tabs :deep(button[aria-pressed=true]){color:var(--accent);background:transparent!important}.create-mode-content{animation:mode-in 240ms var(--motion-ease) both;min-width:0}.create-mode-content :deep(.button){border-radius:999px}.create-dialog .import-dialog{border-radius:999px}@keyframes mode-in{from{opacity:.45}to{opacity:1}}@media(prefers-reduced-motion:reduce){.create-mode-content{animation:none}}

/* The mode body is measured at its destination width, not repeatedly reflowed
   through every intermediate frame. The shell clips only while resizing. */
.create-dialog{--create-width:min(620px,calc(100dvw - 24px));--create-pad:24px;width:var(--create-width);padding:var(--create-pad);overflow-x:hidden;overflow-y:auto;scrollbar-gutter:stable}
.create-dialog[data-mode=whole]{--create-width:min(940px,calc(100dvw - 24px));width:var(--create-width)}
.create-dialog[data-resizing]{overflow:hidden;scrollbar-gutter:stable}
.create-mode-content{width:calc(var(--create-width) - var(--create-pad) - var(--create-pad) - 8px);max-width:none;animation:mode-in 280ms var(--motion-ease) both}
.create-dialog .create-dialog-tabs,.create-dialog .import-dialog{min-width:0}
@media(max-width:600px){.create-dialog{--create-pad:16px}}
@media(prefers-reduced-motion:reduce){.create-mode-content{animation:none}}
.project-visual{position:relative}.project-image{padding:0}.preview-mode{position:absolute;top:8px;right:8px;width:106px;box-shadow:0 2px 10px #00000012;background:#f5f5f7e8!important;backdrop-filter:blur(6px)}.preview-mode :deep(button){font-size:11px;min-height:27px;padding:4px 5px}.project-image :deep(.rendered-plan){animation:render-enter .18s ease-out both}@keyframes render-enter{from{opacity:.45}to{opacity:1}}@media(prefers-reduced-motion:reduce){.project-image :deep(.rendered-plan){animation:none}}
</style>
