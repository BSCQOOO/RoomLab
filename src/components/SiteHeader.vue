<script setup lang="ts">
import {ref,watch} from 'vue'
import {RouterLink,useRoute} from 'vue-router'
const open=ref(false),route=useRoute()
watch(()=>route.fullPath,()=>{open.value=false})
const links=[{to:'/',label:'首页'},{to:'/projects',label:'我的方案'},{to:'/editor',label:'工作台'},{to:'/library',label:'家具库'},{to:'/analysis',label:'空间分析'},{to:'/compare',label:'方案对比'}]
</script>
<template><header class="site-header"><RouterLink to="/" class="brand" aria-label="筑间首页"><img :src="'./brand.svg'" width="38" height="38" alt=""><span>RoomLab <small>筑间</small></span></RouterLink><button class="menu-toggle button secondary" :aria-expanded="open" aria-controls="main-nav" @click="open=!open">菜单</button><nav id="main-nav" :class="{expanded:open}" aria-label="主导航"><RouterLink v-for="item in links" :key="item.to" :to="item.to">{{item.label}}</RouterLink></nav><RouterLink class="header-note" to="/guide">设计指南 ↗</RouterLink></header></template>
