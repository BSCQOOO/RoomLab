<script setup lang="ts">
import {computed,ref} from 'vue'
import {useProjects} from '../stores/projects'
import {analyzeSpace} from '../editor/spatialAnalysis'
import {planBounds} from '../editor/planBounds'
import {createPoster,downloadBlob} from '../editor/poster'
import SectionHeading from '../components/SectionHeading.vue'
import PlanPreview from '../components/PlanPreview.vue'
const store=useProjects(),left=ref(''),right=ref(''),shared=ref(true),message=ref(''),busy=ref(false)
const pair=computed(()=>[store.projects.value.find(p=>p.id===left.value),store.projects.value.find(p=>p.id===right.value)])
const bounds=computed(()=>planBounds(pair.value.filter(p=>p!==undefined)))
const stats=computed(()=>pair.value.map(p=>p?analyzeSpace(p.walls,p.openings,p.furniture):undefined))
const rows=computed(()=>[{label:'房间数量',a:stats.value[0]?.rooms.length,b:stats.value[1]?.rooms.length,unit:''},{label:'中心线面积',a:stats.value[0]?.area,b:stats.value[1]?.area,unit:' m²'},{label:'家具占用（估算）',a:stats.value[0]?.occupied,b:stats.value[1]?.occupied,unit:' m²'},{label:'未占用面积（估算）',a:stats.value[0]?.free,b:stats.value[1]?.free,unit:' m²'},{label:'家具数量',a:pair.value[0]?.furniture.length,b:pair.value[1]?.furniture.length,unit:''},{label:'可能碰撞',a:stats.value[0]?.collisions.length,b:stats.value[1]?.collisions.length,unit:''}])
const fmt=(v:number|undefined,unit:string)=>v===undefined?'—':(unit?v.toFixed(2):String(v))+unit
async function poster(i:number){
 const p=pair.value[i],m=stats.value[i],svg=document.querySelector<SVGSVGElement>('#compare-side-'+i+' svg')
 if(!p||!m||!svg)return
 busy.value=true;message.value=''
 try{const blob=await createPoster(svg,p.name,m.area.toFixed(2)+' m²  /  '+m.rooms.length+' 个房间  /  '+p.furniture.length+' 件家具');downloadBlob(blob,'RoomLab-'+p.name.replace(/[\\/:*?"<>|]/g,'_')+'.png')}catch(e){message.value=e instanceof Error?e.message:'海报导出失败'}finally{busy.value=false}
}
</script>
<template><section class="content-page"><SectionHeading eyebrow="SIDE BY SIDE" title="方案对比" description="在同一比例尺下对比两份布局，观察家具布置与空间指标，并导出分享海报。"/><p v-if="store.error.value||message" role="alert">{{store.error.value||message}}</p><label class="compare-toggle"><input v-model="shared" type="checkbox">统一坐标与比例尺</label><div class="comparison-grid"><article v-for="(side,i) in ['方案 A','方案 B']" :key="side" :id="'compare-side-'+i" class="surface"><label>{{side}} <select :value="i===0?left:right" @change="i===0?left=($event.target as HTMLSelectElement).value:right=($event.target as HTMLSelectElement).value"><option value="">请选择</option><option v-for="p in store.projects.value" :key="p.id" :value="p.id" :disabled="p.id===(i===0?right:left)">{{p.name}}</option></select></label><template v-if="pair[i]"><h2>{{pair[i]?.name}}</h2><PlanPreview :plan="pair[i]!" :bounds="shared?bounds:undefined"/><div class="inline-actions"><button class="button secondary" :disabled="busy" @click="poster(i)">导出分享海报</button><RouterLink class="button secondary" :to="{name:'editor',params:{id:pair[i]!.id}}">编辑方案</RouterLink></div></template><p v-else class="status-panel">尚未选择方案</p></article></div>
<section v-if="pair[0]&&pair[1]" class="surface compare-metrics"><h2>指标对比</h2><table><thead><tr><th>指标</th><th>A</th><th>B</th><th>B − A</th></tr></thead><tbody><tr v-for="r in rows" :key="r.label"><th>{{r.label}}</th><td>{{fmt(r.a,r.unit)}}</td><td>{{fmt(r.b,r.unit)}}</td><td>{{r.a!==undefined&&r.b!==undefined?fmt(r.b-r.a,r.unit):'—'}}</td></tr></tbody></table><p>面积基于墙体中心线，家具占用为近似值。</p></section><RouterLink class="button secondary" to="/projects">管理方案</RouterLink></section></template>
<style scoped>.comparison-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:16px 0}.comparison-grid h2{margin:15px 0;font-size:20px}.comparison-grid label{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.compare-toggle{display:flex;align-items:center;gap:8px}.compare-metrics{margin:16px 0}.compare-metrics table{width:100%;border-collapse:collapse;font-size:14px}.compare-metrics th,.compare-metrics td{text-align:left;padding:12px 5px;border-bottom:1px solid var(--line)}.compare-metrics p{margin-top:12px;color:var(--muted);font-size:12px}@media(max-width:768px){.comparison-grid{grid-template-columns:1fr}.compare-metrics th,.compare-metrics td{font-size:12px;padding:9px 3px}}</style>
