<script setup lang="ts">
import {computed,useId} from 'vue'
import type {PreviewPlan} from '../editor/planBounds'
import {buildRenderScene,pointsText} from '../editor/renderScene'
import FurnitureSymbol from './FurnitureSymbol.vue'
const props=defineProps<{plan:PreviewPlan;labels?:boolean}>()
const scene=computed(()=>buildRenderScene(props.plan)),uid=useId()
const id=(s:string)=>uid+'-'+s
const paint=(s:string)=>'url(#'+id(s)+')'
</script>
<template><svg xmlns="http://www.w3.org/2000/svg" :viewBox="scene.viewBox" class="rendered-plan" role="img" aria-label="立体俯视渲染" data-testid="rendered-plan" width="1000" height="800">
 <defs>
  <pattern :id="id('wood')" width="68" height="15" patternUnits="userSpaceOnUse" patternTransform="scale(1 .86)"><rect width="68" height="15" fill="#d9bb91"/><rect width="34" height="7.5" fill="#e2c7a3"/><rect x="34" y="7.5" width="34" height="7.5" fill="#d2b087"/><path d="M0 0H68M0 7.5H68M34 0V7.5M17 7.5V15" stroke="#aa8967" stroke-width=".45" opacity=".65"/><path d="M2 3Q20 1 32 4M37 11Q54 8 65 12" stroke="#b99873" stroke-width=".5" fill="none" opacity=".55"/></pattern>
  <pattern :id="id('tile')" width="42" height="42" patternUnits="userSpaceOnUse" patternTransform="scale(1 .86)"><rect width="42" height="42" fill="#dfdcd4"/><path d="M0 0H42V42" fill="none" stroke="#b9b6ad" stroke-width=".7"/><path d="M5 22Q16 10 33 16" fill="none" stroke="#c6c4ba" opacity=".45"/></pattern>
  <linearGradient :id="id('daylight')" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff6de" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <clipPath :id="id('all-floors')"><path v-for="r in scene.floors" :key="r.id" :d="r.path" clip-rule="evenodd"/></clipPath>
  <clipPath v-for="r in scene.floors" :key="r.id" :id="id('clip-'+r.id)"><path :d="r.path" clip-rule="evenodd"/></clipPath>
 </defs>
 <g v-for="r in scene.floors" :key="r.id"><path :d="r.path" fill-rule="evenodd" :fill="paint(r.tile?'tile':'wood')" stroke="#a58b6e" stroke-width=".6" data-testid="render-floor"/><path :d="r.path" :fill="paint('daylight')" fill-rule="evenodd"/><g :clip-path="paint('clip-'+r.id)"><polygon v-for="(beam,i) in r.light" :key="i" :points="pointsText(beam)" fill="#fff7de" opacity=".58" data-testid="render-sunlight"/></g></g>
 <g :clip-path="paint('all-floors')"><g v-for="s in scene.solids" :key="'shadow-'+s.id"><polygon v-if="s.shadow.length&&s.kind!=='glass'&&s.kind!=='frame'" :points="pointsText(s.shadow)" fill="#493c2c" opacity=".11"/></g></g>
 <g v-for="s in [...scene.floorItems,...scene.solids]" :key="s.id" :data-kind="s.kind" :data-object-id="s.id" data-testid="render-solid" :opacity="s.kind==='glass'?.68:1">
  <polygon v-for="(face,i) in s.sides" :key="i" :points="pointsText(face.points)" :fill="face.color" stroke="#817468" stroke-width=".45" stroke-linejoin="round"/>
  <polygon v-if="!s.hideTop" :points="pointsText(s.top)" :fill="s.kind==='wall'?'#514b44':s.color" stroke="#655c51" stroke-width=".65" stroke-linejoin="round"/>
  <g v-if="s.item&&s.matrix" :transform="s.matrix"><FurnitureSymbol v-if="s.item.resource" :item="s.item.resource"/><rect v-else width="100" height="100" fill="#c5b5a1"/></g>
 </g>
 <g v-if="labels"><text v-for="r in scene.floors" :key="r.id" :x="r.label.x" :y="r.label.y" font-size="13" text-anchor="middle" fill="#514b44" stroke="#f5f0e6" stroke-width="2.4" paint-order="stroke">{{r.name}}</text></g>
</svg></template>
<style scoped>.rendered-plan{display:block;width:100%;height:100%;min-height:0;background:#f4f1eb;border-radius:12px}</style>
