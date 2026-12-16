<script setup lang="ts">
import {computed,ref,watch,nextTick,onMounted,onUnmounted} from 'vue'
import type {Furniture} from '../models/project'
import type {FurnitureSet} from '../editor/furnitureSets'
import FurnitureArt from './FurnitureArt.vue'
import UiIcon from './UiIcon.vue'
const props=defineProps<{items:readonly Furniture[];selected:string;loading:boolean;error:string;sets:readonly FurnitureSet[];setId:string;setLoading:boolean;setError:string}>()
const emit=defineEmits<{select:[id:string];dragstart:[id:string,event:DragEvent];dragend:[];retry:[];selectSet:[id:string];retrySets:[]}>()
const category=ref('全部'),query=ref(''),strip=ref<HTMLElement>(),recent=ref<string[]>([]),scrollFraction=ref(0),visibleFraction=ref(1),hovered=ref('')
const categories=computed(()=>['全部',...(recent.value.length?['最近']:[]),...new Set(props.items.map(i=>i.category)),'家具套装'])
const filtered=computed(()=>props.items.filter(i=>(category.value==='全部'||(category.value==='最近'?recent.value.includes(i.id):i.category===category.value))&&i.name.includes(query.value.trim())))
const filteredSets=computed(()=>props.sets.filter(s=>s.name.includes(query.value.trim())))
const rows=computed(()=>Math.max(1,Math.min(2,Math.ceil(filtered.value.length/2))))
const inspected=computed(()=>props.items.find(i=>i.id===(hovered.value||props.selected)))
const icons:Record<string,string>={'全部':'grid','最近':'clock','客厅':'sofa','卧室':'bed','餐厅':'dining','装饰':'plant','收纳':'cabinet','书房':'desk','卫浴':'bath','玄关':'home','厨房':'stove','电器':'fridge','自定义':'settings','其他':'folder','家具套装':'grid','小摆件':'plant','宠物':'home'}
// Keep every button keyboard/drag accessible. Only the illustrated SVGs in
// the viewport and two neighbouring columns on either side need to exist.
const firstArt=ref(0),lastArt=ref(14)
function showArt(i:number,id:string){
 return (i>=firstArt.value&&i<lastArt.value)||id===hovered.value||id===props.selected
}
let frame=0,target=0,start=0,origin=0,pitch=0,observer:ResizeObserver|undefined
function measureStrip(){
 const el=strip.value
 const a=el?.firstElementChild as HTMLElement|undefined
 const b=el?.children[rows.value] as HTMLElement|undefined
 pitch=a&&b?b.offsetLeft-a.offsetLeft:0
 updateScroll()
}
function updateScroll(){
 const el=strip.value
 if(!el){scrollFraction.value=0;visibleFraction.value=1;return}
 const max=Math.max(0,el.scrollWidth-el.clientWidth),left=el.scrollLeft
 scrollFraction.value=max?Math.max(0,Math.min(1,left/max)):0
 visibleFraction.value=el.scrollWidth?Math.min(1,el.clientWidth/el.scrollWidth):1
 firstArt.value=pitch?Math.max(0,Math.floor(left/pitch)-2)*rows.value:0
 lastArt.value=pitch?(Math.ceil((left+el.clientWidth)/pitch)+2)*rows.value:14
}
function cancelMotion(){if(frame)cancelAnimationFrame(frame);frame=0}
function tick(now:number){
 const el=strip.value
 if(!el){frame=0;return}
 const t=Math.min(1,Math.max(0,now-start)/210)
 el.scrollLeft=target+(origin-target)*(1-t)**3
 frame=t<1?requestAnimationFrame(tick):0
}
function scrollBy(delta:number){
 const el=strip.value;if(!el)return
 const max=Math.max(0,el.scrollWidth-el.clientWidth)
 target=Math.max(0,Math.min(max,(frame?target:el.scrollLeft)+delta))
 origin=el.scrollLeft;start=performance.now()
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||Math.abs(origin-target)<1){
  cancelMotion();el.scrollLeft=target;updateScroll();return
 }
 if(!frame)frame=requestAnimationFrame(tick)
}
function wheelBrowse(e:WheelEvent){const el=strip.value;if(!el||el.scrollWidth<=el.clientWidth||e.ctrlKey)return;const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;const pixels=delta*(e.deltaMode===1?16:e.deltaMode===2?el.clientWidth:1);if(!pixels)return;e.preventDefault();scrollBy(pixels)}
function browse(direction:number){
 const el=strip.value;if(!el)return
 const step=Math.max(100,el.clientWidth-12)
 const delta=direction<0&&(frame?target:el.scrollLeft)<step+1?-el.scrollWidth:direction*step
 scrollBy(delta)
}
function keyBrowse(e:KeyboardEvent){
 const el=strip.value;if(!el||e.target!==el)return
 if(e.key==='Home'||e.key==='End'){
  e.preventDefault();cancelMotion();el.scrollLeft=e.key==='Home'?0:el.scrollWidth
 }else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();browse(e.key==='ArrowRight'?1:-1)}
}
function dragStart(id:string,e:DragEvent){cancelMotion();emit('dragstart',id,e)}
watch(()=>props.selected,id=>{const item=props.items.find(i=>i.id===id);if(!item)return;recent.value=[id,...recent.value.filter(x=>x!==id)].slice(0,12);if(category.value!=='全部'&&category.value!=='最近'&&category.value!==item.category)category.value=item.category})
watch([category,query],async()=>{cancelMotion();hovered.value='';await nextTick();if(strip.value)strip.value.scrollLeft=0;updateScroll()})
watch(strip,(el,old)=>{if(old)observer?.unobserve(old);if(el)observer?.observe(el);measureStrip()},{flush:'post'})
watch(filtered,measureStrip,{flush:'post'})
onMounted(()=>{if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(measureStrip);if(strip.value)observer.observe(strip.value)}measureStrip()})
onUnmounted(()=>{cancelMotion();observer?.disconnect()})
</script>
<template><section class="furniture-shelf" aria-label="家具资源" data-testid="furniture-shelf">
 <div class="shelf-top"><label class="shelf-search"><UiIcon name="search" :size="17"/><input v-model="query" aria-label="筛选工作台家具" placeholder="搜索家具" type="search"></label><div class="category-row"><div id="shelf-category-list" class="shelf-categories" data-testid="shelf-categories" role="group" aria-label="家具分类"><button v-for="c in categories" :key="c" :aria-pressed="category===c" :title="c" @click="category=c"><UiIcon :name="icons[c]||'folder'" :size="19"/><span>{{c}}</span></button></div></div></div>
 <div v-if="category==='家具套装'" class="shelf-row set-catalog"><div class="shelf-heading"><strong>家具套装</strong><span>{{filteredSets.length}} 套</span></div><p v-if="setLoading" role="status">加载套装中…</p><p v-else-if="setError" role="alert">{{setError}} <button @click="emit('retrySets')">重试</button></p><div v-else class="set-strip"><button v-for="s in filteredSets" :key="s.id" class="set-tile" :data-testid="'shelf-set-'+s.id" :aria-pressed="s.id===setId" @click="emit('selectSet',s.id)"><span class="set-art"><template v-for="(entry,i) in s.items.slice(0,3)" :key="i"><FurnitureArt v-if="items.some(r=>r.id===entry.resourceId)" :item="items.find(r=>r.id===entry.resourceId)!"/></template></span><strong>{{s.name}}</strong><small>{{s.items.length}} 件 · 点击后放置</small></button></div></div><p v-else-if="loading" role="status">加载家具中…</p><p v-else-if="error" role="alert">{{error}} <button @click="emit('retry')">重试</button></p><p v-else-if="!filtered.length" class="shelf-empty">没有符合条件的家具</p>
 <div v-else class="shelf-row"><div class="shelf-heading"><strong>{{category==='全部'?'家具目录':category}}</strong><span>{{filtered.length}} 件</span></div>
 <div ref="strip" data-testid="furniture-strip" class="shelf-strip" tabindex="0" role="region" aria-label="家具图卡，滚轮或方向键横向浏览" :style="{'--rows':rows,'--mobile-rows':Math.min(rows,2)}" @wheel="wheelBrowse" @scroll="updateScroll" @pointerdown="cancelMotion" @keydown="keyBrowse">
 <button v-for="(item,i) in filtered" :key="item.id" v-memo="[item,selected===item.id,showArt(i,item.id)]" :data-testid="'shelf-'+item.id" :aria-pressed="selected===item.id" :aria-label="item.name" :title="item.name+' · '+item.width+' × '+item.depth+' cm'" class="furniture-tile" draggable="true" @dragstart="dragStart(item.id,$event)" @dragend="emit('dragend')" @click="emit('select',item.id)" @mouseenter="hovered=item.id" @mouseleave="hovered=''" @focus="hovered=item.id" @blur="hovered=''"><span class="tile-art"><FurnitureArt v-if="showArt(i,item.id)" :item="item"/></span><span class="tile-name">{{item.name}}</span><span v-if="selected===item.id" class="tile-check"><UiIcon name="check" :size="12"/></span></button>
 </div><div class="shelf-controls"><button class="shelf-arrow" aria-label="上一组家具" :disabled="scrollFraction<=0" @click="browse(-1)">‹</button><div class="shelf-track" aria-hidden="true"><span :style="{width:Math.max(12,visibleFraction*100)+'%',left:scrollFraction*(100-Math.max(12,visibleFraction*100))+'%'}"></span></div><button class="shelf-arrow" aria-label="下一组家具" :disabled="scrollFraction>=.999||visibleFraction>=1" @click="browse(1)">›</button></div>
 <div class="item-info" aria-live="off"><template v-if="inspected"><strong>{{inspected.name}}</strong><span>{{inspected.width}} × {{inspected.depth}} cm</span></template><span v-else>拖动家具至画布</span></div></div>
 </section></template>
<style scoped>
.furniture-shelf{display:flex;flex-direction:column;gap:10px;min-width:0;max-width:100%;overflow:hidden}.shelf-top{display:grid;gap:10px;min-width:0}.shelf-search{display:flex;align-items:center;gap:7px;border:1px solid #e4e4e9;border-radius:9px;background:#f5f5f7;padding:0 9px;color:var(--muted)}.shelf-search:focus-within{border-color:var(--accent)}.shelf-search input{border:0!important;outline:none;background:transparent!important;flex:1;width:100%;min-width:0;min-height:35px!important;padding:6px 0!important;font-size:13px}
.category-row{display:flex;align-items:flex-start;gap:4px;min-width:0}.shelf-categories{flex:1;display:flex;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;gap:4px;min-width:0;padding:2px}.shelf-categories::-webkit-scrollbar{display:none}.shelf-categories button{flex:0 0 48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:49px;border:1px solid transparent;border-radius:9px;background:#f3f3f5;color:#626267;font-size:11px;padding:4px 2px;white-space:nowrap;transition:background var(--motion-fast),border-color var(--motion-fast),transform var(--motion-fast)}.shelf-categories button:hover{background:#e9e9ee}.shelf-categories button[aria-pressed=true]{background:var(--accent-soft);color:var(--accent);border-color:#c9defa;font-weight:600}
.shelf-row{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;min-width:0}.shelf-heading{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--muted);padding:0 2px}.shelf-heading strong{font-size:13px;color:var(--ink);font-weight:600}.shelf-strip{--tile-height:94px;display:grid;grid-auto-flow:column;grid-template-rows:repeat(var(--rows),var(--tile-height));grid-auto-columns:calc((100% - 6px)/2);gap:6px;min-width:0;width:100%;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain;padding:2px;touch-action:pan-x}.shelf-strip::-webkit-scrollbar{display:none}.shelf-strip:focus-visible{outline:2px solid var(--focus);outline-offset:-2px;border-radius:10px}
.furniture-tile{position:relative;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:4px;min-width:0;min-height:0;padding:5px;border:1px solid #e4e4e9;border-radius:9px;background:#f7f7f9;cursor:grab;color:var(--ink);overflow:hidden;transition:background var(--motion-fast),border-color var(--motion-fast),box-shadow var(--motion-fast),transform var(--motion-fast)}.furniture-tile:hover{background:#fff;border-color:#a6c7f6;box-shadow:0 2px 7px #0000000a}.furniture-tile[aria-pressed=true]{border-color:var(--accent);background:#edf5ff;box-shadow:inset 0 0 0 1px var(--accent)}.furniture-tile:active{cursor:grabbing;transform:scale(.97)}.tile-art{display:flex;align-items:center;justify-content:center;flex:1;min-height:0;pointer-events:none}.furniture-tile :deep(svg){width:100%;height:100%;max-height:64px;background:transparent;pointer-events:none}.tile-name{font-size:11px;line-height:1.3;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;text-align:center;pointer-events:none}.tile-check{position:absolute;top:4px;right:4px;width:16px;height:16px;border-radius:50%;background:var(--accent);color:#fff;display:grid;place-items:center;pointer-events:none}.tile-check :deep(svg){width:12px;height:12px}
.shelf-controls{display:flex;align-items:center;gap:9px}.shelf-arrow{display:grid;place-items:center;width:26px;height:27px;flex:none;background:#f5f5f7;color:#515154;border:1px solid var(--line);border-radius:7px;font-size:21px;line-height:1;transition:background var(--motion-fast),transform var(--motion-fast)}.shelf-arrow:hover:not(:disabled){background:var(--accent-soft);color:var(--accent)}.shelf-arrow:active:not(:disabled){transform:scale(.93)}.shelf-track{position:relative;flex:1;height:4px;border-radius:999px;background:#e7e7ec;overflow:hidden}.shelf-track>span{position:absolute;top:0;height:100%;border-radius:999px;background:#9e9ea6}.item-info{min-height:35px;display:flex;justify-content:space-between;align-items:center;gap:5px;padding:5px 7px;border-radius:7px;background:#f5f5f7;color:var(--muted);font-size:11px;line-height:1.4}.item-info strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;color:var(--ink)}.item-info span{flex:none}.shelf-empty{padding:14px;text-align:center;background:#f5f5f7;border-radius:9px;font-size:13px}
@media(max-height:760px) and (min-width:901px){.shelf-strip{--tile-height:80px}.furniture-tile :deep(svg){max-height:51px}}@media(max-width:900px){.shelf-search input{min-height:44px!important}.shelf-strip{grid-auto-columns:calc((100% - 12px)/3);--tile-height:88px;grid-template-rows:repeat(var(--mobile-rows),var(--tile-height))}.shelf-arrow{width:38px;height:38px}.shelf-categories button{min-height:49px}}@media(prefers-reduced-motion:reduce){.furniture-tile:active,.shelf-arrow:active:not(:disabled){transform:none}}

@media(min-width:901px){.furniture-shelf{display:grid;grid-template-columns:clamp(126px,17%,180px) minmax(0,1fr);gap:9px;align-items:start}.shelf-top{gap:5px}.shelf-categories button{flex-basis:42px;min-height:40px}.shelf-categories button svg{width:16px;height:16px}.shelf-row{gap:3px}.shelf-strip{--tile-height:66px;grid-auto-columns:84px;gap:5px;padding:1px}.furniture-tile{padding:3px;gap:1px}.furniture-tile :deep(svg){max-height:45px}.tile-name{font-size:10px}.shelf-controls{gap:6px}.shelf-arrow{width:24px;height:21px;font-size:17px}.item-info{min-height:22px;padding:2px 5px;font-size:10px}.shelf-heading{font-size:11px}.shelf-heading strong{font-size:12px}.shelf-search input{min-height:30px!important}}

/* Categories have their own vertical scroll; the catalog never scrolls vertically. */
.furniture-shelf .category-row{min-height:0;display:block;overflow:hidden}.furniture-shelf .shelf-categories{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-content:start;gap:4px;max-height:125px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:2px}.furniture-shelf .shelf-categories button{min-width:0;min-height:38px;white-space:normal;font-size:11px}.shelf-top{min-height:0}.shelf-row{min-height:0;overflow:hidden}.shelf-strip{overflow-y:hidden;overscroll-behavior:contain}.shelf-track{opacity:0;transition:opacity .22s}.shelf-row:has(.shelf-strip[data-scroll-active]) .shelf-track{opacity:1}
@media(min-width:901px){.furniture-shelf{grid-template-columns:clamp(154px,19%,205px) minmax(0,1fr);height:100%;min-height:0}.shelf-top{grid-template-rows:auto minmax(0,1fr);height:100%}.furniture-shelf .category-row{height:100%;min-height:0}.furniture-shelf .shelf-categories{grid-template-columns:repeat(2,minmax(0,1fr));max-height:none;height:100%;min-height:0}.shelf-row{grid-template-rows:auto minmax(0,1fr) auto auto;height:100%}.shelf-strip{grid-template-rows:repeat(var(--rows),minmax(0,1fr));height:100%;min-height:0;grid-auto-columns:86px}.furniture-tile{min-height:0}.tile-art{min-height:0}}
@media(max-width:900px){.furniture-shelf .shelf-categories{grid-template-columns:repeat(4,minmax(0,1fr));max-height:110px}.shelf-row{overflow:hidden}}
.set-catalog{grid-template-rows:auto minmax(0,1fr)!important}.set-strip{display:flex;gap:8px;overflow-x:auto;min-height:0;align-items:stretch}.set-tile{flex:0 0 140px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:#f5f5f7;border:1px solid transparent;border-radius:16px;padding:8px;min-width:0}.set-tile[aria-pressed=true],.set-tile:hover{background:white;box-shadow:inset 0 0 0 1px #e4e4e9,0 2px 8px #00000012}.set-art{display:flex;gap:3px;width:100%;height:48px}.set-art :deep(svg){min-width:0;flex:1;height:100%;background:transparent}.set-tile strong{font-size:12px}.set-tile small{font-size:10px;color:var(--muted)}
</style>
