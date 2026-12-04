<script setup lang="ts">
import UiIcon from './UiIcon.vue'
import {ref,onUnmounted} from 'vue'
import {quickRoom,presets} from '../editor/layoutSuggestions'
import {loadFurniture} from '../services/resources'
import {useProjects} from '../stores/projects'
import {useRouter} from 'vue-router'
const name=ref('我的单间'),width=ref(400),depth=ref(350),preset=ref('bedroom'),busy=ref(false),error=ref(''),store=useProjects(),router=useRouter()
let controller:AbortController|undefined
async function create(){
 controller?.abort();const ctrl=new AbortController();controller=ctrl;busy.value=true;error.value=''
 try{const resources=await loadFurniture(ctrl.signal);if(ctrl.signal.aborted)return;const plan=quickRoom(Number(width.value),Number(depth.value),resources,preset.value);const p=store.createWithPlan(name.value,plan);void router.push({name:'editor',params:{id:p.id},query:{quick:plan.skipped.length?'partial':'complete'}})}
 catch(e){if(!ctrl.signal.aborted)error.value=e instanceof Error?e.message:'创建失败'}finally{if(controller===ctrl)busy.value=false}
}
onUnmounted(()=>controller?.abort())
</script>
<template><section class="surface quick-panel"><div class="quick-title"><span><UiIcon name="plan"/></span><h2>单间快速设计</h2></div><form @submit.prevent="create"><label>快速方案名称 <input v-model="name" maxlength="60" required></label><label>房间宽度（cm） <input v-model.number="width" type="number" min="200" max="1200" required></label><label>房间进深（cm） <input v-model.number="depth" type="number" min="200" max="1200" required></label><label>房间用途 <select v-model="preset"><option v-for="p in presets" :key="p.id" :value="p.id">{{p.name}}</option></select></label><button class="button primary" :disabled="busy||!!store.error.value">{{busy?'生成中…':'生成快速方案'}}</button></form><p v-if="error" role="alert">{{error}}</p></section></template>
<style scoped>.quick-panel{margin:0}.quick-title{display:flex;align-items:center;gap:12px;margin-bottom:20px}.quick-title span{width:40px;height:40px;display:grid;place-items:center;border-radius:10px;background:var(--sage-light);color:var(--sage)}.quick-title h2{margin:0;font-size:18px}.quick-panel form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end;gap:12px}.quick-panel label{display:grid;gap:8px;font-size:14px}.quick-panel input,.quick-panel select{width:100%}.quick-panel .button{grid-column:1/-1}.quick-panel [role=alert]{color:var(--danger);margin-top:12px}@media(max-width:400px){.quick-panel form{grid-template-columns:1fr}}</style>
