<script setup lang="ts">
import {computed,ref} from 'vue'
import {useProjects} from '../stores/projects'
import {detectRooms} from '../editor/geometry'
import SectionHeading from '../components/SectionHeading.vue'
const store=useProjects(),left=ref(''),right=ref('')
const pair=computed(()=>[store.projects.value.find(p=>p.id===left.value),store.projects.value.find(p=>p.id===right.value)])
</script>
<template><section class="content-page"><SectionHeading eyebrow="SIDE BY SIDE" title="方案对比" description="选择两份不同方案，比较墙段、家具及房间面积。画布对照与分享导出将在高级功能阶段接入。"/><p v-if="store.error.value" role="alert">{{store.error.value}}</p><div class="guide-grid"><article v-for="(side,i) in ['方案 A','方案 B']" :key="side" class="surface"><label>{{side}} <select :value="i===0?left:right" @change="i===0?left=($event.target as HTMLSelectElement).value:right=($event.target as HTMLSelectElement).value"><option value="">请选择</option><option v-for="p in store.projects.value" :key="p.id" :value="p.id" :disabled="p.id===(i===0?right:left)">{{p.name}}</option></select></label><div v-if="pair[i]"><h2>{{pair[i]?.name}}</h2><p>墙段 {{pair[i]?.walls.length}} · 家具 {{pair[i]?.furniture.length}}</p><p>房间 {{detectRooms(pair[i]?.walls??[]).length}} · {{detectRooms(pair[i]?.walls??[]).reduce((s,r)=>s+r.area,0).toFixed(2)}} m²</p></div><p v-else>尚未选择方案</p></article></div><RouterLink class="button secondary" to="/projects">管理方案</RouterLink></section></template>
