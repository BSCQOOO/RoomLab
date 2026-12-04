<script setup lang="ts">
import {ref,computed,watch,onUnmounted} from 'vue'
import {useRoute} from 'vue-router'
import {loadFurniture} from '../services/resources'
import type {Furniture} from '../models/project'
import FurnitureArt from '../components/FurnitureArt.vue'
import ResourceState from '../components/ResourceState.vue'
const route=useRoute(),items=ref<Furniture[]>([]),loading=ref(false),error=ref('')
const item=computed(()=>items.value.find(i=>i.id===route.params.id))
let controller:AbortController|undefined
async function load(){controller?.abort();const active=new AbortController();controller=active;loading.value=true;error.value='';try{items.value=await loadFurniture(active.signal)}catch(e){if(!active.signal.aborted)error.value=e instanceof Error?e.message:'加载失败'}finally{if(controller===active)loading.value=false}}
watch(()=>route.params.id,load,{immediate:true});onUnmounted(()=>controller?.abort())
</script>
<template><section class="content-page"><RouterLink class="button secondary" to="/library">返回资源库</RouterLink><ResourceState :loading="loading" :error="error" :empty="!item" empty-text="家具不存在或已移除" @retry="load"><article v-if="item" class="detail-grid"><div class="surface"><FurnitureArt :item="item"/></div><div><span class="eyebrow">{{item.category}}</span><h1>{{item.name}}</h1><dl><dt>宽度</dt><dd>{{item.width}} cm</dd><dt>进深</dt><dd>{{item.depth}} cm</dd><dt>参考色</dt><dd><span class="swatch" :style="{background:item.color}"></span>{{item.color}}</dd></dl><p>在方案工作台选择对应家具，即可放置、旋转及修改尺寸。</p><RouterLink class="button primary" to="/projects">进入我的方案</RouterLink></div></article></ResourceState></section></template>
