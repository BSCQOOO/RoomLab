<script setup lang="ts">
import {computed,nextTick,ref} from 'vue'
import PlanPreview from './PlanPreview.vue'
import {planBounds,type PreviewPlan} from '../editor/planBounds'
import {detectRooms,pointInRoom} from '../editor/geometry'
import {displayRoomName} from '../editor/roomNames'
import {downloadBlob} from '../editor/poster'

const props=defineProps<{plan:PreviewPlan;name:string}>()
const paper={width:420,height:297,x:15,y:42,planWidth:390,planHeight:218}
const scales=[25,30,40,50,75,100,125,150,200,250,300,400,500,750,1000]
const bounds=computed(()=>planBounds([props.plan],126))
const rooms=computed(()=>detectRooms(props.plan.walls))
const schedule=computed(()=>rooms.value.map((room,i)=>({
 id:room.id,name:displayRoomName(room,i,props.plan.roomNames),
 area:room.area.toFixed(2),items:props.plan.furniture.filter(f=>pointInRoom(f.position,room)).length
})))
const scheduleWidth=77,gutter=10
const layout=computed(()=>{
 const [,,w,h]=bounds.value.split(' ').map(Number)
 const minimum=Math.max(w*10/paper.planWidth,h*10/paper.planHeight)
 const denominator=scales.find(x=>x>=minimum)??Math.ceil(minimum/250)*250
 const width=w*10/denominator,height=h*10/denominator
 // Use the unused paper margin only. Never reduce the plan's scale for a table.
 const showSchedule=rooms.value.length>0&&rooms.value.length<=18&&paper.planWidth-width>=scheduleWidth+gutter
 const x=paper.x+(paper.planWidth-width-(showSchedule?scheduleWidth+gutter:0))/2
 return {denominator,width,height,x,y:paper.y+(paper.planHeight-height)/2,showSchedule,
  scheduleX:x+width+gutter,scheduleY:paper.y+(paper.planHeight-49-rooms.value.length*8)/2}
})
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
   <text x="405" y="23" font-size="3.2" text-anchor="end">空间 {{rooms.length}} · 中心线面积 {{area}} m²</text>
   <text x="405" y="34" font-size="3.2" text-anchor="end">1:{{layout.denominator}}（按 A3 原尺寸打印） · 尺寸单位 mm</text>
   <path d="M8 40H412 M8 262H412" fill="none" stroke="#c7cbd1" stroke-width=".25"/>
   <PlanPreview :plan="plan" :bounds="bounds" technical paper :x="layout.x" :y="layout.y" :width="layout.width" :height="layout.height"/>
   <g v-if="layout.showSchedule" :transform="`translate(${layout.scheduleX} ${layout.scheduleY})`" font-size="3.25" aria-label="各空间面积与家具数量">
    <text y="5" font-weight="600" font-size="4.4">空间明细</text>
    <path d="M0 10H77 M0 20H77" stroke="#73777c" stroke-width=".25"/>
    <text x="2" y="16.5">空间</text>
    <text x="55" y="16.5" text-anchor="end">面积 (m²)</text>
    <text x="75" y="16.5" text-anchor="end">家具 (件)</text>
    <g v-for="(row,i) in schedule" :key="row.id" :transform="`translate(0 ${20+i*8})`">
     <rect v-if="i%2" width="77" height="8" fill="#f3f4f5"/>
     <text x="2" y="5.3">{{row.name.length>9?row.name.slice(0,9)+'…':row.name}}</text>
     <text x="55" y="5.3" text-anchor="end">{{row.area}}</text>
     <text x="75" y="5.3" text-anchor="end">{{row.items}}</text>
    </g>
    <g :transform="`translate(0 ${20+schedule.length*8})`" font-size="2.9" fill="#565b61">
     <path d="M0 0H77" stroke="#73777c" stroke-width=".25"/>
     <text y="7">按墙中心线计，含图示阳台，不含公摊。</text>
     <text y="13">家具按中心位置计入所在空间。</text>
     <text y="19">总面积按未取整数值求和。</text>
    </g>
   </g>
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
