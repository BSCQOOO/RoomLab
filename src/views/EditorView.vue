<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {useRoute} from 'vue-router'
import {useProjects} from '../stores/projects'
import type {CanvasBackground} from '../models/project'
import type {PlanState} from '../editor/history'
import {detectRooms} from '../editor/geometry'
import PlanCanvas from '../components/PlanCanvas.vue'
const route=useRoute(),store=useProjects(),name=ref(''),message=ref(''),snapshotName=ref(''),saved=ref('')
const project=computed(()=>store.projects.value.find(p=>p.id===route.params.id))
const rooms=computed(()=>detectRooms(project.value?.walls??[]))
watch(()=>project.value?.id,()=>{name.value=project.value?.name??'';message.value=''},{immediate:true})
function rename(){if(!project.value)return;try{store.rename(project.value.id,name.value);message.value=''}catch(e){message.value=e instanceof Error?e.message:'保存失败'}}
function snapshot(){if(!project.value)return;try{store.createSnapshot(project.value.id,snapshotName.value);snapshotName.value='';saved.value='快照已保存';message.value=''}catch(e){message.value=e instanceof Error?e.message:'保存快照失败'}}
function saveBackground(background:CanvasBackground){if(!project.value)throw new Error('方案不存在');store.updateBackground(project.value.id,background);saved.value='背景已保存'}
function save(state:PlanState){if(!project.value)throw new Error('方案不存在');store.updatePlan(project.value.id,state);saved.value='已自动保存'}
</script>
<template><section class="editor-shell"><aside class="editor-sidebar"><RouterLink to="/projects">← 我的方案</RouterLink><h2>项目</h2><form v-if="project" @submit.prevent="rename"><label for="editor-name">方案名称</label><input id="editor-name" v-model="name" required maxlength="60"><button class="button secondary">保存名称</button></form><p v-if="message" role="alert">{{message}}</p><p v-if="saved" role="status">{{saved}}</p><p v-if="route.query.quick==='partial'">快速方案已生成，部分家具因空间不足未放置，可继续手动编辑。</p><form v-if="project" @submit.prevent="snapshot"><label for="quick-snapshot">快照名称</label><input id="quick-snapshot" v-model="snapshotName" maxlength="60" required><button class="button secondary">保存快照</button></form><RouterLink to="/library">浏览家具资源</RouterLink><h2>绘制说明</h2><p>任意角度连续绘制；连接已有墙体可分割房间。Esc 或结束绘制可开启下一段路径。</p><p>选择墙体后可修改共享端点坐标。画布支持滚轮缩放、平移工具拖动。</p></aside><div class="editor-stage"><header><span class="eyebrow">2D / DESIGN WORKSPACE</span><h1>{{project?.name || '设计工作台'}}</h1></header><PlanCanvas v-if="project" :key="project.id" :walls="project.walls" :initial-openings="project.openings" :initial-furniture="project.furniture" :save="save" :background="project.background" :save-background="saveBackground" @error="message=$event"/><div v-else class="draft-grid"><div><p>{{store.error.value || '请先创建或打开一个方案。'}}</p><RouterLink class="button primary" to="/projects">我的方案</RouterLink></div></div></div><aside class="editor-sidebar properties"><h2>方案属性</h2><template v-if="project"><p>墙段：{{project.walls.length}} · 门窗：{{project.openings.length}} · 家具：{{project.furniture.length}}</p><h2>房间识别</h2><p v-if="!rooms.length">闭合墙体后自动识别房间。</p><div v-for="(room,i) in rooms" :key="room.id" class="room-item"><strong>房间 {{i+1}}</strong><p>{{room.area.toFixed(2)}} m² · {{room.points.length}} 个顶点</p></div><p>面积按墙体中心线计算。</p></template><p v-else>未选择方案</p></aside></section></template>
