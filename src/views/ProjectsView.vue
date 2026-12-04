<script setup lang="ts">
import { computed,ref } from 'vue'
import { useRouter } from 'vue-router'
import { useProjects } from '../stores/projects'
import SectionHeading from '../components/SectionHeading.vue'
import ResourceState from '../components/ResourceState.vue'
const router=useRouter(), store=useProjects(), name=ref(''), query=ref(''), message=ref('')
const list=computed(()=>[...store.projects.value].filter(p=>p.name.includes(query.value.trim())).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)))
function create(){try{const p=store.create(name.value);name.value='';message.value='';void router.push({name:'editor',params:{id:p.id}})}catch(e){message.value=e instanceof Error?e.message:'创建失败'}}
function remove(id:string,label:string){if(!window.confirm('删除方案「'+label+'」？此操作无法撤销。'))return;try{store.remove(id);message.value=''}catch(e){message.value=e instanceof Error?e.message:'删除失败'}}
</script>
<template><section class="content-page"><SectionHeading eyebrow="YOUR STUDIO" title="我的方案" description="创建属于你的空间项目。方案保存在当前浏览器中。"/><form class="inline-form" @submit.prevent="create"><label for="project-name">方案名称</label><input id="project-name" v-model="name" maxlength="60" required placeholder="例如：南向公寓"><button class="button primary" :disabled="!!store.error.value">创建方案</button></form><p v-if="message" role="alert" class="error-text">{{message}}</p><label class="search-label">查找方案 <input v-model="query" placeholder="输入方案名称"></label><ResourceState :error="store.error.value" :empty="!list.length" empty-text="没有符合条件的方案，创建一个新方案开始设计。" @retry="store.reload"><div class="resource-grid"><article v-for="p in list" :key="p.id" class="surface project-card"><span class="eyebrow">SPACE / PROJECT</span><h2>{{p.name}}</h2><p>{{new Date(p.updatedAt).toLocaleString('zh-CN')}}</p><div class="inline-actions"><RouterLink class="button primary" :to="{name:'editor',params:{id:p.id}}">打开方案</RouterLink><button class="button secondary" @click="remove(p.id,p.name)">删除</button></div></article></div></ResourceState></section></template>
