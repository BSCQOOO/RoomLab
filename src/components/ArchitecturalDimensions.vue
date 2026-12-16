<script setup lang="ts">
import {computed} from 'vue'
import {detectRooms,type Room} from '../editor/geometry'
import type {Wall} from '../models/project'
import {dimensionChains,wallDimensions,dimensionPath} from '../editor/dimensions'
const props=withDefaults(defineProps<{walls:readonly Wall[];rooms?:readonly Room[];zoom?:number;scale?:number;technical?:boolean}>(),{zoom:1,scale:1,technical:false})
const rooms=computed(()=>props.rooms??detectRooms(props.walls))
const font=computed(()=>Math.max(8,11/props.zoom))
const chains=computed(()=>dimensionChains(props.walls,Math.max(48,38/props.zoom),rooms.value,font.value))
const fallback=computed(()=>wallDimensions(props.walls,Math.max(48,36/props.zoom),rooms.value).filter(d=>!chains.value.length||Math.abs(d.from.x-d.to.x)>.01&&Math.abs(d.from.y-d.to.y)>.01))
function tick(a:{x:number;y:number}){const r=3/props.zoom;return 'M'+(a.x-r)+' '+(a.y+r)+'L'+(a.x+r)+' '+(a.y-r)}
</script>
<template><g class="architectural-dimensions" pointer-events="none" stroke="#777780" fill="#515154" stroke-width=".75" data-testid="architectural-dimensions">
 <g v-for="chain in chains" :key="chain.id" data-testid="dimension-chain">
  <line v-for="(e,i) in chain.extensions" :key="i" :x1="e.a.x" :y1="e.a.y" :x2="e.b.x" :y2="e.b.y" stroke="#a1a1a9" vector-effect="non-scaling-stroke"/>
  <g v-for="s in chain.segments" :key="s.id" :data-testid="s.total?'dimension-total':s.thickness?'wall-thickness-dimension':'dimension-segment'" :data-mm="Math.round(s.length*10)" :data-thickness="s.thickness?Math.round(s.length*10):undefined">
   <path :d="'M'+s.a.x+' '+s.a.y+'L'+s.b.x+' '+s.b.y+tick(s.a)+tick(s.b)" fill="none" vector-effect="non-scaling-stroke"/>
   <line v-if="s.leader" :x1="s.leader.x" :y1="s.leader.y" :x2="s.text.x" :y2="s.text.y" stroke-width=".5" vector-effect="non-scaling-stroke"/>
   <text :x="s.text.x" :y="s.text.y" :transform="'rotate('+s.angle+' '+s.text.x+' '+s.text.y+')'" :font-size="font" stroke="#fff" :stroke-width="font*.17" paint-order="stroke" text-anchor="middle" dominant-baseline="middle">{{Math.round(s.length*10)}}</text>
  </g>
 </g>
 <g v-for="d in fallback" :key="d.id" data-testid="wall-dimension"><path :d="dimensionPath(d,Math.min(8,4/scale))" fill="none" vector-effect="non-scaling-stroke"/><text :x="d.text.x" :y="d.text.y" :transform="'rotate('+d.angle+' '+d.text.x+' '+d.text.y+')'" :font-size="font" stroke="none" text-anchor="middle">{{Math.round(d.length*10)}}</text><text v-if="!chains.length" :x="d.text.x" :y="d.text.y" :dy="-12/zoom" :font-size="font*.85" stroke="none" text-anchor="middle" data-testid="wall-thickness-dimension" :data-thickness="Math.round(d.thickness*10)">厚 {{Math.round(d.thickness*10)}} mm</text></g>
</g></template>
