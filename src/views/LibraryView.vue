<script setup lang="ts">
import { computed,ref,shallowRef,onMounted,onUnmounted,onActivated,onDeactivated,nextTick,watch } from 'vue'
import type { Furniture } from '../models/project'
import {loadFurniture,cachedFurniture} from '../services/resources'
import SectionHeading from '../components/SectionHeading.vue'
import ResourceState from '../components/ResourceState.vue'
import UiIcon from '../components/UiIcon.vue'
import ResourceCard from '../components/ResourceCard.vue'
const items=shallowRef<Furniture[]>(cachedFurniture()??[]),loading=ref(!cachedFurniture()),error=ref(''),category=ref('全部'),search=ref('')
let controller:AbortController|undefined,observer:IntersectionObserver|undefined,resize:ResizeObserver|undefined
const grid=ref<HTMLElement>()
let frame=0,artFrame=0,active=true
const visibleArt=shallowRef(new Set<string>())
const pending=new Set<string>()
// Keep the lightweight links for navigation and focus. Release heavy vector
// artwork when the card leaves the overscan band, even after a long scroll.
function flushArt(){
 artFrame=0
 if(!active)return
 const next=new Set(visibleArt.value)
 for(const id of [...pending].slice(0,4)){next.add(id);pending.delete(id)}
 visibleArt.value=next
 if(pending.size)artFrame=requestAnimationFrame(flushArt)
}
function queueArt(el:Element){
 const id=(el as HTMLElement).dataset.resourceId
 if(!active||!id||visibleArt.value.has(id))return
 pending.add(id)
 if(!artFrame)artFrame=requestAnimationFrame(flushArt)
}
function observeArt(entries:IntersectionObserverEntry[]){
 if(!active)return
 let next:Set<string>|undefined
 for(const {target,isIntersecting} of entries){
  if(!grid.value?.contains(target))continue
  const id=(target as HTMLElement).dataset.resourceId!
  if(isIntersecting){
   target.classList.add('row-visible')
   queueArt(target)
  }else{
   pending.delete(id)
   if(visibleArt.value.has(id))(next??=new Set(visibleArt.value)).delete(id)
  }
 }
 if(next)visibleArt.value=next
}
function revealRows(){
 if(!active)return
 cancelAnimationFrame(frame)
 frame=requestAnimationFrame(()=>{
  const el=grid.value;if(!el||!active)return
  const columns=Math.max(1,getComputedStyle(el).gridTemplateColumns.split(' ').length)
  const cards=el.querySelectorAll<HTMLElement>('.resource-card')
  cards.forEach((card,i)=>{
   card.style.setProperty('--row-delay',Math.min(Math.floor(i/columns),5)*42+'ms')
   if(observer)observer.observe(card)
   else{card.classList.add('row-visible');queueArt(card)}
  })
 })
}
watch([grid,items,category,search],()=>{
 observer?.disconnect();observer?.takeRecords();pending.clear()
 resize?.disconnect()
 if(active&&grid.value)resize?.observe(grid.value)
 const shown=new Set(filtered.value.map(item=>item.id))
 if([...visibleArt.value].some(id=>!shown.has(id))){
  visibleArt.value=new Set([...visibleArt.value].filter(id=>shown.has(id)))
 }
 revealRows()
},{flush:'post'})
const catalogueIndex=computed(()=>{
 const index=new Map<string,Furniture[]>([['全部',items.value]])
 for(const item of items.value){const row=index.get(item.category);if(row)row.push(item);else index.set(item.category,[item])}
 return index
})
const categories=computed(()=>[...catalogueIndex.value.keys()])
const filtered=computed(()=>{const group=catalogueIndex.value.get(category.value)??[],query=search.value.trim();return query?group.filter(i=>i.name.includes(query)):group})
async function load(){controller?.abort();const active=new AbortController();controller=active;loading.value=true;error.value='';try{items.value=await loadFurniture(active.signal)}catch(e){if(!active.signal.aborted)error.value=e instanceof Error?e.message:'加载失败'}finally{if(controller===active)loading.value=false}}
onMounted(()=>{
 if(typeof IntersectionObserver!=='undefined'){
  observer=new IntersectionObserver(observeArt,{root:null,rootMargin:'70px',threshold:0})
 }
 if(typeof ResizeObserver!=='undefined')resize=new ResizeObserver(revealRows)
 const cached=cachedFurniture()
 if(cached){items.value=cached;loading.value=false;revealRows()}else void load()
})
onActivated(()=>{
 active=true
 void nextTick(()=>{if(grid.value)resize?.observe(grid.value);revealRows()})
})
onDeactivated(()=>{active=false;observer?.disconnect();resize?.disconnect();cancelAnimationFrame(frame);cancelAnimationFrame(artFrame);frame=artFrame=0;pending.clear()})
onUnmounted(()=>{controller?.abort();observer?.disconnect();resize?.disconnect();cancelAnimationFrame(frame);cancelAnimationFrame(artFrame);pending.clear()})
</script>
<template><section class="content-page library-page"><div class="catalog-layout"><aside class="surface catalog-sidebar"><h2>分类</h2><div role="group" aria-label="家具分类"><button v-for="c in categories" :key="c" :class="['filter-chip',{active:category===c}]" :aria-pressed="category===c" @click="category=c"><span>{{c}}</span><span aria-hidden="true">{{catalogueIndex.get(c)?.length??0}}</span></button></div></aside><div class="catalog-content"><SectionHeading title="家具资源库"><label class="catalog-search"><UiIcon name="search"/><input v-model="search" aria-label="搜索家具" placeholder="搜索家具"></label></SectionHeading><div class="catalog-heading"><h2>{{category==='全部'?'全部家具':category}}</h2><span aria-live="polite">{{filtered.length}} 件</span></div><ResourceState :loading="loading" :error="error" :empty="!filtered.length" empty-text="没有符合条件的家具" @retry="load"><div ref="grid" class="resource-grid row-reveal"><ResourceCard v-for="item in filtered" :key="item.id" v-memo="[item,visibleArt.has(item.id)]" :item="item" :art-ready="visibleArt.has(item.id)" :data-resource-id="item.id"/></div></ResourceState></div></div></section></template>
<style scoped>.catalog-search{display:flex;align-items:center;gap:8px;background:var(--panel);padding:0 12px;border:1px solid var(--line-strong);border-radius:10px;color:var(--muted);width:min(320px,100%)}.catalog-search input{flex:1;border:0!important;background:transparent;padding-inline:0}.catalog-layout{display:grid;grid-template-columns:184px minmax(0,1fr);gap:24px;align-items:start}.catalog-sidebar{padding:12px;position:sticky;top:calc(var(--header-height) + 16px)}.catalog-sidebar h2{font-size:16px;padding:8px;margin:0 0 8px}.catalog-sidebar>div{display:grid;gap:4px}.catalog-sidebar button{display:flex;align-items:center;justify-content:space-between;text-align:left}.catalog-sidebar button span:last-child{font-size:13px;font-variant-numeric:tabular-nums}.catalog-content{min-width:0}.catalog-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;min-height:44px}.catalog-heading h2{font-size:20px}.catalog-heading>span{color:var(--muted);font-size:14px}@media(max-width:900px){.catalog-layout{grid-template-columns:minmax(0,1fr);gap:12px}.catalog-sidebar{position:static;padding:8px}.catalog-sidebar h2{display:none}.catalog-sidebar>div{display:flex;overflow-x:auto;gap:4px}.catalog-sidebar button{flex:none;gap:8px}.catalog-heading{margin-bottom:8px}}@media(max-width:500px){.catalog-content .resource-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.catalog-search{width:100%}}.library-page{max-width:none;padding:0 24px 40px 12px}.library-page :deep(.section-heading){position:sticky;top:0;z-index:4;background:var(--paper);padding:16px 0;margin:0 0 12px;border-bottom:1px solid var(--line)}.catalog-layout{grid-template-columns:184px minmax(0,1fr);gap:18px}.catalog-sidebar{top:88px;padding:8px}.catalog-sidebar h2{padding:6px 8px}.catalog-sidebar .filter-chip{padding-inline:8px}@media(max-width:900px){.library-page{padding:0 12px 24px}.catalog-layout{grid-template-columns:minmax(0,1fr);gap:10px}.catalog-sidebar{position:static}.library-page :deep(.section-heading){gap:8px;padding:12px 0}.catalog-search{width:min(320px,100%)}}

.library-page{height:100%;min-height:0;overflow:hidden;padding:0;max-width:none}.catalog-layout{height:100%;min-height:0;gap:0;align-items:stretch;grid-template-columns:192px minmax(0,1fr)}.catalog-sidebar{position:static;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;border:0;border-right:1px solid var(--line);border-radius:0;box-shadow:none;padding:12px 8px;background:var(--panel)}.catalog-sidebar h2{margin:0 0 5px}.catalog-content{min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:0 24px 32px}.library-page :deep(.section-heading){top:0;padding:16px 0;background:var(--paper);z-index:4;margin:0 0 12px}.catalog-sidebar button{width:100%;border-radius:9px}
@media(max-width:700px){.catalog-layout{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}.catalog-sidebar{border-right:0;border-bottom:1px solid var(--line);padding:6px 10px;overflow-x:auto;overflow-y:hidden}.catalog-sidebar>div{display:flex;gap:4px}.catalog-sidebar button{width:auto;flex:none}.catalog-content{padding:0 12px 24px}.library-page :deep(.section-heading){padding:10px 0}}
@media(min-width:701px){.catalog-sidebar>div{display:grid;overflow:visible}.catalog-sidebar h2{display:block}.catalog-sidebar button{width:100%}}

.library-page.page-arrival{animation:none!important}
.row-reveal :deep(.resource-card){opacity:0;transform:translateY(9px);transition:opacity 220ms ease-out,transform 240ms cubic-bezier(.2,.7,.3,1),box-shadow 150ms ease-out;transition-delay:var(--row-delay,0ms),var(--row-delay,0ms),0ms}
.row-reveal :deep(.resource-card.row-visible){opacity:1;transform:translateY(0)}
.row-reveal :deep(.resource-card:focus-visible){opacity:1;transform:none}
@media(prefers-reduced-motion:reduce){.row-reveal :deep(.resource-card){opacity:1;transform:none;transition:none}}
</style>
