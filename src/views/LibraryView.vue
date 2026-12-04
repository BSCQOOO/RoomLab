<script setup lang="ts">
import { computed,ref,onMounted,onUnmounted } from 'vue'
import type { Furniture } from '../models/project'
import {loadFurniture} from '../services/resources'
import SectionHeading from '../components/SectionHeading.vue'
import ResourceState from '../components/ResourceState.vue'
import ResourceCard from '../components/ResourceCard.vue'
const items=ref<Furniture[]>([]),loading=ref(false),error=ref(''),category=ref('全部'),search=ref('')
let controller:AbortController|undefined
const categories=computed(()=>['全部',...new Set(items.value.map(i=>i.category))])
const filtered=computed(()=>items.value.filter(i=>(category.value==='全部'||i.category===category.value)&&i.name.includes(search.value.trim())))
async function load(){controller?.abort();const active=new AbortController();controller=active;loading.value=true;error.value='';try{items.value=await loadFurniture(active.signal)}catch(e){if(!active.signal.aborted)error.value=e instanceof Error?e.message:'加载失败'}finally{if(controller===active)loading.value=false}}
onMounted(load);onUnmounted(()=>controller?.abort())
</script>
<template><section class="content-page"><SectionHeading eyebrow="OBJECT COLLECTION" title="家具资源库" description="以实际尺寸认识每一件家具，寻找适合你的空间组合。"/><div class="filter-bar"><button v-for="c in categories" :key="c" :class="['filter-chip',{active:category===c}]" :aria-pressed="category===c" @click="category=c">{{c}}</button><input v-model="search" aria-label="搜索家具" placeholder="搜索家具"></div><ResourceState :loading="loading" :error="error" :empty="!filtered.length" empty-text="没有符合条件的家具" @retry="load"><div class="resource-grid"><ResourceCard v-for="item in filtered" :key="item.id" :item="item"/></div></ResourceState></section></template>
