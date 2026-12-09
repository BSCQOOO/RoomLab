<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {useRoute} from 'vue-router'
import {useProjects} from '../stores/projects'
import type {CanvasBackground} from '../models/project'
import type {PlanState} from '../editor/history'
import {displayRoomName} from '../editor/roomNames'
import {detectRooms} from '../editor/geometry'
import UiIcon from '../components/UiIcon.vue'
import PlanCanvas from '../components/PlanCanvas.vue'
import PlanSheet from '../components/PlanSheet.vue'
const route=useRoute(),store=useProjects(),name=ref(''),message=ref(''),snapshotName=ref(''),saved=ref(''),projectPanel=ref(false),propertiesPanel=ref(false)
const project=computed(()=>store.projects.value.find(p=>p.id===route.params.id))
const rooms=computed(()=>detectRooms(project.value?.walls??[]))
watch(()=>project.value?.id,()=>{name.value=project.value?.name??'';message.value=''},{immediate:true})
function rename(){if(!project.value)return;try{store.rename(project.value.id,name.value);message.value=''}catch(e){message.value=e instanceof Error?e.message:'保存失败'}}
function snapshot(){if(!project.value)return;try{store.createSnapshot(project.value.id,snapshotName.value);snapshotName.value='';saved.value='快照已保存';message.value=''}catch(e){message.value=e instanceof Error?e.message:'保存快照失败'}}
function saveBackground(background:CanvasBackground){if(!project.value)throw new Error('方案不存在');store.updateBackground(project.value.id,background);saved.value='背景已保存'}
function onCanvasError(error:string){message.value=error;if(error)saved.value=''}
function save(state:PlanState){if(!project.value)throw new Error('方案不存在');store.updatePlan(project.value.id,state);saved.value='已自动保存'}
</script>
<template><section class="editor-shell workspace-v2">
<PlanCanvas v-if="project" :key="project.id" :walls="project.walls" :initial-room-names="project.roomNames" :requested-furniture="typeof route.query.furniture==='string'?route.query.furniture:undefined" :initial-openings="project.openings" :initial-furniture="project.furniture" :save="save" :auto-fit="route.query.fit==='1'" :background="project.background" :save-background="saveBackground" @error="onCanvasError">
<template #title><header class="workspace-titlebar compact-title"><RouterLink to="/projects" aria-label="← 我的方案"><UiIcon name="back" :size="16"/>我的方案</RouterLink><h1>{{project?.name || '设计工作台'}}</h1><span v-if="project" class="editor-save" :class="{failed:!!message}" role="status"><UiIcon :name="message?'alert':'check'" :size="16"/>{{message?'保存异常':saved||'本地方案'}}</span></header></template>
<template #inspector><div class="workspace-project-panel"><button class="editor-mobile-toggle" :aria-expanded="propertiesPanel" @click="propertiesPanel=!propertiesPanel">方案属性</button><div :class="['editor-side-content',{'mobile-expanded':propertiesPanel}]"><h2>方案属性</h2><div class="inspector-counts"><div><span>墙段</span><strong>{{project.walls.length}}</strong></div><div><span>门窗</span><strong>{{project.openings.length}}</strong></div><div><span>家具</span><strong>{{project.furniture.length}}</strong></div></div><h2>房间识别</h2><p v-if="!rooms.length">暂无闭合房间</p><div v-for="(room,i) in rooms" :key="room.id" class="room-item"><strong>{{displayRoomName(room,i,project.roomNames)}}</strong><p>{{room.area.toFixed(2)}} m²</p></div></div><button class="editor-mobile-toggle" :aria-expanded="projectPanel" @click="projectPanel=!projectPanel">项目设置</button><div :class="['editor-side-content',{'mobile-expanded':projectPanel}]"><h2>项目管理</h2><form @submit.prevent="rename"><label for="editor-name">方案名称</label><input id="editor-name" v-model="name" required maxlength="60"><button class="button secondary">保存名称</button></form><p v-if="message" role="alert" class="project-error">{{message}}</p><p v-if="route.query.quick==='partial'">部分家具因空间不足未放置。</p><form @submit.prevent="snapshot"><label for="quick-snapshot">快照名称</label><input id="quick-snapshot" v-model="snapshotName" maxlength="60" required><button class="button secondary">保存快照</button></form><PlanSheet :plan="project" :name="project.name"/></div></div></template>
</PlanCanvas><div v-else class="draft-grid"><div><h1>设计工作台</h1><p>{{store.error.value || '请先创建或打开一个方案。'}}</p><RouterLink class="button primary" to="/projects">我的方案</RouterLink></div></div></section></template>
<style scoped>.editor-save{display:flex;align-items:center;gap:5px;color:var(--muted);white-space:nowrap}.editor-save.failed{color:var(--danger)}</style>
