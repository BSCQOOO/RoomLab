<script setup lang="ts">
import {computed,ref,shallowRef,watch,onUnmounted} from 'vue'
import {useRouter} from 'vue-router'
import PlanPreview from './PlanPreview.vue'
import {warmWholeHomePreviews} from '../services/homePreviews'
import {homeTemplates,homeArea,generateWholeHome} from '../editor/wholeHome'
import {signedArea} from '../editor/geometry'
import {useProjects} from '../stores/projects'
import {loadFurniture} from '../services/resources'
const props=withDefaults(defineProps<{previewEnabled?:boolean}>(),{previewEnabled:true})
const router=useRouter(),store=useProjects(),selected=ref(homeTemplates[1].id),name=ref('我的整屋'),area=ref(Math.round(homeArea(homeTemplates[1])*10)/10),furnished=ref(true),busy=ref(false),error=ref('')
const template=computed(()=>homeTemplates.find(t=>t.id===selected.value)!)
const base=computed(()=>homeArea(template.value))
const areaSchedule=computed(()=>{
 const target=Number(area.value),ratio=target/base.value
 if(!Number.isFinite(ratio)||ratio<.9||ratio>1.5)return []
 return template.value.rooms.map(r=>({name:r.name,area:Math.abs(signedArea(r.polygon))/10000*ratio}))
})
function change(id:string){selected.value=id;area.value=Math.round(homeArea(template.value)*10)/10}
let ctrl:AbortController|undefined
async function create(){if(busy.value)return;busy.value=true;error.value='';const controller=new AbortController();ctrl=controller
 try{const resources=furnished.value?await loadFurniture(controller.signal):[];if(controller.signal.aborted)return;const plan=generateWholeHome(selected.value,Number(area.value),resources,furnished.value);const p=store.createWithPlan(name.value,plan);void router.push({name:'editor',params:{id:p.id},query:{quick:plan.skipped.length?'partial':'complete',fit:'1'}})}
 catch(e){if(!controller.signal.aborted)error.value=e instanceof Error?e.message:'整屋生成失败'}finally{busy.value=false}
}
onUnmounted(()=>ctrl?.abort())
type HomePlan=ReturnType<typeof generateWholeHome>
const previews=shallowRef<(HomePlan|undefined)[]>(homeTemplates.map(()=>undefined)),previewError=ref('')
let disposed=false,frame=0,timer=0,revision=0
async function renderPreviews(){
 const token=++revision
 if(!props.previewEnabled)return
 try{const plans=await warmWholeHomePreviews();if(disposed||token!==revision)return
  function render(i:number){if(disposed||token!==revision||i>=plans.length)return;frame=requestAnimationFrame(()=>{timer=window.setTimeout(()=>{if(disposed||token!==revision)return;const next=[...previews.value];next[i]=plans[i];previews.value=next;render(i+1)},0)})}
  render(0)
 }catch{if(!disposed)previewError.value='户型预览暂不可用，仍可生成方案。'}
}
watch(()=>props.previewEnabled,()=>void renderPreviews(),{immediate:true})
onUnmounted(()=>{disposed=true;revision++;cancelAnimationFrame(frame);window.clearTimeout(timer)})
</script>
<template><div class="whole-home"><div class="home-template-grid" role="group" aria-label="整屋户型"><button v-for="(t,i) in homeTemplates" :key="t.id" type="button" :aria-pressed="selected===t.id" @click="change(t.id)"><div class="home-preview-frame"><PlanPreview v-if="previews[i]" :plan="previews[i]!"/><span v-else class="home-preview-placeholder">户型预览</span></div><strong>{{t.name}}</strong><span>{{homeArea(t).toFixed(1)}} m² · {{t.rooms.length}} 个空间</span></button></div>
<p v-if="previewError" role="status">{{previewError}}</p><form class="whole-form" @submit.prevent="create"><label>整屋方案名称<input v-model="name" required maxlength="60"></label><label>目标面积（m²）<input v-model.number="area" type="number" :min="Math.ceil(base*.9*10)/10" :max="Math.floor(base*1.5*10)/10" step=".1" required></label><label class="furnish-check"><input v-model="furnished" type="checkbox">自动布置家具</label><button class="button primary" :disabled="busy||!!store.error.value">{{busy?'正在生成…':'生成整屋方案'}}</button></form><p v-if="error" role="alert">{{error}}</p><details v-if="areaSchedule.length" class="area-schedule"><summary>查看各空间面积</summary><dl><div v-for="r in areaSchedule" :key="r.name"><dt>{{r.name}}</dt><dd>{{r.area.toFixed(1)}} m²</dd></div></dl></details><p class="method-note">面积按墙中心线估算，含图中阳台；仅用于布局方案，不作施工依据。</p></div></template>
<style scoped>.home-template-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.home-template-grid button{display:grid;gap:5px;text-align:left;min-width:0;border:1px solid var(--line);border-radius:14px;padding:8px;background:#f5f5f7}.home-template-grid button[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent);background:var(--accent-soft)}.home-template-grid svg{width:100%;height:108px}.home-template-grid strong{font-size:13px}.home-template-grid span{font-size:12px;color:var(--muted)}.whole-form{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}.whole-form label{display:grid;gap:6px;font-size:13px}.whole-form .furnish-check{display:flex;align-items:center;grid-column:1/-1}.whole-form .button{grid-column:1/-1}.method-note{font-size:12px;margin-top:12px}.whole-home [role=alert]{color:var(--danger)}@media(max-width:500px){.home-template-grid{grid-template-columns:1fr}.home-template-grid button{grid-template-columns:100px 1fr;align-items:center}.home-template-grid svg{grid-row:span 2;height:80px}.whole-form{grid-template-columns:1fr}}.home-template-grid button{background:#fff;padding:10px}.home-template-grid :deep(.plan-preview){width:100%;height:auto;aspect-ratio:1.25;border:0}.home-template-grid strong{font-size:14px}.home-template-grid span{font-size:13px}

.home-preview-frame{width:100%;aspect-ratio:1.25;min-width:0;overflow:hidden;border-radius:8px;background:#f0f0f3;display:grid;place-items:center}.home-preview-frame :deep(.plan-preview){width:100%;height:100%;aspect-ratio:auto;animation:preview-in .2s ease-out both}.home-preview-placeholder{font-size:12px;color:var(--muted)}@keyframes preview-in{from{opacity:.4}to{opacity:1}}@media(max-width:500px){.home-preview-frame{grid-row:span 2;aspect-ratio:1.25}}@media(prefers-reduced-motion:reduce){.home-preview-frame :deep(.plan-preview){animation:none}}
.area-schedule{font-size:13px;margin-top:12px}.area-schedule summary{cursor:pointer;color:var(--muted)}.area-schedule dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:5px 16px;margin:8px 0}.area-schedule dl div{display:flex;justify-content:space-between;gap:8px}.area-schedule dd{margin:0;font-variant-numeric:tabular-nums}
</style>
