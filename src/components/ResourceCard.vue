<script setup lang="ts">
import type {Furniture} from '../models/project'
import FurnitureArt from './FurnitureArt.vue'
import UiIcon from './UiIcon.vue'
defineProps<{item:Furniture}>()
</script>
<template><RouterLink class="resource-card" :to="{name:'furniture-detail',params:{id:item.id}}"><div class="resource-art"><FurnitureArt :item="item"/></div><div class="resource-info"><h2>{{item.name}}</h2><div class="resource-meta"><p>{{item.width}} × {{item.depth}} cm</p><UiIcon name="chevron" :size="16"/></div></div></RouterLink></template>
<style scoped>.resource-art{padding:8px!important;aspect-ratio:1.5;background:#eeece5;display:grid;place-items:center}.resource-art :deep(svg){height:100%;width:100%;background:none;max-height:none}.resource-info{padding:12px 14px!important}.resource-meta{display:flex;align-items:center;justify-content:space-between;gap:4px;color:var(--muted)}@media(max-width:500px){.resource-info{padding:10px!important}.resource-info h2{font-size:14px}.resource-meta p{font-size:12px}.resource-meta svg{display:none}}</style>
