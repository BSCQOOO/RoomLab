<script setup lang="ts">
import UiIcon from './UiIcon.vue'
defineProps<{ loading?: boolean; error?: string; empty?: boolean; emptyText?: string }>()
defineEmits<{ retry: [] }>()
</script>
<template><div v-if="loading" class="status-panel" role="status"><span class="spinner"></span><p>正在加载资源…</p></div><div v-else-if="error" class="status-panel" role="alert"><UiIcon name="alert" :size="32"/><p>{{error}}</p><button class="button secondary" @click="$emit('retry')">重新加载</button></div><div v-else-if="empty" class="status-panel"><UiIcon name="folder" :size="36"/><p>{{emptyText || '暂无内容'}}</p><slot name="empty"/></div><slot v-else/></template>
