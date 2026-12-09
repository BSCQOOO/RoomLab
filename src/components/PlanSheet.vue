<script setup lang="ts">
import {computed,nextTick,ref} from 'vue'
import PlanPreview from './PlanPreview.vue'
import {planBounds,type PreviewPlan} from '../editor/planBounds'
import {detectRooms} from '../editor/geometry'
import {downloadBlob} from '../editor/poster'

const props=defineProps<{plan:PreviewPlan;name:string}>()
const paper={width:420,height:297,x:15,y:44,planWidth:390,planHeight:213}
const scales=[25,30,40,50,75,100,125,150,200,250,300,400,500,750,1000]
const bounds=computed(()=>planBounds([props.plan],126))
const layout=computed(()=>{
 const [,,w,h]=bounds.value.split(' ').map(Number)
 const minimum=Math.max(w*10/paper.planWidth,h*10/paper.planHeight)
 const denominator=scales.find(x=>x>=minimum)??Math.ceil(minimum/250)*250
 const width=w*10/denominator,height=h*10/denominator
 return {denominator,width,height,x:paper.x+(paper.planWidth-width)/2,y:paper.y+(paper.planHeight-height)/2}
})
const rooms=computed(()=>detectRooms(props.plan.walls))
const area=computed(()=>rooms.value.reduce((sum,room)=>sum+room.area,0).toFixed(1))
const graphicScale=computed(()=>{
 const target=layout.value.denominator*.018,base=10**Math.floor(Math.log10(target))
 const step=[1,2,5,10].map(x=>x*base).find(x=>x>=target)!
 return {step,width:step*1000/layout.value.denominator}
})
const source=ref<SVGSVGElement>()
const preparing=ref(false)
async function save(){
 if(preparing.value||!props.plan.walls.length)return
 preparing.value=true
 try{
  await nextTick()
  if(!source.value)return
  const svg=source.value.cloneNode(true) as SVGSVGElement
  for(const node of [svg,...svg.querySelectorAll('*')]){
   for(const name of node.getAttributeNames())if(name.startsWith('data-')||name==='class')node.removeAttribute(name)
  }
  const xml=new XMLSerializer().serializeToString(svg)
  const filename=props.name.replace(/[\\/:*?"<>|]/g,'_')+'-户型图.svg'
  downloadBlob(new Blob([xml],{type:'image/svg+xml;charset=utf-8'}),filename)
 }finally{preparing.value=false}
}
</script>

<template>
 <button type="button" class="button secondary" :disabled="preparing||!plan.walls.length" @click="save">导出户型图（SVG）</button>
 <div v-if="preparing" hidden style="display:none">
  <svg ref="source" xmlns="http://www.w3.org/2000/svg" :width="paper.width+'mm'" :height="paper.height+'mm'" :viewBox="`0 0 ${paper.width} ${paper.height}`" role="img" aria-label="A3 户型参考图" font-family="sans-serif" fill="#25272b">
   <title>{{name}} · 户型参考图</title>
   <rect width="420" height="297" fill="#fff"/>
   <rect x="8" y="8" width="404" height="281" fill="none" stroke="#30343a" stroke-width=".3"/>
   <text x="15" y="23" font-size="6" font-weight="bold">{{name.slice(0,40)}}</text>
   <text x="15" y="34" font-size="3.2">户型平面图 · A3 横向</text>
   <text x="405" y="23" font-size="3.2" text-anchor="end">房间 {{rooms.length}} · 中心线面积 {{area}} m²</text>
   <text x="405" y="34" font-size="3.2" text-anchor="end">1:{{layout.denominator}}（按 A3 原尺寸打印） · 尺寸单位 mm</text>
   <path d="M8 40H412 M8 260H412" fill="none" stroke="#c7cbd1" stroke-width=".25"/>
   <PlanPreview :plan="plan" :bounds="bounds" technical paper :x="layout.x" :y="layout.y" :width="layout.width" :height="layout.height"/>
   <g transform="translate(15 275)" stroke="#25272b" stroke-width=".25">
    <rect :width="graphicScale.width" height="2" fill="#fff"/>
    <rect :width="graphicScale.width/2" height="2" fill="#25272b"/>
    <text y="6" font-size="2.9" stroke="none">0</text>
    <text :x="graphicScale.width" y="6" font-size="2.9" stroke="none" text-anchor="end">{{graphicScale.step}} m</text>
   </g>
   <text x="405" y="274" font-size="3.2" text-anchor="end">RoomLab · 筑间</text>
   <text x="405" y="281" font-size="2.9" text-anchor="end" fill="#565b61">方案参考 · 非现场测绘或施工图</text>
  </svg>
 </div>
</template>
