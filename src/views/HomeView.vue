<script setup lang="ts">
import { RouterLink } from 'vue-router'
import PlanIllustration from '../components/PlanIllustration.vue'
</script>
<template><section class="home"><div class="hero-copy"><h1>设计你的家</h1><p>绘制户型、摆放家具，找到适合自己的布局。</p><div class="hero-actions"><RouterLink class="button primary" to="/projects">开始空间设计 <span aria-hidden="true">→</span></RouterLink><RouterLink class="button secondary" to="/library">浏览家具</RouterLink></div></div><figure class="hero-figure"><PlanIllustration/></figure></section></template>
