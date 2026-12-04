<script setup lang="ts">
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
<template><section class="surface quick-panel"><h2>单间快速设计</h2><p>输入长宽和用途，即可生成包含门与家具建议的可编辑方案。</p><form @submit.prevent="create"><label>快速方案名称 <input v-model="name" maxlength="60" required></label><label>房间宽度（cm） <input v-model.number="width" type="number" min="200" max="1200" required></label><label>房间进深（cm） <input v-model.number="depth" type="number" min="200" max="1200" required></label><label>房间用途 <select v-model="preset"><option v-for="p in presets" :key="p.id" :value="p.id">{{p.name}}</option></select></label><button class="button primary" :disabled="busy||!!store.error.value">{{busy?'生成中…':'生成快速方案'}}</button></form><p v-if="error" role="alert">{{error}}</p><p class="quick-note">规则搜索生成初始布局；空间不足的家具会跳过。可在工作台继续自由编辑，不代表最佳动线。</p></section></template>
<style scoped>.quick-panel{margin:18px 0}.quick-panel form{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));align-items:end;gap:12px;margin-top:12px}.quick-panel label{display:grid;gap:5px;font-size:13px}.quick-panel input,.quick-panel select{width:100%}.quick-note{font-size:12px;color:var(--muted);margin-top:12px}</style>
