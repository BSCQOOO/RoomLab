<script setup lang="ts">
import { RouterView } from 'vue-router'
import SiteHeader from './components/SiteHeader.vue'
import WelcomeDialog from './components/WelcomeDialog.vue'
function focusMain(){document.getElementById('main-content')?.focus()}
</script>
<template><div class="app-shell"><button class="skip-link" @click="focusMain">跳转至主要内容</button><SiteHeader/><main id="main-content" class="main-content" tabindex="-1"><RouterView/></main><WelcomeDialog/></div></template>
