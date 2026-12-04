<script setup lang="ts">
import {computed} from 'vue'
import type {Opening,Wall} from '../models/project'
import {openingCenter,wallAngle} from '../editor/openings'
const props=defineProps<{item:Opening;wall:Wall;selected?:boolean}>()
const p=computed(()=>openingCenter(props.wall,props.item)),w=computed(()=>props.item.width),h=computed(()=>props.wall.thickness/2),a=computed(()=>props.item.open*Math.PI/2)
</script>
<template><g :transform="'translate('+p.x+' '+p.y+') rotate('+wallAngle(wall)+') scale(1 '+item.side+')'" data-testid="opening-symbol" pointer-events="none">
 <rect :x="-w/2" :y="-h-1" :width="w" :height="2*h+2" fill="#f5f4ee"/>
 <g :stroke="selected?'#b5834f':'#657d62'" :stroke-width="2" fill="none">
  <path :d="'M'+(-w/2)+' '+(-h)+'V'+h+'M'+w/2+' '+(-h)+'V'+h"/>
  <template v-if="item.kind==='swing'||item.kind==='double'">
   <g v-for="i in (item.kind==='double'?2:1)" :key="i" :transform="i===2?'scale(-1 1)':''">
    <path :d="'M'+(-w/2)+' 0 l'+((item.kind==='double'?w/2:w)*Math.cos(a))+' '+((item.kind==='double'?w/2:w)*Math.sin(a))" stroke-width="3"/>
    <path v-if="item.open>0" :d="'M'+(-w/2+(item.kind==='double'?w/2:w))+' 0 A'+(item.kind==='double'?w/2:w)+' '+(item.kind==='double'?w/2:w)+' 0 0 1 '+(-w/2+(item.kind==='double'?w/2:w)*Math.cos(a))+' '+((item.kind==='double'?w/2:w)*Math.sin(a))" stroke-dasharray="4 3" stroke-width="1"/>
   </g>
  </template>
  <template v-else-if="item.kind==='sliding'"><path :d="'M'+(-w/2)+' '+(-h/2)+'h'+w/2+'M'+(-w/2+w/2*(1-item.open))+' '+h/2+'h'+w/2" stroke-width="3"/></template>
  <template v-else-if="item.kind!=='opening'"><rect :x="-w/2" :y="-h" :width="w" :height="2*h" fill="#d4e8e8" stroke="#70949a"/><path :d="'M'+(-w/2)+' 0H'+w/2+'M0 '+(-h)+'V'+h" stroke="#70949a"/><path v-if="item.kind==='bay'" :d="'M'+(-w/2)+' '+h+'v20h'+w+'v-20'" fill="#d4e8e8" stroke="#70949a"/><path v-if="item.kind==='window'&&item.open>0" data-testid="window-leaf" :d="'M'+(-w/2)+' 0 l'+(w*Math.cos(a))+' '+(w*Math.sin(a))" stroke="#70949a" stroke-width="3"/><path v-if="item.kind==='floorWindow'&&item.open>0" data-testid="window-leaf" :d="'M'+(-w/2+w/2*item.open)+' '+h/2+'h'+w/2" stroke="#70949a" stroke-width="3"/><path v-if="item.kind==='floorWindow'" :d="'M'+(-w/4)+' '+(-h)+'V'+h+'M'+w/4+' '+(-h)+'V'+h" stroke="#70949a"/></template>
 </g>
</g></template>
