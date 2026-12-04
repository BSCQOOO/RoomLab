<script setup lang="ts">
import {computed,ref,onUnmounted} from 'vue'
import {useRouter} from 'vue-router'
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
function bounds(id:string){const t=homeTemplates.find(t=>t.id===id)!;const pts=t.rooms.flatMap(r=>r.polygon);const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);return [x-50,y-50,Math.max(...xs)-x+100,Math.max(...ys)-y+100].join(' ')}
</script>
<template><div class="whole-home"><div class="home-template-grid" role="group" aria-label="整屋户型"><button v-for="t in homeTemplates" :key="t.id" type="button" :aria-pressed="selected===t.id" @click="change(t.id)"><svg :viewBox="bounds(t.id)" role="img" :aria-label="t.name"><polygon v-for="r in t.rooms" :key="r.name" :points="r.polygon.map(p=>p.x+','+p.y).join(' ')" :fill="r.use==='living'?'#e9e5dc':'#f5f5f7'" stroke="#54545b" stroke-width="12" stroke-linejoin="miter"/><text v-for="r in t.rooms" :key="'label'+r.name" :x="r.inside.x" :y="r.inside.y" text-anchor="middle" font-size="30" fill="#515154">{{r.name}}</text></svg><strong>{{t.name}}</strong><span>{{homeArea(t).toFixed(1)}} m²</span></button></div>
<form class="whole-form" @submit.prevent="create"><label>整屋方案名称<input v-model="name" required maxlength="60"></label><label>目标面积（m²）<input v-model.number="area" type="number" :min="Math.ceil(base*.9*10)/10" :max="Math.floor(base*1.5*10)/10" step=".1" required></label><label class="furnish-check"><input v-model="furnished" type="checkbox">自动布置家具</label><button class="button primary" :disabled="busy||!!store.error.value">{{busy?'正在生成…':'生成整屋方案'}}</button></form><p v-if="error" role="alert">{{error}}</p><p class="method-note">中心线面积近似；生成后可自由调整墙体、门窗及家具。</p></div></template>
<style scoped>.home-template-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.home-template-grid button{display:grid;gap:5px;text-align:left;min-width:0;border:1px solid var(--line);border-radius:14px;padding:8px;background:#f5f5f7}.home-template-grid button[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent);background:var(--accent-soft)}.home-template-grid svg{width:100%;height:108px}.home-template-grid strong{font-size:13px}.home-template-grid span{font-size:12px;color:var(--muted)}.whole-form{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}.whole-form label{display:grid;gap:6px;font-size:13px}.whole-form .furnish-check{display:flex;align-items:center;grid-column:1/-1}.whole-form .button{grid-column:1/-1}.method-note{font-size:12px;margin-top:12px}.whole-home [role=alert]{color:var(--danger)}@media(max-width:500px){.home-template-grid{grid-template-columns:1fr}.home-template-grid button{grid-template-columns:100px 1fr;align-items:center}.home-template-grid svg{grid-row:span 2;height:80px}.whole-form{grid-template-columns:1fr}}</style>
