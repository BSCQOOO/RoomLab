<script setup lang="ts">
import { RouterLink } from 'vue-router'
const links = [{to:'/',label:'首页'},{to:'/guide',label:'设计指南'}]
</script>
<template>
  <header class="site-header">
    <RouterLink to="/" class="brand" aria-label="筑间首页">
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="12" fill="#657d62"/><path d="M10 28V12h20v16H10m10-16v9h10m-10 7v-3" fill="none" stroke="#fffaf1" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span>RoomLab <small>筑间</small></span>
    </RouterLink>
    <nav aria-label="主导航"><RouterLink v-for="item in links" :key="item.to" :to="item.to">{{ item.label }}</RouterLink></nav>
    <span class="header-note">空间设计工作室</span>
  </header>
</template>
