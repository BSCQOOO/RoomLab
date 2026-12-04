<script setup lang="ts">
import {computed,ref} from 'vue'
import {useProjects} from '../stores/projects'
import {detectRooms,distance} from '../editor/geometry'
import SectionHeading from '../components/SectionHeading.vue'
const store=useProjects(),selected=ref('')
const project=computed(()=>store.projects.value.find(p=>p.id===selected.value))
const rooms=computed(()=>detectRooms(project.value?.walls??[])),area=computed(()=>rooms.value.reduce((sum,r)=>sum+r.area,0)),length=computed(()=>project.value?.walls.reduce((sum,w)=>sum+distance(w.start,w.end),0)??0)
</script>
<template><section class="content-page"><SectionHeading eyebrow="SPACE REVIEW" title="空间分析" description="查看墙段、房间和中心线面积。家具占用及净空间利用率将在家具系统接入后计算。"/><p v-if="store.error.value" role="alert">{{store.error.value}}</p><label>选择方案 <select v-model="selected"><option value="">请选择</option><option v-for="p in store.projects.value" :key="p.id" :value="p.id">{{p.name}}</option></select></label><div v-if="project" class="guide-grid metrics"><article class="surface"><span>墙段数量</span><h2>{{project.walls.length}}</h2></article><article class="surface"><span>家具数量</span><h2>{{project.furniture.length}}</h2></article><article class="surface"><span>识别房间</span><h2>{{rooms.length}}</h2></article><article class="surface"><span>中心线总面积</span><h2 data-testid="analysis-area">{{area.toFixed(2)}} m²</h2></article><article class="surface"><span>墙体总长度</span><h2>{{(length/100).toFixed(2)}} m</h2></article><article class="surface"><span>面积计算口径</span><p>沿墙体中心线，未扣除墙厚或独立内环。</p></article></div><p v-else class="status-panel">请选择方案后查看统计。<RouterLink to="/projects">我的方案</RouterLink></p></section></template>
