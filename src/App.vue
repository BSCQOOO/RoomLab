<script setup lang="ts">
import { RouterView,useRoute } from 'vue-router'
import {ref,watch} from 'vue'
const route=useRoute(),main=ref<HTMLElement>()
watch(()=>route.path,()=>{if(main.value)main.value.scrollTop=0},{flush:'post'})
import SiteHeader from './components/SiteHeader.vue'
import WelcomeDialog from './components/WelcomeDialog.vue'
function focusMain(){document.getElementById('main-content')?.focus()}
</script>
<template><div class="app-shell"><button class="skip-link" @click="focusMain">跳转至主要内容</button><SiteHeader/><main ref="main" id="main-content" class="main-content" tabindex="-1"><RouterView v-slot="{Component,route:currentRoute}"><KeepAlive include="HomeView,LibraryView"><component :is="Component" :key="currentRoute.name" class="page-arrival"/></KeepAlive></RouterView></main><WelcomeDialog/></div></template>
