<script setup lang="ts">
import {computed,ref} from 'vue'
import {useProjects} from '../stores/projects'
import SectionHeading from '../components/SectionHeading.vue'
const store=useProjects(),selected=ref('')
const project=computed(()=>store.projects.value.find(p=>p.id===selected.value))
</script>
<template><section class="content-page"><SectionHeading eyebrow="SPACE REVIEW" title="空间分析" description="查看当前方案的基础数据。房间面积及利用率计算将在几何引擎完成后接入。"/><p v-if="store.error.value" role="alert">{{store.error.value}}</p><label>选择方案 <select v-model="selected"><option value="">请选择</option><option v-for="p in store.projects.value" :key="p.id" :value="p.id">{{p.name}}</option></select></label><div v-if="project" class="guide-grid metrics"><article class="surface"><span>墙段数量</span><h2>{{project.walls.length}}</h2></article><article class="surface"><span>家具数量</span><h2>{{project.furniture.length}}</h2></article></div><p v-else class="status-panel">请选择方案后查看统计。<RouterLink to="/projects">我的方案</RouterLink></p></section></template>
