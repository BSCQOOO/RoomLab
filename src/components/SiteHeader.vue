<script setup lang="ts">
import {ref,watch,nextTick,onMounted,onUnmounted} from 'vue'
import {RouterLink,useRoute} from 'vue-router'
import UiIcon from './UiIcon.vue'
const open=ref(false),route=useRoute(),nav=ref<HTMLElement>(),bubble=ref<HTMLElement>()
watch(()=>route.fullPath,()=>{open.value=false})
const links=[{to:'/',label:'首页',icon:'home'},{to:'/projects',label:'我的方案',icon:'folder'},{to:'/editor',label:'工作台',icon:'plan'},{to:'/library',label:'家具库',icon:'sofa'},{to:'/analysis',label:'空间分析',icon:'chart'},{to:'/compare',label:'方案对比',icon:'compare'}]
function active(to:string){return to==='/'?route.path==='/':route.path===to||route.path.startsWith(to+'/')}
let motion:Animation|undefined,observer:ResizeObserver|undefined,ready=false,version=0
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
async function moveBubble(animate:boolean){
 const token=++version
 await nextTick()
 if(token!==version)return
 const n=nav.value,b=bubble.value,link=n?.querySelector<HTMLElement>('a.active:not(.mobile-guide)')
 if(!n||!b)return
 if(!link||n.clientWidth===0||window.innerWidth<=900){motion?.cancel();motion=undefined;b.style.opacity='0';ready=false;return}
 const ns=n.getBoundingClientRect(),ls=link.getBoundingClientRect(),target={left:ls.left-ns.left-n.clientLeft,top:ls.top-ns.top-n.clientTop,width:ls.width,height:ls.height}
 const old=b.getBoundingClientRect(),from={left:old.left-ns.left-n.clientLeft,top:old.top-ns.top-n.clientTop,width:old.width,height:old.height}
 motion?.cancel();motion=undefined
 for(const k of ['left','top','width','height'] as const)b.style[k]=target[k]+'px'
 b.style.opacity='1'
 const travel=target.left+target.width/2-from.left-from.width/2
 if(animate&&ready&&!reduced.matches&&Math.abs(travel)>.5&&typeof b.animate==='function'){
  const stretch=Math.min(32,Math.abs(travel)*.23),center=from.left+from.width/2+travel*.56,w=(from.width+target.width)/2+stretch
  const frame=(l:number,t:number,w:number,h:number,transform='scaleY(1)')=>({left:l+'px',top:t+'px',width:w+'px',height:h+'px',transform})
  motion=b.animate([{...frame(from.left,from.top,from.width,from.height),offset:0},{...frame(center-w/2,target.top,w,target.height,'scaleY(.86)'),offset:.56},{...frame(target.left+(travel>0?4:-4),target.top,target.width,target.height,'scaleY(1.035)'),offset:.85},{...frame(target.left,target.top,target.width,target.height),offset:1}],{duration:390,easing:'cubic-bezier(.22,.72,.24,1)'})
 }
 ready=true
}
function resizeBubble(){void moveBubble(false)}
watch(()=>route.path,()=>void moveBubble(true),{flush:'post'})
watch(open,()=>void moveBubble(false),{flush:'post'})
onMounted(()=>{void moveBubble(false);if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(resizeBubble);if(nav.value)observer.observe(nav.value)}window.addEventListener('resize',resizeBubble);reduced.addEventListener('change',resizeBubble)})
onUnmounted(()=>{version++;motion?.cancel();observer?.disconnect();window.removeEventListener('resize',resizeBubble);reduced.removeEventListener('change',resizeBubble)})
function help(){window.dispatchEvent(new Event('roomlab:help'))}
</script>
<template><header class="site-header"><RouterLink to="/" class="brand" aria-label="筑间首页"><span class="brand-mark"><img :src="'./brand.svg'" alt="" width="32" height="32"></span><span class="brand-name">筑间 <small>RoomLab</small></span></RouterLink><button class="menu-toggle button secondary" :aria-expanded="open" aria-controls="main-nav" @click="open=!open"><UiIcon name="menu"/>菜单</button><nav ref="nav" id="main-nav" :class="{expanded:open}" aria-label="主导航"><RouterLink v-for="item in links" :key="item.to" :to="item.to" :class="{active:active(item.to)}" :aria-current="active(item.to)?'page':undefined"><UiIcon :name="item.icon" :size="18"/><span>{{item.label}}</span><span v-if="active(item.to)" class="nav-dot" aria-hidden="true"></span></RouterLink><RouterLink to="/guide" class="mobile-guide" :class="{active:active('/guide')}"><UiIcon name="book" :size="18"/>设计指南</RouterLink><span ref="bubble" class="nav-bubble" data-testid="nav-bubble" aria-hidden="true"></span></nav><div class="header-actions"><RouterLink class="header-note" to="/guide" aria-label="设计指南" title="设计指南"><UiIcon name="book"/><span>指南</span></RouterLink><button type="button" class="help-button" aria-label="使用帮助" title="使用帮助" @click="help"><UiIcon name="help" :size="22"/></button></div></header></template>
<style scoped>.site-header{position:sticky;top:0;z-index:10;height:var(--header-height);flex:none;background:var(--panel);border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 12px 0 16px}.brand{display:flex;align-items:center;gap:10px;flex:none}.brand-mark{width:40px;height:40px;display:grid;place-items:center;border-radius:11px;background:#f2f2f5}.brand-name{font-weight:700;font-size:20px;white-space:nowrap;line-height:1.05}.brand-name small{display:block;font-size:12px;font-weight:500;color:var(--muted);margin-top:5px}.site-header nav{display:flex;align-items:center;gap:4px;padding:3px;border-radius:999px;background:#f5f5f7;border:1px solid transparent;flex:none}.site-header nav a{position:relative;display:flex;align-items:center;justify-content:center;gap:7px;padding:10px 12px;min-height:38px;border-radius:999px;white-space:nowrap;font-size:14px;font-weight:500;color:var(--muted);transition:background var(--motion-fast),color var(--motion-fast);border:1px solid transparent}.site-header nav a:hover{background:var(--sage-light);color:var(--sage)}.site-header nav a.active{background:#fff;color:var(--accent);border-color:#e4e4e9;box-shadow:0 1px 4px #0000000d}.nav-dot{display:none}.header-actions{display:flex;align-items:center;gap:2px;flex:none}.header-note,.help-button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;min-width:44px;color:var(--muted);border:0;border-radius:10px;background:transparent;font-size:14px}.header-note:hover,.help-button:hover{background:var(--sage-light);color:var(--sage)}.menu-toggle,.mobile-guide{display:none!important}@media(max-width:1100px){.site-header{gap:8px;padding:0 10px}.site-header nav a{padding:9px 10px;gap:5px;font-size:13px}.header-note span{display:none}}@media(max-width:900px){.site-header{gap:8px}.menu-toggle{display:inline-flex!important;margin-left:auto}.site-header nav{display:none;position:absolute;top:calc(var(--header-height) - 3px);left:12px;right:12px;flex-wrap:wrap;gap:6px;padding:12px;background:var(--panel);box-shadow:var(--shadow-md)}.site-header nav.expanded{display:flex}.site-header nav a{flex:1 1 30%;min-width:90px}.mobile-guide{display:flex!important}.header-note{display:none}.brand-mark{width:36px;height:36px}.brand-name{font-size:18px}}.site-header .brand{margin-right:auto}.site-header nav{margin-left:auto;min-width:0}.site-header{justify-content:flex-end}
 .site-header{width:100%;flex-shrink:0}.site-header nav a{font-weight:500;flex-shrink:0}.site-header nav a.active{font-weight:500}.site-header nav a svg{flex:none}@media(min-width:901px){.site-header nav a{width:102px;padding-inline:6px}.site-header nav a:nth-child(1){width:76px}.site-header nav a:nth-child(3),.site-header nav a:nth-child(4){width:88px}}@media(min-width:901px) and (max-width:1100px){.site-header nav a{width:90px}.site-header nav a:nth-child(1){width:62px}.site-header nav a:nth-child(3),.site-header nav a:nth-child(4){width:76px}}

.site-header nav{position:relative;isolation:isolate}.nav-bubble{position:absolute;display:block;pointer-events:none;z-index:0;opacity:0;background:#fff;border:1px solid #e4e4e9;border-radius:999px;box-shadow:0 2px 7px #00000012;transform-origin:center;will-change:left,width,transform}.site-header nav a{z-index:1}.site-header nav a>span,.site-header nav a>svg{transition:transform 140ms cubic-bezier(.2,.8,.2,1)}.site-header nav a:active>span,.site-header nav a:active>svg{transform:scale(.94)}
@media(min-width:901px){.site-header nav a.active,.site-header nav a.active:hover{background:transparent;border-color:transparent;box-shadow:none;color:var(--accent)}.site-header nav a:not(.active):hover{background:#ffffff88}}
@media(max-width:900px){.site-header nav{position:absolute}.nav-bubble{display:block}.site-header nav.expanded{animation:mobileNavIn .18s ease-out}.site-header nav.expanded a.active{background:transparent;border-color:transparent;box-shadow:none;color:var(--accent)}@keyframes mobileNavIn{from{opacity:.5;transform:translateY(-4px)}to{opacity:1;transform:translateY(0)}}}

@media(max-width:900px){.site-header nav{left:0;right:0;top:100%;margin:0;border:0;border-bottom:1px solid var(--line);border-radius:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:10px 12px;background:var(--panel);visibility:hidden;pointer-events:none;opacity:0;clip-path:inset(0 0 100% 0);transform:translateY(-5px);transition:clip-path .24s var(--motion-ease),transform .24s var(--motion-ease),opacity .18s,visibility 0s linear .24s}.site-header nav.expanded{display:grid;visibility:visible;pointer-events:auto;opacity:1;clip-path:inset(0);transform:translateY(0);transition-delay:0s;animation:none}.site-header nav a{min-width:0;min-height:44px;justify-content:flex-start;border-radius:6px;padding:9px 12px}.site-header nav.expanded a.active{background:#eef4ff;color:var(--accent);border-color:transparent}.nav-bubble{display:none!important}}
@media(max-width:900px) and (prefers-reduced-motion:reduce){.site-header nav{transition:none;transform:none}}
</style>
