<script setup lang="ts">
defineProps<{ eyebrow?: string; title: string; description?: string }>()
</script>
<template><header class="section-heading"><h1>{{ title }}</h1><slot /></header></template>
