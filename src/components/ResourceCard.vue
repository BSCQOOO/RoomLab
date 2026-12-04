<script setup lang="ts">
import type { Furniture } from '../models/project'
import FurnitureArt from './FurnitureArt.vue'
defineProps<{item:Furniture}>()
</script>
<template><RouterLink class="resource-card" :to="{name:'furniture-detail',params:{id:item.id}}"><FurnitureArt :item="item"/><div><span class="eyebrow">{{item.category}}</span><h2>{{item.name}}</h2><p>{{item.width}} × {{item.depth}} cm</p></div></RouterLink></template>
