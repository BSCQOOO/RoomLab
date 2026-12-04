<script setup lang="ts">
import { computed,ref,type DeepReadonly } from 'vue'
import { useRouter } from 'vue-router'
import { useProjects } from '../stores/projects'
import type {Project} from '../models/project'
import {exportProjectText,parseProjectFile,validateProject} from '../services/projectValidation'
import SectionHeading from '../components/SectionHeading.vue'
import ResourceState from '../components/ResourceState.vue'
import QuickDesign from '../components/QuickDesign.vue'
import ProjectVersions from '../components/ProjectVersions.vue'
const router=useRouter(),store=useProjects(),name=ref(''),query=ref(''),message=ref(''),notice=ref(''),versionId=ref(''),fileInput=ref<HTMLInputElement>(),importing=ref(false)
const list=computed(()=>[...store.projects.value].filter(p=>p.name.includes(query.value.trim())).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)))
const versionProject=computed(()=>store.projects.value.find(p=>p.id===versionId.value))
function act(fn:()=>void){message.value='';notice.value='';try{fn()}catch(e){message.value=e instanceof Error?e.message:'操作失败'}}
function create(){act(()=>{const p=store.create(name.value);name.value='';void router.push({name:'editor',params:{id:p.id}})})}
function remove(id:string,label:string){if(!window.confirm('删除方案「'+label+'」？此操作无法撤销。'))return;act(()=>{store.remove(id);if(versionId.value===id)versionId.value='';notice.value='方案已删除'})}
function duplicate(id:string){act(()=>{const p=store.duplicate(id);notice.value='已创建独立副本：'+p.name;query.value=''})}
function download(project:DeepReadonly<Project>){act(()=>{const text=exportProjectText(validateProject(project));const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=project.name.replace(/[\\/:*?"<>|]/g,'_')+'.roomlab.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notice.value='已生成方案文件'})}
async function importFile(e:Event){const input=e.target as HTMLInputElement,file=input.files?.[0];if(!file)return;message.value='';notice.value='';importing.value=true;try{if(file.size>8_000_000)throw new Error('文件超过 8 MB');const p=store.importProject(parseProjectFile(await file.text()));notice.value='已导入方案：'+p.name;query.value=''}catch(e){message.value=e instanceof Error?e.message:'导入失败'}finally{input.value='';importing.value=false}}
function snapshot(label:string){if(versionId.value)act(()=>{store.createSnapshot(versionId.value,label);notice.value='快照已保存'})}
function restore(sid:string){if(!versionId.value||!window.confirm('恢复将替换当前布局，建议先保存当前快照。继续？'))return;act(()=>{store.restoreSnapshot(versionId.value,sid);notice.value='已恢复历史版本'})}
function deleteSnapshot(sid:string){if(!versionId.value||!window.confirm('删除此历史快照？'))return;act(()=>store.deleteSnapshot(versionId.value,sid))}
</script>
<template><section class="content-page">
<SectionHeading eyebrow="YOUR STUDIO" title="我的方案" description="创建、复制和管理属于你的空间项目。所有修改保存在当前浏览器。"/>
<form class="inline-form" @submit.prevent="create"><label for="project-name">方案名称</label><input id="project-name" v-model="name" maxlength="60" required placeholder="例如：南向公寓"><button class="button primary" :disabled="!!store.error.value">创建方案</button></form>
<div class="inline-actions"><button class="button secondary" :disabled="importing||!!store.error.value" @click="fileInput?.click()">{{importing?'导入中…':'导入方案 JSON'}}</button><input ref="fileInput" data-testid="project-import" type="file" accept=".json,application/json" hidden @change="importFile"></div>
<p v-if="message" role="alert" class="error-text">{{message}}</p><p v-if="notice" role="status">{{notice}}</p>
<QuickDesign/><label class="search-label">查找方案 <input v-model="query" placeholder="输入方案名称"></label>
<ResourceState :error="store.error.value" :empty="!list.length" empty-text="没有符合条件的方案，创建一个新方案开始设计。" @retry="store.reload"><div class="resource-grid"><article v-for="p in list" :key="p.id" class="surface project-card"><span class="eyebrow">SPACE / PROJECT</span><h2>{{p.name}}</h2><p>{{new Date(p.updatedAt).toLocaleString('zh-CN')}}</p><p>{{p.walls.length}} 墙段 · {{p.openings.length}} 门窗 · {{p.furniture.length}} 家具</p><div class="inline-actions"><RouterLink class="button primary" :to="{name:'editor',params:{id:p.id}}">打开方案</RouterLink><button class="button secondary" @click="duplicate(p.id)">复制方案</button><button class="button secondary" @click="versionId=versionId===p.id?'':p.id">历史版本 ({{p.snapshots.length}})</button><button class="button secondary" @click="download(p)">导出 JSON</button><button class="button secondary" @click="remove(p.id,p.name)">删除</button></div></article></div></ResourceState>
<div v-if="versionProject"><h2 style="margin-top:24px">{{versionProject.name}} / 版本管理</h2><ProjectVersions :snapshots="versionProject.snapshots" @create="snapshot" @restore="restore" @remove="deleteSnapshot"/></div>
</section></template>
