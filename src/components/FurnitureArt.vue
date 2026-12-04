<script setup lang="ts">
import {computed} from 'vue'
import type {Furniture} from '../models/project'
import FurnitureSymbol from './FurnitureSymbol.vue'
const props=defineProps<{item:Furniture}>()
const dims=computed(()=>{const scale=Math.min(160/props.item.width,104/props.item.depth);const w=props.item.width*scale,h=props.item.depth*scale;return{x:(200-w)/2,y:(130-h)/2,w,h}})
</script>
<template><svg viewBox="0 0 200 130" class="furniture-art" role="img" :aria-label="item.name"><g :transform="'translate('+dims.x+' '+dims.y+') scale('+dims.w/100+' '+dims.h/100+')'"><FurnitureSymbol :item="item"/></g></svg></template>
