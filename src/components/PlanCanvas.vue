<script setup lang="ts">
import {computed,ref,onMounted,onUnmounted} from 'vue'
import type {Point,Wall} from '../models/project'
import {canonical,distance,key,normalizeWalls,detectRooms,nearestWall,snapPoint,type Snap} from '../editor/geometry'
import {loadTemplates,placePreview,mergeTemplate,type RoomTemplate} from '../editor/templates'
import {useWallHistory} from '../editor/history'
const props=defineProps<{walls:readonly Wall[];save:(walls:Wall[])=>void}>()
const emit=defineEmits<{error:[message:string]}>()
const history=useWallHistory(props.walls,props.save)
const walls=history.current,rooms=computed(()=>detectRooms(walls.value))
const svg=ref<SVGSVGElement>(), tool=ref<'select'|'wall'|'pan'|'template'>('wall'),snapEnabled=ref(true),anchor=ref<Point>(),hover=ref<Snap>(),selected=ref<string>(),thickness=ref(12)
const templates=ref<RoomTemplate[]>([]),templateId=ref(''),templateAngle=ref(0),templateLoading=ref(false),templateError=ref(''),templateCursor=ref<Point>()
let templateController:AbortController|undefined
const activeTemplate=computed(()=>templates.value.find(t=>t.id===templateId.value))
const templatePreview=computed(()=>activeTemplate.value&&templateCursor.value?placePreview(activeTemplate.value,templateCursor.value,templateAngle.value,walls.value,10/screenScale(),snapEnabled.value):[])
async function fetchTemplates(){templateController?.abort();const ctrl=new AbortController();templateController=ctrl;templateLoading.value=true;templateError.value='';try{templates.value=await loadTemplates(ctrl.signal)}catch(e){if(!ctrl.signal.aborted)templateError.value=e instanceof Error?e.message:'户型资源加载失败'}finally{if(templateController===ctrl)templateLoading.value=false}}
function chooseTemplate(e:Event){templateId.value=(e.target as HTMLSelectElement).value;setTool(templateId.value?'template':'wall')}
const camera=ref({x:-100,y:-100,zoom:1})
const viewBox=computed(()=>[camera.value.x,camera.value.y,1000/camera.value.zoom,700/camera.value.zoom].join(' '))
const chosen=computed(()=>walls.value.find(w=>w.id===selected.value))
const vertices=computed(()=>[...new Map(walls.value.flatMap(w=>[w.start,w.end]).map(p=>[key(p),p])).values()])
const totalArea=computed(()=>rooms.value.reduce((s,r)=>s+r.area,0))
const names={endpoint:'端点吸附',edge:'边缘吸附',alignment:'辅助对齐',grid:'网格吸附',free:'自由定位'}
let drag:{id:number;x:number;y:number;cx:number;cy:number;scale:number}|undefined
function world(e:PointerEvent|WheelEvent):Point{
 const m=svg.value?.getScreenCTM()
 if(!m)return {x:0,y:0}
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return {x:p.x,y:p.y}
}
function screenScale(){return Math.abs(svg.value?.getScreenCTM()?.a??1)||1}
function snapped(p:Point){return snapPoint(p,walls.value,10/screenScale(),10,snapEnabled.value,anchor.value)}
function safe(fn:()=>void){try{fn();emit('error','')}catch(e){emit('error',e instanceof Error?e.message:'无法保存编辑')}}
function setTool(t:typeof tool.value){tool.value=t;anchor.value=undefined;hover.value=undefined;selected.value=undefined;templateCursor.value=undefined}
function onDown(e:PointerEvent){
 if(e.button!==0&&e.button!==1)return
 if(tool.value==='pan'||e.button===1){e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:camera.value.x,cy:camera.value.y,scale:screenScale()};svg.value?.setPointerCapture(e.pointerId);return}
 const p=world(e)
 if(tool.value==='template'){if(activeTemplate.value){const points=placePreview(activeTemplate.value,p,templateAngle.value,walls.value,10/screenScale(),snapEnabled.value);safe(()=>history.apply(mergeTemplate(walls.value,points,thickness.value)));templateCursor.value=undefined}return}
 if(tool.value==='select'){selected.value=nearestWall(p,walls.value,Math.max(10/screenScale(),thickness.value/2))?.id;return}
 const q=snapped(p).point
 if(!anchor.value){anchor.value=q;hover.value={point:q,kind:'free'};return}
 if(distance(anchor.value,q)<1)return
 const from=anchor.value
 safe(()=>{history.apply(normalizeWalls([...walls.value,{id:crypto.randomUUID(),start:from,end:q,thickness:thickness.value}]));anchor.value=q;hover.value={point:q,kind:'endpoint'}})
}
function onMove(e:PointerEvent){
 if(drag){camera.value={...camera.value,x:drag.cx-(e.clientX-drag.x)/drag.scale,y:drag.cy-(e.clientY-drag.y)/drag.scale};return}
 if(tool.value==='wall')hover.value=snapped(world(e));else if(tool.value==='template')templateCursor.value=world(e)
}
function endDrag(e:PointerEvent){if(drag?.id===e.pointerId){drag=undefined;if(svg.value?.hasPointerCapture(e.pointerId))svg.value.releasePointerCapture(e.pointerId)}}
function zoomBy(factor:number,center?:Point){const old=camera.value,z=Math.max(.25,Math.min(5,old.zoom*factor)),p=center??{x:old.x+500/old.zoom,y:old.y+350/old.zoom};camera.value={zoom:z,x:p.x-(p.x-old.x)*old.zoom/z,y:p.y-(p.y-old.y)*old.zoom/z}}
function onWheel(e:WheelEvent){zoomBy(Math.exp(-e.deltaY*.0015),world(e))}
function fit(){if(!vertices.value.length){camera.value={x:-100,y:-100,zoom:1};return}const xs=vertices.value.map(p=>p.x),ys=vertices.value.map(p=>p.y),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys),z=Math.max(.25,Math.min(5,900/Math.max(b-a,1),600/Math.max(d-c,1)));camera.value={zoom:z,x:(a+b)/2-500/z,y:(c+d)/2-350/z}}
function stop(){anchor.value=undefined;hover.value=undefined;templateCursor.value=undefined;if(tool.value==='template')tool.value='wall'}
function undo(){stop();selected.value=undefined;safe(history.undo)}
function redo(){stop();selected.value=undefined;safe(history.redo)}
function remove(){if(!selected.value)return;safe(()=>{history.apply(walls.value.filter(w=>w.id!==selected.value));selected.value=undefined})}
function moveVertex(end:'start'|'end',axis:'x'|'y',e:Event){
 const v=Number((e.target as HTMLInputElement).value),w=chosen.value
 if(!w||!Number.isFinite(v)||Math.abs(v)>100000)return
 const old=w[end],p=canonical({...old,[axis]:v})
 // 所有共享该端点的墙一起移动，保持连接关系。
 safe(()=>{history.apply(normalizeWalls(walls.value.map(s=>({...s,start:key(s.start)===key(old)?p:s.start,end:key(s.end)===key(old)?p:s.end}))));if(!walls.value.some(s=>s.id===selected.value))selected.value=undefined})
}
function onKey(e:KeyboardEvent){
 if((e.target as HTMLElement|null)?.closest('input,textarea,select,[contenteditable]'))return
 if(e.key==='Escape'){stop();selected.value=undefined}
 else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}
 else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}
 else if(e.key==='Delete'&&selected.value){e.preventDefault();remove()}
}
onMounted(()=>{window.addEventListener('keydown',onKey);void fetchTemplates()});onUnmounted(()=>{window.removeEventListener('keydown',onKey);templateController?.abort()})
const polygon=(p:Point[])=>p.map(q=>q.x+','+q.y).join(' ')
const midpoint=(w:Wall)=>({x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2})
</script>
<template>
 <div class="plan-workbench">
  <div class="plan-toolbar" role="toolbar" aria-label="绘图工具">
   <button :aria-pressed="tool==='select'" @click="setTool('select')">选择</button><button :aria-pressed="tool==='wall'" @click="setTool('wall')">绘制墙体</button><button :aria-pressed="tool==='pan'" @click="setTool('pan')">平移</button>
   <span class="tool-separator"></span><button :disabled="!history.canUndo.value" @click="undo">撤销</button><button :disabled="!history.canRedo.value" @click="redo">重做</button><button :disabled="!anchor" @click="stop">结束绘制</button>
   <label class="snap-toggle"><input v-model="snapEnabled" type="checkbox">智能吸附</label>
   <label class="thickness-control">墙厚 <input v-model.number="thickness" type="number" min="5" max="60" step="1" @change="thickness=Math.max(5,Math.min(60,Number(thickness)||12))"> cm</label>
  </div>
  <div class="plan-toolbar template-toolbar"><label>户型模块 <select aria-label="户型模块" :value="templateId" :disabled="templateLoading" @change="chooseTemplate"><option value="">{{templateLoading?'加载中…':'选择模块'}}</option><option v-for="t in templates" :key="t.id" :value="t.id">{{t.name}}</option></select></label><label v-if="templateId">旋转角度 <input v-model.number="templateAngle" type="number" min="-360" max="360" @change="templateAngle=Number.isFinite(Number(templateAngle))?Number(templateAngle)%360:0">°</label><button v-if="templateId" :aria-pressed="tool==='template'" @click="setTool('template')">放置模块</button><span v-if="templateError" role="alert">{{templateError}} <button @click="fetchTemplates">重试</button></span></div>
  <div class="plan-viewport">
   <svg ref="svg" data-testid="plan-canvas" :viewBox="viewBox" :class="['drawing-canvas','tool-'+tool]" aria-label="二维户型绘图画布" @pointerdown="onDown" @pointermove="onMove" @pointerup="endDrag" @pointercancel="endDrag" @pointerleave="hover=undefined;templateCursor=undefined" @contextmenu.prevent="stop" @wheel.prevent="onWheel">
    <defs><pattern id="minor-grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#dedfd6" stroke-width=".5"/></pattern><pattern id="major-grid" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="url(#minor-grid)"/><path d="M100 0H0V100" fill="none" stroke="#c6cbbf" stroke-width="1"/></pattern></defs>
    <rect :x="camera.x" :y="camera.y" :width="1000/camera.zoom" :height="700/camera.zoom" fill="url(#major-grid)"/>
    <g v-for="(r,i) in rooms" :key="r.id" pointer-events="none"><polygon data-testid="room-face" :points="polygon(r.points)" fill="#e5e8d9" fill-opacity=".88"/><text :x="r.label.x" :y="r.label.y-5" text-anchor="middle" class="room-label" :font-size="15/camera.zoom">房间 {{i+1}}</text><text :x="r.label.x" :y="r.label.y+15/camera.zoom" text-anchor="middle" class="room-label" :font-size="12/camera.zoom">{{r.area.toFixed(2)}} m²</text></g>
    <g v-for="w in walls" :key="w.id" pointer-events="none"><line data-testid="wall-segment" :x1="w.start.x" :y1="w.start.y" :x2="w.end.x" :y2="w.end.y" :stroke="chosen?.id===w.id?'#b5834f':'#48554b'" :stroke-width="w.thickness" stroke-linecap="square"/><text v-if="chosen?.id===w.id" :x="midpoint(w).x" :y="midpoint(w).y-12/camera.zoom" text-anchor="middle" :font-size="12/camera.zoom" class="room-label">{{(distance(w.start,w.end)/100).toFixed(2)}} m</text></g>
    <circle v-for="p in vertices" :key="key(p)" :cx="p.x" :cy="p.y" :r="3/camera.zoom" fill="#f7f5ef" stroke="#657d62" :stroke-width="1/camera.zoom" pointer-events="none"/>
    <g v-if="hover&&tool==='wall'" pointer-events="none">
     <line v-if="hover.guideX!==undefined" :x1="hover.guideX" :x2="hover.guideX" :y1="camera.y" :y2="camera.y+700/camera.zoom" class="snap-guide" vector-effect="non-scaling-stroke"/>
     <line v-if="hover.guideY!==undefined" :y1="hover.guideY" :y2="hover.guideY" :x1="camera.x" :x2="camera.x+1000/camera.zoom" class="snap-guide" vector-effect="non-scaling-stroke"/>
     <line v-if="anchor" :x1="anchor.x" :y1="anchor.y" :x2="hover.point.x" :y2="hover.point.y" stroke="#8ea183" :stroke-width="thickness" stroke-dasharray="7 4"/>
     <circle :cx="hover.point.x" :cy="hover.point.y" :r="5/camera.zoom" fill="#fffdf8" stroke="#657d62" :stroke-width="2/camera.zoom"/>
     <text v-if="anchor" :x="(anchor.x+hover.point.x)/2" :y="(anchor.y+hover.point.y)/2-10/camera.zoom" class="room-label" :font-size="12/camera.zoom" text-anchor="middle">{{(distance(anchor,hover.point)/100).toFixed(2)}} m</text>
    </g>
    <polygon v-if="tool==='template'&&templatePreview.length" :points="polygon(templatePreview)" fill="#a8b99a" fill-opacity=".32" stroke="#657d62" stroke-width="3" stroke-dasharray="8 5" pointer-events="none"/>
    <circle v-if="anchor" :cx="anchor.x" :cy="anchor.y" :r="4/camera.zoom" fill="#657d62" pointer-events="none"/>
   </svg>
   <div v-if="!walls.length&&!anchor" class="canvas-hint">点击画布确定起点，再点击确定终点</div>
   <div class="zoom-panel"><button aria-label="缩小" @click="zoomBy(.8)">−</button><span>{{Math.round(camera.zoom*100)}}%</span><button aria-label="放大" @click="zoomBy(1.25)">+</button><button @click="fit">适应视图</button></div>
  </div>
  <div class="plan-status"><span>{{tool==='wall'?(anchor?'继续绘制 / Esc 结束':'点击设置墙体起点'):tool==='pan'?'拖动画布':tool==='template'?'点击画布放置模块 / Esc 结束':'点击墙体查看属性'}}</span><span v-if="hover">{{names[hover.kind]}}</span><span data-testid="room-summary">房间 {{rooms.length}} · {{totalArea.toFixed(2)}} m²</span><span>墙段 {{walls.length}}</span></div>
  <div v-if="chosen" class="wall-properties"><strong>墙体属性</strong><span>长度 {{(distance(chosen.start,chosen.end)/100).toFixed(2)}} m</span><span>厚度 {{chosen.thickness}} cm</span><label v-for="axis in (['x','y'] as const)" :key="'start'+axis">起点 {{axis}} <input type="number" :value="chosen.start[axis]" @change="moveVertex('start',axis,$event)"></label><label v-for="axis in (['x','y'] as const)" :key="'end'+axis">终点 {{axis}} <input type="number" :value="chosen.end[axis]" @change="moveVertex('end',axis,$event)"></label><button class="button secondary" @click="remove">删除墙体</button></div>
 </div>
</template>
<style scoped>
.plan-workbench{display:flex;flex-direction:column;gap:8px;flex:1;min-width:0}.plan-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:8px;background:var(--panel);border:1px solid var(--line);border-radius:10px}.plan-toolbar button,.zoom-panel button{border:0;border-radius:6px;background:transparent;color:var(--ink);padding:8px 10px;white-space:nowrap}.plan-toolbar button[aria-pressed=true]{background:var(--sage);color:white}.tool-separator{width:1px;height:24px;background:var(--line)}.snap-toggle,.thickness-control{display:flex;align-items:center;gap:4px;font-size:12px}.snap-toggle input{accent-color:var(--sage)}.thickness-control input{width:54px;padding:4px}.plan-viewport{position:relative;flex:1;min-height:400px;background:#f5f4ee;border:1px solid var(--line);border-radius:10px;overflow:hidden}.drawing-canvas{display:block;width:100%;height:100%;min-height:400px;touch-action:none;user-select:none}.tool-wall,.tool-template{cursor:crosshair}.template-toolbar label{display:flex;align-items:center;gap:6px;font-size:12px}.template-toolbar select{padding:6px}.template-toolbar input{width:70px;padding:5px}.tool-pan{cursor:grab}.tool-pan:active{cursor:grabbing}.tool-select{cursor:default}.room-label{fill:#53664d;paint-order:stroke;stroke:#f5f4ee;stroke-width:1.5px;stroke-linejoin:round}.snap-guide{stroke:#9aaf8c;stroke-dasharray:5 3;stroke-width:1}.canvas-hint{position:absolute;top:12px;left:12px;pointer-events:none;color:var(--muted);font-size:12px;background:#fffdf8dd;padding:8px;border-radius:6px}.zoom-panel{position:absolute;bottom:12px;right:12px;display:flex;align-items:center;gap:3px;background:var(--panel);border:1px solid var(--line);border-radius:8px;font-size:12px}.plan-status{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;color:var(--muted);font-size:12px}.wall-properties{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px;border:1px solid var(--line);background:var(--panel);border-radius:8px;font-size:12px}.wall-properties label{display:flex;align-items:center;gap:4px}.wall-properties input{width:76px;padding:6px}.wall-properties .button{min-height:32px;padding:6px 10px}
@media(max-width:768px){.plan-viewport,.drawing-canvas{min-height:350px}.plan-toolbar button{padding:7px 8px}.plan-status{gap:6px}.tool-separator{display:none}}
</style>
