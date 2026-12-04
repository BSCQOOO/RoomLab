<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {useRoute} from 'vue-router'
import {useProjects} from '../stores/projects'
const route=useRoute(),store=useProjects(),name=ref(''),message=ref('')
const project=computed(()=>store.projects.value.find(p=>p.id===route.params.id))
watch(project,p=>{name.value=p?.name??'';message.value=''},{immediate:true})
function rename(){if(!project.value)return;try{store.rename(project.value.id,name.value);message.value=''}catch(e){message.value=e instanceof Error?e.message:'保存失败'}}
</script>
<template><section class="editor-shell"><aside class="editor-sidebar"><RouterLink to="/projects">← 我的方案</RouterLink><h2>项目</h2><form v-if="project" @submit.prevent="rename"><label for="editor-name">方案名称</label><input id="editor-name" v-model="name" required maxlength="60"><button class="button secondary">保存名称</button></form><p v-if="message" role="alert">{{message}}</p><RouterLink to="/library">浏览家具资源</RouterLink></aside><div class="editor-stage"><header><span class="eyebrow">2D / DESIGN WORKSPACE</span><h1>{{project?.name || '设计工作台'}}</h1></header><div class="draft-grid"><p v-if="project">空白方案 · 二维绘制引擎尚未接入</p><div v-else><p>{{store.error.value || '请先创建或打开一个方案。'}}</p><RouterLink class="button primary" to="/projects">我的方案</RouterLink></div></div></div><aside class="editor-sidebar properties"><h2>方案属性</h2><p v-if="project">墙段：{{project.walls.length}} · 家具：{{project.furniture.length}}</p><p v-else>未选择方案</p></aside></section></template>
