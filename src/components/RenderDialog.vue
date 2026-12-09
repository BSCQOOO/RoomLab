<script setup lang="ts">
import {ref,nextTick,onMounted,onUnmounted,watch} from 'vue'
import type {PreviewPlan} from '../editor/planBounds'
import type {Viewer,ViewAngle} from '../render3d/renderer'
import type {Detail} from '../render3d/scene'
import LiquidTabs from './LiquidTabs.vue'
const props=defineProps<{plan:PreviewPlan}>()
const emit=defineEmits<{close:[]}>()
const dialog=ref<HTMLDialogElement>(),canvas=ref<HTMLCanvasElement>(),stage=ref<HTMLElement>()
const photo=ref(false),photoStatus=ref(''),canvasKey=ref(0),detailError=ref(''),busy=ref(true),error=ref(''),quality=ref<Detail>('high'),angle=ref<ViewAngle>('section')
let viewer:Viewer|undefined,observer:ResizeObserver|undefined,token=0,alive=true
const angles=[{id:'section',label:'建筑剖视'},{id:'iso',label:'自由预览'},{id:'top',label:'正俯视'}],qualities=[{id:'preview',label:'流畅'},{id:'high',label:'精细'}]
function resize(){if(stage.value&&viewer){const {width,height}=stage.value.getBoundingClientRect();if(width>0&&height>0)viewer.resize(Math.floor(width),Math.floor(height))}}
async function start(){
 const version=++token;photo.value=false;photoStatus.value='';busy.value=true;error.value='';detailError.value='';viewer?.dispose();viewer=undefined;canvasKey.value++
 await nextTick();await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
 if(!alive||version!==token||!canvas.value)return
 try{const {attachViewer}=await import('../render3d/renderer')
  if(!alive||version!==token||!canvas.value)return
  const initialView=angle.value
  const next=await attachViewer(canvas.value,props.plan,quality.value,initialView)
  if(!alive||version!==token){next.dispose();return}
  viewer=next;resize()
  if(angle.value!==initialView)viewer.view(angle.value)
  busy.value=false
 }catch(e){if(alive&&version===token){viewer?.dispose();viewer=undefined;const stage=e&&typeof e==='object'&&'stage' in e?e.stage:null;error.value=stage==='webgl'?'无法创建 WebGL 2 图形上下文，请检查浏览器图形加速。':stage==='scene'?'三维场景建模失败。':stage==='draw'?'三维画面绘制失败，可尝试流畅模式。':'三维渲染初始化失败。';detailError.value=e instanceof Error?e.message:String(e);busy.value=false;console.warn('RoomLab 3D:',e)}}
}
onMounted(async()=>{dialog.value?.showModal();await nextTick();if(typeof ResizeObserver!=='undefined'&&stage.value){observer=new ResizeObserver(resize);observer.observe(stage.value)}void start()})
onUnmounted(()=>{alive=false;token++;observer?.disconnect();viewer?.dispose()})
function setAngle(value:string){if(value==='section'||value==='iso'||value==='top'){photo.value=false;photoStatus.value='';angle.value=value;viewer?.view(value)}}
function setQuality(value:string){if((value==='high'||value==='preview')&&value!==quality.value){quality.value=value;void start()}}
watch(()=>props.plan,()=>void start(),{deep:true})
function togglePhoto(){if(!viewer)return;if(photo.value){photo.value=false;photoStatus.value='';viewer.realtime();return}photo.value=true;void viewer.photographic(message=>{photoStatus.value=message;if(!message.startsWith('光线追踪 ')&&!message.startsWith('正在'))photo.value=false})}
function save(){if(!viewer)return;try{const a=document.createElement('a');a.href=viewer.capture();a.download='RoomLab-3D-render.png';a.click()}catch{error.value='图片导出失败，请重试'}}
</script>
<template><dialog ref="dialog" class="render-dialog" aria-label="3D渲染预览" @close="emit('close')"><header><div><h2>空间渲染</h2><p>三维建筑模型 · WebGL</p></div><button class="close" aria-label="关闭渲染" @click="dialog?.close()"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M7 7L17 17M17 7L7 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></header><div ref="stage" class="render-stage"><canvas ref="canvas" :key="canvasKey" class="webgl-canvas" aria-label="可交互三维空间模型" :data-testid="!busy&&!error?'rendered-plan':undefined" :style="{visibility:busy||error?'hidden':'visible'}"/><div v-if="busy||error" class="render-status" :role="error?'alert':'status'"><span v-if="busy" class="spinner"/><p>{{error||'正在构建三维网格与材质…'}}</p><p v-if="detailError" class="render-error-detail" data-testid="render-error-detail">{{detailError}}</p><button v-if="error" class="button secondary" @click="start">重新渲染</button><button v-if="error&&quality==='high'" class="button secondary" @click="setQuality('preview')">尝试流畅模式</button></div></div><footer><div class="render-options"><LiquidTabs :options="angles" :model-value="angle" label="渲染视角" @change="setAngle"/><LiquidTabs :options="qualities" :model-value="quality" label="渲染质量" @change="setQuality"/></div><button class="button secondary" :disabled="busy||!!error" @click="togglePhoto">{{photo?'返回实时预览':'光线追踪'}}</button><button class="button secondary" :disabled="busy||!!error" @click="save">导出 PNG</button></footer><p class="render-hint" role="status">{{photoStatus||(angle==='top'?'正俯视已锁定 · 滚轮缩放 · 右键拖动平移':angle==='section'?'16° 离开正俯视 · 正交投影 · 滚轮缩放 · 右键平移':'32° 透视 · 拖动旋转 · 滚轮缩放 · 右键平移')}}</p></dialog></template>
<style scoped>.render-dialog{width:min(1180px,calc(100vw - 24px));height:min(920px,calc(100dvh - 24px));max-height:calc(100dvh - 24px);border:1px solid var(--line);border-radius:24px;background:white;color:var(--ink);padding:18px;overflow:hidden;box-shadow:0 24px 80px #0003}.render-dialog[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:12px}.render-dialog::backdrop{background:#0005;backdrop-filter:blur(3px)}header,footer{display:flex;align-items:center;justify-content:space-between;gap:10px}h2{font-size:22px}p{font-size:13px;color:var(--muted)}.close{width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:50%;background:#f5f5f7;color:#6e6e73;padding:0}.close:hover{box-shadow:0 2px 10px #0002;background:white}.render-stage{position:relative;min-width:0;min-height:0;background:#f5f3ef;border-radius:16px;overflow:hidden}.webgl-canvas{position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;outline:none}.render-status{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:20px}.render-error-detail{max-width:100%;overflow-wrap:anywhere;font-family:monospace;user-select:text}.render-options{display:flex;gap:8px;flex-wrap:wrap}.render-options :deep(.liquid-tabs){min-width:145px}.render-options :deep(.liquid-tabs:first-child){min-width:212px}.render-hint{text-align:center;font-size:11px}@media(max-width:600px){.render-dialog{padding:12px;gap:8px}footer{flex-wrap:wrap}.render-options{width:100%}.render-options :deep(.liquid-tabs:first-child){min-width:170px;flex:1.5}.render-options :deep(.liquid-tabs){flex:1;min-width:120px}footer>.button{width:100%}}</style>
