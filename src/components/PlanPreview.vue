<script setup lang="ts">
import {computed} from 'vue'
import {wallDimensions,dimensionPath} from '../editor/dimensions'
import {displayRoomName} from '../editor/roomNames'
import {detectRooms,roomPath} from '../editor/geometry'
import {furnitureTransform,orderFurniture} from '../editor/furniture'
import {planBounds,type PreviewPlan} from '../editor/planBounds'
import FurnitureSymbol from './FurnitureSymbol.vue'
import OpeningSymbol from './OpeningSymbol.vue'
const props=defineProps<{plan:PreviewPlan;bounds?:string;technical?:boolean}>()
const rooms=computed(()=>detectRooms(props.plan.walls))
const view=computed(()=>props.bounds??planBounds([props.plan]))
const dimensions=computed(()=>props.technical?wallDimensions(props.plan.walls,48).filter(d=>d.outer):[])
</script>
<template><svg xmlns="http://www.w3.org/2000/svg" :viewBox="view" class="plan-preview" role="img" aria-label="方案俯视预览" data-testid="plan-preview" width="800" height="540">
 <rect :x="view.split(' ')[0]" :y="view.split(' ')[1]" :width="view.split(' ')[2]" :height="view.split(' ')[3]"  :fill="technical?'#f8f8fa':'#f5f4ee'"/>
 <g v-for="(r,i) in rooms" :key="r.id"><path :d="roomPath(r)" fill-rule="evenodd" fill="#eceef1"/><text :x="r.label.x" :y="r.label.y" text-anchor="middle" font-size="13" fill="#0071e3">{{displayRoomName(r,i,plan.roomNames)}}</text></g>
 <line v-for="w in plan.walls" :key="w.id" :x1="w.start.x" :y1="w.start.y" :x2="w.end.x" :y2="w.end.y" stroke="#45454b" :stroke-width="w.thickness" stroke-linecap="square"/>
 <template v-for="o in plan.openings" :key="o.id"><OpeningSymbol v-if="plan.walls.some(w=>w.id===o.wallId)" :item="o" :wall="plan.walls.find(w=>w.id===o.wallId)!"/></template>
 <g v-for="f in orderFurniture(plan.furniture)" :key="f.id" :transform="furnitureTransform(f)"><FurnitureSymbol v-if="f.resource" :item="f.resource"/><rect v-else width="100" height="100" fill="#d7cfbd"/></g>
<g v-if="technical" fill="#515154" pointer-events="none"><g v-for="d in dimensions" :key="d.id"><path :d="dimensionPath(d,7)" fill="none" stroke="#98989f" stroke-width="1.2"/><text :x="d.text.x" :y="d.text.y" :transform="'rotate('+d.angle+' '+d.text.x+' '+d.text.y+')'" font-size="15" text-anchor="middle">{{Math.round(d.length*10)}}</text><text :x="d.text.x" :y="d.text.y" :transform="'rotate('+d.angle+' '+d.text.x+' '+d.text.y+')'" dy="-16" font-size="11" text-anchor="middle">厚 {{Math.round(d.thickness*10)}} mm</text></g><text :x="Number(view.split(' ')[0])+12" :y="Number(view.split(' ')[1])+25" font-size="14">mm</text></g></svg></template>
<style scoped>.plan-preview{width:100%;height:auto;aspect-ratio:800/540;display:block;border:1px solid var(--line);border-radius:10px;background:#f5f4ee}</style>
