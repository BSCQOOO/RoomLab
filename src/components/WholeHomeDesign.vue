<script setup lang="ts">
import {computed,ref,shallowRef,watch,onUnmounted,useId} from 'vue'
import {useRouter} from 'vue-router'
import PlanPreview from './PlanPreview.vue'
import FurnitureSymbol from './FurnitureSymbol.vue'
import type {Furniture} from '../models/project'
import {generateHomePreviews} from '../services/homePreviews'
import {homeAreaLimits,validHomeRange} from '../editor/homeRange'
import type {GeneratedHome} from '../editor/parametricHome'
import {detectRooms} from '../editor/geometry'
import {useProjects} from '../stores/projects'

const props=withDefaults(defineProps<{previewEnabled?:boolean}>(),{previewEnabled:true})
const router=useRouter(),store=useProjects()
const name=ref('我的整屋'),minArea=ref<number|string>(62),maxArea=ref<number|string>(80),furnished=ref(true),busy=ref(false),error=ref('')
const options=shallowRef<GeneratedHome[]>([]),selected=ref(1)
// Generated placements refer to the same immutable catalogue. Reuse the
// original vector drawing across all three thumbnails instead of mounting
// gradients and paths for every individual chair or bed.
const artPrefix=useId()
const artwork=computed(()=>{
 const unique=new Map<string,Furniture>()
 for(const plan of options.value)for(const f of plan.furniture)if(f.resource)unique.set(f.resource.id,f.resource)
 return [...unique.values()].map((item,i)=>({item,id:artPrefix+'-art-'+i}))
})
const spriteIds=computed(()=>new Map(artwork.value.map(({item,id})=>[item.id,id])))
const selectedPlan=computed(()=>options.value[selected.value])
const areaSchedule=computed(()=>{const plan=selectedPlan.value;return plan?detectRooms(plan.walls).map(r=>({name:plan.roomNames[r.id],area:r.area})):[]})
const seed=ref(Math.trunc(Math.random()*2147483646)+1)
let timer:number|undefined,ctrl:AbortController|undefined
function regenerate(){seed.value=Math.trunc(Math.random()*2147483646)+1}
function stop(){clearTimeout(timer);ctrl?.abort();ctrl=undefined}
async function build(){
 const min=Number(minArea.value),max=Number(maxArea.value)
 const controller=new AbortController();ctrl=controller
 try{const plans=await generateHomePreviews({range:{min,max},furnished:furnished.value,seed:seed.value},controller.signal);if(ctrl===controller)options.value=plans}
 catch(e){if(!controller.signal.aborted)error.value=e instanceof Error?e.message:'整屋生成失败'}
 finally{if(ctrl===controller){busy.value=false;ctrl=undefined}}
}
watch([minArea,maxArea,furnished,seed,()=>props.previewEnabled],(values,previous)=>{
 stop();error.value=''
 if(!props.previewEnabled){busy.value=false;return}
 try{validHomeRange({min:Number(minArea.value),max:Number(maxArea.value)})}
 catch(e){busy.value=false;options.value=[];error.value=e instanceof Error?e.message:'无效的面积区间';return}
 busy.value=true;selected.value=1
 // Keep the last preview visible but unselectable while the replacement is built.
 // Debounce typing only: opening the panel and asking for a new batch should start immediately.
 const editingRange=previous?.[4]&&(values[0]!==previous[0]||values[1]!==previous[1])
 if(editingRange)timer=window.setTimeout(()=>void build(),175);else void build()
},{immediate:true})
onUnmounted(stop)
function create(){
 const plan=selectedPlan.value;if(!plan||busy.value||error.value)return
 try{const p=store.createWithPlan(name.value,plan);void router.push({name:'editor',params:{id:p.id},query:{quick:plan.skipped.length?'partial':'complete',fit:'1'}})}
 catch(e){error.value=e instanceof Error?e.message:'无法保存整屋方案'}
}
</script>
<template><div class="whole-home">
<svg class="thumbnail-sprites" aria-hidden="true" focusable="false"><defs><g v-for="art in artwork" :key="art.item.id" :id="art.id"><FurnitureSymbol :item="art.item"/></g></defs></svg>
<div class="home-template-grid" role="group" aria-label="按面积生成的整屋户型" :aria-busy="busy">
 <button v-for="i in 3" :key="i" type="button" :disabled="busy||!!error||!options[i-1]" :aria-pressed="!!options[i-1]&&selected===i-1" @click="selected=i-1">
  <div class="home-preview-frame"><PlanPreview v-if="options[i-1]" :plan="options[i-1]" :furniture-sprites="spriteIds"/><span v-else class="home-preview-placeholder">{{busy?'正在计算户型…':'户型预览'}}</span></div>
  <strong>{{options[i-1]?.label??('方案 '+i)}}</strong>
  <span>{{options[i-1]? options[i-1].area.toFixed(1)+' m² · '+Object.keys(options[i-1].roomNames).length+' 个空间':'按面积区间生成'}}</span>
 </button>
</div>
<form class="whole-form" @submit.prevent="create">
 <label>整屋方案名称<input v-model="name" required maxlength="60"></label>
 <div class="range-fields" role="group" aria-label="面积区间（m²）">
  <label>最小面积（m²）<input v-model.number="minArea" aria-label="最小面积" type="number" :min="homeAreaLimits.min" :max="homeAreaLimits.max" step=".1" required></label>
  <label>最大面积（m²）<input v-model.number="maxArea" aria-label="最大面积" type="number" :min="homeAreaLimits.min" :max="homeAreaLimits.max" step=".1" required></label>
 </div>
 <div class="generation-options"><label class="furnish-check"><input v-model="furnished" type="checkbox">自动布置家具</label><button class="button secondary" type="button" :disabled="busy" @click="regenerate">换一批</button></div>
 <button class="button primary" :disabled="busy||!!error||!selectedPlan||!!store.error.value">{{busy?'正在计算…':'生成整屋方案'}}</button>
</form>
<p v-if="error" role="alert">{{error}}</p>
<p v-else-if="selectedPlan?.skipped.length" role="status">保留通道后放不下的家具：{{selectedPlan.skipped.join('、')}}。</p>
<details class="area-schedule" :class="{'schedule-placeholder':!areaSchedule.length}" :inert="!areaSchedule.length"><summary>查看各空间面积</summary><dl><div v-for="r in areaSchedule" :key="r.name"><dt>{{r.name}}</dt><dd>{{r.area.toFixed(1)}} m²</dd></div></dl></details>
<p class="method-note">面积按户型墙中心线估算，含图中阳台，不含公摊，不等同于楼盘标注的建筑面积；仅供布局参考。</p></div></template>
<style scoped>.home-template-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.home-template-grid button{display:grid;gap:5px;text-align:left;min-width:0;border:1px solid var(--line);border-radius:14px;padding:8px;background:#f5f5f7}.home-template-grid button[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent);background:var(--accent-soft)}.home-template-grid svg{width:100%;height:108px}.home-template-grid strong{font-size:13px}.home-template-grid span{font-size:12px;color:var(--muted)}.whole-form{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}.whole-form label{display:grid;gap:6px;font-size:13px}.whole-form .furnish-check{display:flex;align-items:center;grid-column:1/-1}.whole-form .button{grid-column:1/-1}.method-note{font-size:12px;margin-top:12px}.whole-home [role=alert]{color:var(--danger)}@media(max-width:500px){.home-template-grid{grid-template-columns:1fr}.home-template-grid button{grid-template-columns:100px 1fr;align-items:center}.home-template-grid svg{grid-row:span 2;height:80px}.whole-form{grid-template-columns:1fr}}.home-template-grid button{background:#fff;padding:10px}.home-template-grid :deep(.plan-preview){width:100%;height:auto;aspect-ratio:1.25;border:0}.home-template-grid strong{font-size:14px}.home-template-grid span{font-size:13px}

.home-preview-frame{width:100%;aspect-ratio:1.25;min-width:0;overflow:hidden;border-radius:8px;background:#f0f0f3;display:grid;place-items:center}.home-preview-frame :deep(.plan-preview){width:100%;height:100%;aspect-ratio:auto;animation:preview-in .2s ease-out both}.home-preview-placeholder{font-size:12px;color:var(--muted)}@keyframes preview-in{from{opacity:.4}to{opacity:1}}@media(max-width:500px){.home-preview-frame{grid-row:span 2;aspect-ratio:1.25}}@media(prefers-reduced-motion:reduce){.home-preview-frame :deep(.plan-preview){animation:none}}
.area-schedule{font-size:13px;margin-top:12px}.area-schedule summary{cursor:pointer;color:var(--muted)}.area-schedule dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:5px 16px;margin:8px 0}.area-schedule dl div{display:flex;justify-content:space-between;gap:8px}.area-schedule dd{margin:0;font-variant-numeric:tabular-nums}
.range-fields{display:grid;grid-template-columns:1fr 1fr;gap:8px;min-width:0}.range-fields input{min-width:0;width:100%}.generation-options{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:8px}.generation-options .button{padding:6px 12px;font-size:13px}.home-template-grid button:disabled{cursor:default}

/* Size the frame independently of the intrinsic 800×540 SVG; completed plans
   must occupy exactly the footprint measured while the dialog is opening. */
.home-preview-frame{position:relative}
.home-preview-frame :deep(.plan-preview){position:absolute;inset:0}
.schedule-placeholder{visibility:hidden}
.thumbnail-sprites{position:absolute;width:0;height:0;pointer-events:none;overflow:hidden}
</style>
