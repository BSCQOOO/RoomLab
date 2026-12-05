<script setup lang="ts">
import {ref,onMounted,onUnmounted} from 'vue'
const dialog=ref<HTMLDialogElement>()
const KEY='roomlab.welcome.v1'
function open(){if(dialog.value&&!dialog.value.open)dialog.value.showModal()}
function close(){dialog.value?.close()}
function remember(){try{localStorage.setItem(KEY,'1')}catch{}}
onMounted(()=>{try{if(localStorage.getItem(KEY)!=='1')open()}catch{open()}window.addEventListener('roomlab:help',open)})
onUnmounted(()=>window.removeEventListener('roomlab:help',open))
</script>
<template><dialog ref="dialog" class="welcome-dialog" aria-labelledby="welcome-title" @close="remember"><div class="welcome-head"><span class="welcome-logo"><img :src="'./brand.svg'" alt="" width="34" height="34"></span><button type="button" class="dialog-close" aria-label="关闭使用指南" @click="close">×</button></div><h2 id="welcome-title">欢迎使用筑间</h2><p>用四步完成你的第一份空间设计。</p><div class="welcome-steps"><article><b>1</b><div><strong>新建方案</strong><p>在我的方案中创建，或输入房间尺寸快速生成。</p></div></article><article><b>2</b><div><strong>绘制户型</strong><p>点击画布连接墙体，闭合后自动识别房间。</p></div></article><article><b>3</b><div><strong>布置家具</strong><p>从家具栏拖到画布，选择后按 R 每次旋转 1°，长按连续旋转。手机可点击放置。</p></div></article><article><b>4</b><div><strong>保存与分享</strong><p>修改自动保存；在方案管理中备份，在对比页导出图片。</p></div></article></div><div class="welcome-actions"><RouterLink class="button secondary" to="/guide" @click="close">完整设计指南</RouterLink><button class="button primary welcome-start" @click="close">开始使用</button></div></dialog></template>
<style scoped>.welcome-dialog{border:1px solid var(--line);border-radius:16px;background:var(--panel);color:var(--ink);width:min(470px,calc(100% - 28px));max-height:calc(100dvh - 28px);padding:26px;box-shadow:0 24px 90px #28332e30;overflow:auto}.welcome-dialog::backdrop{background:#222b2655;}.welcome-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}.welcome-logo{display:grid;place-items:center;width:52px;height:52px;border-radius:15px;background:#f2f2f5}.dialog-close{border:0;border-radius:50%;background:#f2f2f5;width:44px;height:44px;color:#39433b;font-size:24px}.welcome-dialog h2{font-size:24px;margin-bottom:5px}.welcome-steps{display:grid;gap:16px;margin:22px 0}.welcome-steps article{display:flex;gap:12px;align-items:flex-start}.welcome-steps b{display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:9px;background:var(--sage-light);color:var(--sage)}.welcome-steps strong{font-size:15px}.welcome-steps p{font-size:14px;line-height:1.6}.welcome-start{width:100%;min-height:46px}.welcome-logo img{filter:grayscale(1)}
.welcome-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}.welcome-actions .button{min-height:44px}
</style>
