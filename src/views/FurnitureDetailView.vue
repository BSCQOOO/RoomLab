<script setup lang="ts">
import {ref,computed,watch,onUnmounted} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {useProjects} from '../stores/projects'
import {loadFurniture} from '../services/resources'
import type {Furniture} from '../models/project'
import FurnitureArt from '../components/FurnitureArt.vue'
import ResourceState from '../components/ResourceState.vue'
const route=useRoute(),router=useRouter(),store=useProjects(),target=ref(''),items=ref<Furniture[]>([]),loading=ref(false),error=ref('')
const item=computed(()=>items.value.find(i=>i.id===route.params.id))
function place(){if(item.value&&store.projects.value.some(p=>p.id===target.value))void router.push({name:'editor',params:{id:target.value},query:{furniture:item.value.id}})}
let controller:AbortController|undefined
async function load(){controller?.abort();const active=new AbortController();controller=active;loading.value=true;error.value='';try{items.value=await loadFurniture(active.signal)}catch(e){if(!active.signal.aborted)error.value=e instanceof Error?e.message:'加载失败'}finally{if(controller===active)loading.value=false}}
watch(()=>route.params.id,load,{immediate:true});onUnmounted(()=>controller?.abort())
</script>
<template><section class="content-page"><RouterLink class="button secondary" to="/library">返回资源库</RouterLink><ResourceState :loading="loading" :error="error" :empty="!item" empty-text="家具不存在或已移除" @retry="load"><article v-if="item" class="detail-grid"><div class="surface"><FurnitureArt :item="item"/></div><div><span class="eyebrow">{{item.category}}</span><h1>{{item.name}}</h1><dl><dt>宽度</dt><dd>{{item.width}} cm</dd><dt>进深</dt><dd>{{item.depth}} cm</dd><dt>参考色</dt><dd><span class="swatch" :style="{background:item.color}"></span>{{item.color}}</dd></dl><p>在方案工作台选择对应家具，即可放置、旋转及修改尺寸。</p><div v-if="store.projects.value.length" class="inline-form"><label>添加到方案 <select v-model="target"><option value="">选择方案</option><option v-for="p in store.projects.value" :key="p.id" :value="p.id">{{p.name}}</option></select></label><button class="button primary" :disabled="!target" @click="place">前往放置</button></div><RouterLink v-else class="button primary" to="/projects">创建方案</RouterLink></div></article></ResourceState></section></template>
