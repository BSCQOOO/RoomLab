<script setup lang="ts">
import {ref,computed,watch,onUnmounted} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {useProjects} from '../stores/projects'
import {loadFurniture} from '../services/resources'
import type {Furniture} from '../models/project'
import UiIcon from '../components/UiIcon.vue'
import FurnitureArt from '../components/FurnitureArt.vue'
import ResourceState from '../components/ResourceState.vue'
const route=useRoute(),router=useRouter(),store=useProjects(),target=ref(''),items=ref<Furniture[]>([]),loading=ref(false),error=ref('')
const item=computed(()=>items.value.find(i=>i.id===route.params.id))
function place(){if(item.value&&store.projects.value.some(p=>p.id===target.value))void router.push({name:'editor',params:{id:target.value},query:{furniture:item.value.id}})}
let controller:AbortController|undefined
async function load(){controller?.abort();const active=new AbortController();controller=active;loading.value=true;error.value='';try{items.value=await loadFurniture(active.signal)}catch(e){if(!active.signal.aborted)error.value=e instanceof Error?e.message:'加载失败'}finally{if(controller===active)loading.value=false}}
watch(()=>route.params.id,load,{immediate:true});onUnmounted(()=>controller?.abort())
</script>
<template><section class="content-page detail-page"><RouterLink class="button secondary" to="/library"><UiIcon name="back"/>返回资源库</RouterLink><ResourceState :loading="loading" :error="error" :empty="!item" empty-text="家具不存在或已移除" @retry="load"><article v-if="item" class="detail-grid"><div class="detail-art"><FurnitureArt :item="item"/></div><div class="surface detail-info"><span class="detail-category">{{item.category}}</span><h1>{{item.name}}</h1><dl><div><dt>宽度</dt><dd>{{item.width}} cm</dd></div><div><dt>进深</dt><dd>{{item.depth}} cm</dd></div><div class="detail-color"><dt>参考色</dt><dd><span class="swatch" :style="{background:item.color}"></span>{{item.color}}</dd></div></dl><div v-if="store.projects.value.length" class="detail-placement"><label>添加到方案 <select v-model="target"><option value="">选择方案</option><option v-for="p in store.projects.value" :key="p.id" :value="p.id">{{p.name}}</option></select></label><button class="button primary" :disabled="!target" @click="place">前往放置<UiIcon name="arrow"/></button></div><RouterLink v-else class="button primary" to="/projects"><UiIcon name="plus"/>创建方案</RouterLink></div></article></ResourceState></section></template>
<style scoped>.detail-art{display:grid;place-items:center;aspect-ratio:1.15;min-width:0;border:1px solid var(--line);border-radius:var(--radius);background:#edeae2;padding:24px}.detail-art :deep(svg){background:none;max-height:none;height:100%;width:100%}.detail-category{display:inline-block;color:var(--sage);background:var(--sage-light);padding:4px 10px;border-radius:8px;font-size:14px;margin-bottom:12px}.detail-info dl{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.detail-info dl>div{border:1px solid var(--line);border-radius:10px;padding:14px}.detail-info dt{font-size:14px;color:var(--muted);margin-bottom:8px}.detail-info dd{font-size:20px;font-weight:600;font-variant-numeric:tabular-nums}.detail-color{grid-column:1/-1}.detail-placement{display:grid;gap:12px}.detail-placement label{display:grid;gap:8px;font-size:14px}.detail-placement select{width:100%}.detail-placement .button{justify-content:space-between}@media(max-width:500px){.detail-art{padding:12px}.detail-info h1{font-size:25px}}</style>
