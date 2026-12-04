<script setup lang="ts">
import {computed} from 'vue'
import {displayRoomName} from '../editor/roomNames'
import {detectRooms} from '../editor/geometry'
import {furnitureTransform,orderFurniture} from '../editor/furniture'
import {planBounds,type PreviewPlan} from '../editor/planBounds'
import FurnitureSymbol from './FurnitureSymbol.vue'
import OpeningSymbol from './OpeningSymbol.vue'
const props=defineProps<{plan:PreviewPlan;bounds?:string}>()
const rooms=computed(()=>detectRooms(props.plan.walls))
const view=computed(()=>props.bounds??planBounds([props.plan]))
</script>
<template><svg xmlns="http://www.w3.org/2000/svg" :viewBox="view" class="plan-preview" role="img" aria-label="方案俯视预览" data-testid="plan-preview" width="800" height="540">
 <rect :x="view.split(' ')[0]" :y="view.split(' ')[1]" :width="view.split(' ')[2]" :height="view.split(' ')[3]" fill="#f5f4ee"/>
 <g v-for="(r,i) in rooms" :key="r.id"><polygon :points="r.points.map(p=>p.x+','+p.y).join(' ')" fill="#e5e8d9"/><text :x="r.label.x" :y="r.label.y" text-anchor="middle" font-size="13" fill="#657d62">{{displayRoomName(r,i,plan.roomNames)}}</text></g>
 <line v-for="w in plan.walls" :key="w.id" :x1="w.start.x" :y1="w.start.y" :x2="w.end.x" :y2="w.end.y" stroke="#48554b" :stroke-width="w.thickness" stroke-linecap="square"/>
 <template v-for="o in plan.openings" :key="o.id"><OpeningSymbol v-if="plan.walls.some(w=>w.id===o.wallId)" :item="o" :wall="plan.walls.find(w=>w.id===o.wallId)!"/></template>
 <g v-for="f in orderFurniture(plan.furniture)" :key="f.id" :transform="furnitureTransform(f)"><FurnitureSymbol v-if="f.resource" :item="f.resource"/><rect v-else width="100" height="100" fill="#d7cfbd"/></g>
</svg></template>
<style scoped>.plan-preview{width:100%;height:auto;aspect-ratio:800/540;display:block;border:1px solid var(--line);border-radius:10px;background:#f5f4ee}</style>
