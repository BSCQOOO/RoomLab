<script setup lang="ts">
import {onMounted,onUnmounted,ref,watch} from 'vue'
import type {PreviewPlan} from '../editor/planBounds'
import {thumbnail} from '../render3d/renderer'
const props=defineProps<{plan:PreviewPlan}>()
const image=ref(''),error=ref(''),loading=ref(true);let version=0,alive=true,controller:AbortController|undefined
async function load(){
 controller?.abort();controller=new AbortController()
 const id=++version;error.value='';loading.value=true
 try{const result=await thumbnail(props.plan,controller.signal);if(alive&&id===version)image.value=result}
 catch{if(alive&&id===version){image.value='';error.value='设备暂不支持三维预览'}}
 finally{if(alive&&id===version)loading.value=false}
}
onMounted(load);watch(()=>props.plan,load,{deep:true});onUnmounted(()=>{alive=false;version++;controller?.abort()})
</script>
<template><div class="rendered-plan"><img v-if="image" :src="image" alt="基于当前方案的真实三维渲染" data-testid="rendered-plan" width="720" height="480"><span v-else role="status">{{error||(loading?'正在生成三维模型…':'暂无三维预览')}}</span></div></template>
<style scoped>.rendered-plan{width:100%;height:100%;display:grid;place-items:center;background:#f0eeeb;overflow:hidden;color:#68666a;font-size:13px}.rendered-plan img{width:100%;height:100%;object-fit:contain;display:block;animation:render-in .22s ease-out both}@keyframes render-in{from{opacity:0}to{opacity:1}}@media(prefers-reduced-motion:reduce){.rendered-plan img{animation:none}}</style>
