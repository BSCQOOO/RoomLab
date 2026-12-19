<script setup lang="ts">
import {computed} from 'vue'
import ArchitecturalDimensions from './ArchitecturalDimensions.vue'
import {displayRoomName,layoutRoomLabels} from '../editor/roomNames'
import {detectRooms,roomPath} from '../editor/geometry'
import {furnitureTransform,orderFurniture} from '../editor/furniture'
import {planBounds,type PreviewPlan} from '../editor/planBounds'
import FurnitureSymbol from './FurnitureSymbol.vue'
import OpeningSymbol from './OpeningSymbol.vue'
const props=defineProps<{plan:PreviewPlan;bounds?:string;technical?:boolean;paper?:boolean;furnitureSprites?:ReadonlyMap<string,string>}>()
const wallsById=computed(()=>new Map(props.plan.walls.map(w=>[w.id,w])))
const furniture=computed(()=>orderFurniture(props.plan.furniture))
const rooms=computed(()=>detectRooms(props.plan.walls))
const paperLabels=computed(()=>props.paper?layoutRoomLabels(rooms.value,props.plan.walls,props.plan.openings,props.plan.furniture):[])
const view=computed(()=>props.bounds??(props.technical?planBounds([props.plan],110):planBounds([props.plan])))
const viewParts=computed(()=>view.value.split(/\s+/))
</script>
<template><svg xmlns="http://www.w3.org/2000/svg" :viewBox="view" class="plan-preview" role="img" aria-label="方案俯视预览" data-testid="plan-preview" width="800" height="540">
 <rect :x="viewParts[0]" :y="viewParts[1]" :width="viewParts[2]" :height="viewParts[3]" :fill="paper?'white':technical?'#f8f8fa':'#f5f4ee'"/>
 <g v-for="(r,i) in rooms" :key="r.id"><path :d="roomPath(r)" fill-rule="evenodd" :fill="paper?'#f2f3f5':'#eceef1'"/><text v-if="!paper" :x="r.label.x" :y="r.label.y" text-anchor="middle" font-size="13" fill="#0071e3">{{displayRoomName(r,i,plan.roomNames)}}</text></g>
 <line v-for="w in plan.walls" :key="w.id" :x1="w.start.x" :y1="w.start.y" :x2="w.end.x" :y2="w.end.y" stroke="#45454b" :stroke-width="w.thickness" stroke-linecap="square"/>
 <template v-for="o in plan.openings" :key="o.id"><OpeningSymbol v-if="wallsById.has(o.wallId)" :item="o" :wall="wallsById.get(o.wallId)!"/></template>
 <g v-for="f in furniture" :key="f.id" :transform="furnitureTransform(f)"><use v-if="f.resource&&furnitureSprites?.has(f.resource.id)" :href="'#'+furnitureSprites.get(f.resource.id)"/><FurnitureSymbol v-else-if="f.resource" :item="f.resource"/><rect v-else width="100" height="100" fill="#d7cfbd"/></g>
 <g v-if="paper" fill="#25272b" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke" text-anchor="middle">
  <g v-for="(r,i) in paperLabels" :key="r.id">
   <text :x="r.label.x" :y="r.label.y-2" font-weight="600" font-size="18">{{displayRoomName(r,i,plan.roomNames)}}</text>
   <text :x="r.label.x" :y="r.label.y+17" font-size="15">{{r.area.toFixed(1)}} m²</text>
  </g>
 </g>
 <ArchitecturalDimensions v-if="technical" :walls="plan.walls" :rooms="rooms" :zoom="paper ? 0.8 : 1" technical/></svg></template>
<style scoped>.plan-preview{width:100%;height:auto;aspect-ratio:800/540;display:block;border:1px solid var(--line);border-radius:10px;background:#f5f4ee}</style>
