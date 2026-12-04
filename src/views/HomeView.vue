<script setup lang="ts">
import { RouterLink } from 'vue-router'
import PlanIllustration from '../components/PlanIllustration.vue'
</script>
<template>
 <section class="home">
  <div class="hero-copy"><span class="eyebrow"><i></i> ROOMLAB / INTERIOR STUDIO</span><h1>让空间，<br>成为生活的<span> 答案。</span></h1><p>从一段墙体开始，探索家的更多可能。<br>自由绘制户型，布置家具，找到适合自己的生活尺度。</p><div class="hero-actions"><RouterLink class="button primary" to="/projects">开始空间设计 <span aria-hidden="true">↗</span></RouterLink><RouterLink class="button secondary" to="/library">浏览家具</RouterLink></div><div class="hero-meta"><span>01 / 自由空间</span><span>02 / 家具布局</span><span>03 / 生活灵感</span></div></div>
  <figure class="hero-figure"><div class="figure-top"><span>空间研究 / 001</span><span>TOP VIEW</span></div><PlanIllustration/><figcaption><span>不规则户型 · 设计示意</span><span>ROOMLAB STUDIO</span></figcaption></figure>
  <footer class="home-foot"><span>为日常生活而设计。</span><span>筑间 / ROOMLAB</span></footer>
 </section>
</template>
