<script setup lang="ts">
import {ref,type DeepReadonly} from 'vue'
import type {ProjectSnapshot} from '../models/project'
defineProps<{snapshots:readonly DeepReadonly<ProjectSnapshot>[]}>()
const emit=defineEmits<{create:[name:string];restore:[id:string];remove:[id:string]}>()
const name=ref('')
function create(){const n=name.value.trim();if(n){emit('create',n);name.value=''}}
</script>
<template><section class="surface versions-panel"><h2>历史版本</h2><p>手动保存关键设计节点，最多 20 个版本。</p><form class="inline-form" @submit.prevent="create"><input v-model="name" aria-label="快照名称" required maxlength="60" placeholder="例如：初版布局"><button class="button secondary" :disabled="snapshots.length>=20">保存快照</button></form><p v-if="!snapshots.length">暂无历史快照</p><article v-for="s in snapshots" :key="s.id" class="snapshot-row"><div><strong>{{s.name}}</strong><p>{{new Date(s.createdAt).toLocaleString('zh-CN')}} · {{s.walls.length}} 墙段 · {{s.furniture.length}} 家具</p></div><div class="inline-actions"><button class="button secondary" @click="emit('restore',s.id)">恢复</button><button class="button secondary" @click="emit('remove',s.id)">删除快照</button></div></article></section></template>
<style scoped>.versions-panel{padding:18px;margin:18px 0}.versions-panel h2{margin:0 0 8px}.versions-panel form{margin:12px 0}.snapshot-row{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;border-top:1px solid var(--line);padding:12px 0}.snapshot-row .inline-actions{margin:0}.snapshot-row p{font-size:12px}.snapshot-row .button{min-height:32px;padding:5px 10px}</style>
