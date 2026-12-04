<script setup lang="ts">
import {computed} from 'vue'
import {useProjects} from '../stores/projects'
import PlanIllustration from '../components/PlanIllustration.vue'
import UiIcon from '../components/UiIcon.vue'
const store=useProjects()
const recent=computed(()=>[...store.projects.value].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0])
</script>
<template><section class="home"><div class="hero-copy"><h1>设计你的家</h1><p>从户型到家具，按你的想法布置每一处空间。</p><div class="hero-actions"><RouterLink class="button primary" to="/projects"><UiIcon name="plus"/>开始空间设计</RouterLink><RouterLink class="button secondary" to="/library"><UiIcon name="sofa"/>浏览家具</RouterLink></div><RouterLink v-if="recent" class="resume-project" :to="{name:'editor',params:{id:recent.id}}"><span class="resume-icon"><UiIcon name="clock"/></span><span><strong>继续设计</strong><span>{{recent.name}}</span></span><UiIcon name="chevron"/></RouterLink></div><figure class="hero-figure"><PlanIllustration/></figure></section></template>
<style scoped>.resume-project{display:flex;gap:12px;align-items:center;margin-top:28px;border-top:1px solid var(--line);padding:16px 0;max-width:380px;color:var(--sage)}.resume-project>span:nth-child(2){display:grid;flex:1;min-width:0;gap:3px}.resume-project strong{font-size:14px;color:var(--ink)}.resume-project>span:nth-child(2)>span{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted)}.resume-icon{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:var(--sage-light)}@media(max-width:768px){.resume-project{margin-top:12px;padding:8px 0}}</style>
