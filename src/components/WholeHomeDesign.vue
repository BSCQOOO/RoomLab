<script setup lang="ts">
import {computed,ref,shallowRef,onMounted,onUnmounted} from 'vue'
import {useRouter} from 'vue-router'
import PlanPreview from './PlanPreview.vue'
import type {Furniture} from '../models/project'
import {homeTemplates,homeArea,generateWholeHome} from '../editor/wholeHome'
import {useProjects} from '../stores/projects'
import {loadFurniture} from '../services/resources'
const router=useRouter(),store=useProjects(),selected=ref(homeTemplates[1].id),name=ref('我的整屋'),area=ref(Math.round(homeArea(homeTemplates[1])*10)/10),furnished=ref(true),busy=ref(false),error=ref('')
const template=computed(()=>homeTemplates.find(t=>t.id===selected.value)!)
const base=computed(()=>homeArea(template.value))
function change(id:string){selected.value=id;area.value=Math.round(homeArea(template.value)*10)/10}
let ctrl:AbortController|undefined
async function create(){if(busy.value)return;busy.value=true;error.value='';const controller=new AbortController();ctrl=controller
 try{const resources=furnished.value?await loadFurniture(controller.signal):[];if(controller.signal.aborted)return;const plan=generateWholeHome(selected.value,Number(area.value),resources,furnished.value);const p=store.createWithPlan(name.value,plan);void router.push({name:'editor',params:{id:p.id},query:{quick:plan.skipped.length?'partial':'complete',fit:'1'}})}
 catch(e){if(!controller.signal.aborted)error.value=e instanceof Error?e.message:'整屋生成失败'}finally{busy.value=false}
}
onUnmounted(()=>ctrl?.abort())
type HomePlan=ReturnType<typeof generateWholeHome>
const previews=shallowRef<(HomePlan|undefined)[]>(homeTemplates.map(()=>undefined)),previewError=ref('')
const previewController=new AbortController()
let frame=0,timer=0
// Yield between independent previews; never compute the whole catalog in the
// dialog's synchronous layout/animation frame.
function schedulePreviews(resources:readonly Furniture[],i=0){
 if(previewController.signal.aborted||i>=homeTemplates.length)return
 frame=requestAnimationFrame(()=>{timer=window.setTimeout(()=>{
  if(previewController.signal.aborted)return
  const t=homeTemplates[i]
  try{const plan=generateWholeHome(t.id,homeArea(t),resources,resources.length>0);const next=[...previews.value];next[i]=plan;previews.value=next}catch{previewError.value='部分户型预览暂不可用'}
  schedulePreviews(resources,i+1)
 },0)})
}
onMounted(async()=>{try{const resources=await loadFurniture(previewController.signal);schedulePreviews(resources)}catch{if(!previewController.signal.aborted){previewError.value='家具预览加载失败，仍可生成空屋。';schedulePreviews([])}}})
onUnmounted(()=>{previewController.abort();cancelAnimationFrame(frame);window.clearTimeout(timer)})
</script>
<template><div class="whole-home"><div class="home-template-grid" role="group" aria-label="整屋户型"><button v-for="(t,i) in homeTemplates" :key="t.id" type="button" :aria-pressed="selected===t.id" @click="change(t.id)"><div class="home-preview-frame"><PlanPreview v-if="previews[i]" :plan="previews[i]!"/><span v-else class="home-preview-placeholder">户型预览</span></div><strong>{{t.name}}</strong><span>{{homeArea(t).toFixed(1)}} m² · {{t.rooms.length}} 个空间</span></button></div>
<p v-if="previewError" role="status">{{previewError}}</p><form class="whole-form" @submit.prevent="create"><label>整屋方案名称<input v-model="name" required maxlength="60"></label><label>目标面积（m²）<input v-model.number="area" type="number" :min="Math.ceil(base*.9*10)/10" :max="Math.floor(base*1.5*10)/10" step=".1" required></label><label class="furnish-check"><input v-model="furnished" type="checkbox">自动布置家具</label><button class="button primary" :disabled="busy||!!store.error.value">{{busy?'正在生成…':'生成整屋方案'}}</button></form><p v-if="error" role="alert">{{error}}</p><p class="method-note">中心线面积近似；生成后可自由调整墙体、门窗及家具。</p></div></template>
<style scoped>.home-template-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.home-template-grid button{display:grid;gap:5px;text-align:left;min-width:0;border:1px solid var(--line);border-radius:14px;padding:8px;background:#f5f5f7}.home-template-grid button[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent);background:var(--accent-soft)}.home-template-grid svg{width:100%;height:108px}.home-template-grid strong{font-size:13px}.home-template-grid span{font-size:12px;color:var(--muted)}.whole-form{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}.whole-form label{display:grid;gap:6px;font-size:13px}.whole-form .furnish-check{display:flex;align-items:center;grid-column:1/-1}.whole-form .button{grid-column:1/-1}.method-note{font-size:12px;margin-top:12px}.whole-home [role=alert]{color:var(--danger)}@media(max-width:500px){.home-template-grid{grid-template-columns:1fr}.home-template-grid button{grid-template-columns:100px 1fr;align-items:center}.home-template-grid svg{grid-row:span 2;height:80px}.whole-form{grid-template-columns:1fr}}.home-template-grid button{background:#fff;padding:10px}.home-template-grid :deep(.plan-preview){width:100%;height:auto;aspect-ratio:1.25;border:0}.home-template-grid strong{font-size:14px}.home-template-grid span{font-size:13px}

.home-preview-frame{width:100%;aspect-ratio:1.25;min-width:0;overflow:hidden;border-radius:8px;background:#f0f0f3;display:grid;place-items:center}.home-preview-frame :deep(.plan-preview){width:100%;height:100%;aspect-ratio:auto;animation:preview-in .2s ease-out both}.home-preview-placeholder{font-size:12px;color:var(--muted)}@keyframes preview-in{from{opacity:.4}to{opacity:1}}@media(max-width:500px){.home-preview-frame{grid-row:span 2;aspect-ratio:1.25}}@media(prefers-reduced-motion:reduce){.home-preview-frame :deep(.plan-preview){animation:none}}
</style>
