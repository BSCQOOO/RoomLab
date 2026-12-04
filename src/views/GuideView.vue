<script setup lang="ts">
import SectionHeading from '../components/SectionHeading.vue'
const steps = [{title:'确定空间',body:'先记录房屋墙体长度、转角及门窗位置，保留斜墙与凹角。'},{title:'规划动线',body:'明确生活需求，预留出入口、通道及家具开合范围。'},{title:'选择家具',body:'根据实际尺寸比较家具的大小、颜色与摆放方向。'},{title:'复核方案',body:'检查空间利用率及通行冲突，再比较不同布置。'}]
</script>
<template><section class="content-page"><SectionHeading eyebrow="DESIGN GUIDE" title="从空间到生活" description="四个设计准备步骤，帮助你开始自己的平面规划。"/><div class="guide-grid"><article v-for="(step,i) in steps" :key="step.title" class="surface"><span class="eyebrow">0{{i+1}}</span><h2>{{step.title}}</h2><p>{{step.body}}</p></article></div><RouterLink class="button secondary" to="/">返回首页</RouterLink></section></template>
