<script setup lang="ts">
import {newId} from '../services/ids'
import {computed,ref,watch,onMounted,onUnmounted,nextTick,defineAsyncComponent} from 'vue'
import type {Point,Wall,Opening,OpeningKind,FurniturePlacement,Furniture,CanvasBackground} from '../models/project'
import {canonical,distance,key,normalizeWalls,detectRooms,pointInRoom,roomPath,nearestWall,projectPoint,snapPoint,type Snap} from '../editor/geometry'
import {loadTemplates,placePreview,mergeTemplate,type RoomTemplate} from '../editor/templates'
import {displayRoomName,layoutRoomLabels,type RoomNames} from '../editor/roomNames'
import {usePlanHistory,type PlanState} from '../editor/history'
import {openingAt,openingCatalog,openingCenter,validOpening} from '../editor/openings'
import {loadFurnitureSets,instantiateSet,type FurnitureSet} from '../editor/furnitureSets'
import {snapFurniture,type SnapResult} from '../editor/furnitureSnap'
import ArchitecturalDimensions from './ArchitecturalDimensions.vue'
const RenderDialog=defineAsyncComponent(()=>import('./RenderDialog.vue'))
const renderOpen=ref(false)
import {emptySelection,selectRegion,selectionRect,selectionBounds,moveRegion,commitRegion,snapRegionDelta,resizeHandles,handlePoint,resizeFurniture,rotateFurniture,type Selection,type Handle} from '../editor/selection'
import {corners,prepareCollisionCheck} from '../editor/spatialAnalysis'
import {loadFurniture} from '../services/resources'
import {containsFurniture,furnitureTransform,newPlacement,validFurniture,orderFurniture} from '../editor/furniture'
import FurnitureSymbol from './FurnitureSymbol.vue'
import UiIcon from './UiIcon.vue'
import FurnitureShelf from './FurnitureShelf.vue'
import LiquidTabs from './LiquidTabs.vue'
import CanvasContextMenu,{type MenuAction} from './CanvasContextMenu.vue'
import OpeningSymbol from './OpeningSymbol.vue'
const props=defineProps<{walls:readonly Wall[];initialOpenings:readonly Opening[];initialRoomNames?:RoomNames;requestedFurniture?:string;autoFit?:boolean;initialFurniture:readonly FurniturePlacement[];save:(state:PlanState)=>void;background?:CanvasBackground;saveBackground:(background:CanvasBackground)=>void}>()
const emit=defineEmits<{error:[message:string]}>()
const history=usePlanHistory({walls:[...props.walls],openings:[...props.initialOpenings],furniture:[...props.initialFurniture],roomNames:props.initialRoomNames},props.save)
const walls=history.current,rooms=computed(()=>detectRooms(walls.value))
const roomNames=history.roomNames,roomNameId=ref(''),roomNameDraft=ref('')
function changeRoomNameTarget(){roomNameDraft.value=roomNames.value[roomNameId.value]??''}
function saveRoomName(){safe(()=>{if(!rooms.value.some(r=>r.id===roomNameId.value))throw new Error('请选择房间');const name=roomNameDraft.value.trim();if(name.length>60)throw new Error('房间名称最多60字符');const next={...roomNames.value};if(name)next[roomNameId.value]=name;else delete next[roomNameId.value];history.applyRoomNames(next)})}
watch(roomNames,changeRoomNameTarget)
watch(rooms,r=>{if(!r.some(x=>x.id===roomNameId.value)){roomNameId.value='';roomNameDraft.value=''}})
const svg=ref<SVGSVGElement>(), tool=ref<'select'|'wall'|'pan'|'template'|'opening'|'furniture'|'set'>('wall'),snapEnabled=ref(true),anchor=ref<Point>(),hover=ref<Snap>(),selected=ref<string>(),thickness=ref(12)
const templates=ref<RoomTemplate[]>([]),templateId=ref(''),templateAngle=ref(0),templateLoading=ref(false),templateError=ref(''),templateCursor=ref<Point>()
let templateController:AbortController|undefined
const activeTemplate=computed(()=>templates.value.find(t=>t.id===templateId.value))
const templatePreview=computed(()=>activeTemplate.value&&templateCursor.value?placePreview(activeTemplate.value,templateCursor.value,templateAngle.value,walls.value,10/screenScale(),snapEnabled.value):[])
async function fetchTemplates(){templateController?.abort();const ctrl=new AbortController();templateController=ctrl;templateLoading.value=true;templateError.value='';try{templates.value=await loadTemplates(ctrl.signal)}catch(e){if(!ctrl.signal.aborted)templateError.value=e instanceof Error?e.message:'户型资源加载失败'}finally{if(templateController===ctrl)templateLoading.value=false}}
function chooseTemplate(e:Event){templateId.value=(e.target as HTMLSelectElement).value;setTool(templateId.value?'template':'wall')}
const openingKind=ref<OpeningKind>('swing'),openingWidth=ref(90),selectedOpening=ref<string>()
const openings=history.openings,selectedDoor=computed(()=>openings.value.find(o=>o.id===selectedOpening.value))
const openingPreview=ref<{item:Opening;wall:Wall}>()
function chooseOpening(){openingWidth.value=openingCatalog.find(x=>x.kind===openingKind.value)?.width??90}
function candidateOpening(p:Point){const wall=nearestWall(p,walls.value,Math.max(18/screenScale(),20));if(!wall)return undefined;const item=openingAt(p,wall,openingKind.value,openingWidth.value);validOpening(item,walls.value,openings.value);return {item,wall}}
function editOpening(patch:Partial<Opening>){const o=selectedDoor.value;if(!o)return;safe(()=>{const next={...o,...patch};validOpening(next,walls.value,openings.value);history.applyOpenings(openings.value.map(x=>x.id===o.id?next:x))})}
function changeDoorNumber(field:'width'|'offset'|'open',e:Event){const n=Number((e.target as HTMLInputElement).value);editOpening({[field]:n})}
function deleteOpening(){if(!selectedDoor.value)return;safe(()=>{history.applyOpenings(openings.value.filter(o=>o.id!==selectedOpening.value));selectedOpening.value=undefined})}
const wallIndex=computed(()=>new Map(walls.value.map(w=>[w.id,w])))
function pickOpening(p:Point){
 const tolerance=12/screenScale()
 return openings.value.find(o=>{
  const w=wallIndex.value.get(o.wallId)
  return w&&distance(p,openingCenter(w,o))<=Math.max(o.width/2,tolerance)&&
   distance(p,projectPoint(p,w.start,w.end).point)<=Math.max(w.thickness/2,tolerance)
 })
}
const displayedWallIndex=computed(()=>groupPreview.value?new Map(displayedWalls.value.map(w=>[w.id,w])):wallIndex.value)
const wallFor=(id:string)=>displayedWallIndex.value.get(id)!
const furniture=history.furniture,resources=ref<Furniture[]>([]),furnitureId=ref(''),furnitureLoading=ref(false),furnitureError=ref(''),selectedFurniture=ref<string>(),furnitureCursor=ref<Point>()
const sets=ref<FurnitureSet[]>([]),setId=ref(''),setAngle=ref(0),setLoading=ref(false),setError=ref(''),setCursor=ref<Point>()
let setController:AbortController|undefined
const activeSet=computed(()=>sets.value.find(s=>s.id===setId.value))
const setPreview=computed(()=>{if(!activeSet.value||!setCursor.value)return [];try{return instantiateSet(activeSet.value,resources.value,setCursor.value,setAngle.value)}catch{return []}})
async function fetchSets(){setController?.abort();const ctrl=new AbortController();setController=ctrl;setLoading.value=true;setError.value='';try{sets.value=await loadFurnitureSets(ctrl.signal)}catch(e){if(!ctrl.signal.aborted)setError.value=e instanceof Error?e.message:'套装加载失败'}finally{if(setController===ctrl)setLoading.value=false}}
function selectSet(id:string){furnitureId.value='';setId.value=id;setAngle.value=0;setTool(id?'set':'select')}
let furnitureController:AbortController|undefined
const activeResource=computed(()=>resources.value.find(r=>r.id===furnitureId.value))
const chosenFurniture=computed(()=>furniture.value.find(f=>f.id===selectedFurniture.value))
const moving=ref<FurniturePlacement>()
const region=ref<Selection>(emptySelection()),marquee=ref<{start:Point;end:Point}>(),groupDelta=ref<Point>(),naming=ref(false),hoverRoom=ref('')
const regionCount=computed(()=>region.value.walls.length+region.value.furniture.length)
const regionBox=computed(()=>selectionBounds(walls.value,furniture.value,region.value))
const groupPreview=computed(()=>groupDelta.value?moveRegion(walls.value,furniture.value,region.value,groupDelta.value):undefined)
const displayedWalls=computed(()=>groupPreview.value?.walls??walls.value)
const displayedRooms=computed(()=>groupPreview.value?detectRooms(displayedWalls.value):rooms.value)
const roomLabels=computed(()=>layoutRoomLabels(displayedRooms.value,displayedWalls.value,displayedOpenings.value,groupPreview.value?.furniture??furniture.value))
function labelSize(room:typeof roomLabels.value[number],index:number){
 const chars=Math.max(4.1,displayRoomName(room,index,roomNames.value).length)
 return Math.max(10/camera.value.zoom,Math.min(15/camera.value.zoom,room.clearWidth/chars))
}
const displayedOpenings=computed(()=>groupPreview.value?openings.value.map(o=>{const old=wallIndex.value.get(o.wallId)!,w=wallFor(o.wallId);return {...o,offset:o.offset/distance(old.start,old.end)*distance(w.start,w.end)}}):openings.value)
const displayedSelection=computed(()=>selectionBounds(displayedWalls.value,groupPreview.value?.furniture??furniture.value,region.value))
let regionDrag:{id:number;start:Point;kind:'box'|'move'}|undefined
let transformDrag:{id:number;item:FurniturePlacement;start:Point;handle?:Handle}|undefined
function clearRegion(){region.value=emptySelection();marquee.value=undefined;groupDelta.value=undefined;regionDrag=undefined}
function beginName(){setTool('select');hoverRoom.value='';naming.value=true;changeGroup('structure');roomNameId.value='';roomNameDraft.value=''}
function startTransform(e:PointerEvent,h?:Handle){if(tool.value!=='select'||!chosenFurniture.value||e.button!==0)return;e.stopPropagation();e.preventDefault();transformDrag={id:e.pointerId,item:chosenFurniture.value,start:world(e),handle:h};svg.value?.setPointerCapture(e.pointerId)}
const transformItem=computed(()=>moving.value??chosenFurniture.value)
function groupMove(delta:Point){const next=commitRegion({walls:walls.value,openings:openings.value,furniture:furniture.value,roomNames:roomNames.value},region.value,delta);history.applyState(next);clearRegion()}
function groupNudge(axis:'x'|'y',e:Event){const v=Number((e.target as HTMLInputElement).value);if(Number.isFinite(v)&&v)safe(()=>groupMove({x:axis==='x'?v:0,y:axis==='y'?v:0}));(e.target as HTMLInputElement).value='0'}

const showCollisions=ref(true),showDimensions=ref(true),magnet=ref<SnapResult>()
const collisionCheck=computed(()=>prepareCollisionCheck(displayedWalls.value,displayedOpenings.value))
const collisions=computed(()=>showCollisions.value
 ?collisionCheck.value(furniturePreview.value?[...renderedFurniture.value,furniturePreview.value]:renderedFurniture.value):[])
const conflicted=computed(()=>new Set(collisions.value.flatMap(c=>c.otherId?[c.id,c.otherId]:[c.id])))
let furnitureDrag:{id:number;start:Point;item:FurniturePlacement}|undefined
const renderedFurniture=computed(()=>orderFurniture((groupPreview.value?.furniture??furniture.value).map(f=>moving.value?.id===f.id?moving.value:f)))
const furniturePreview=computed(()=>activeResource.value&&furnitureCursor.value?{id:'preview',resourceId:activeResource.value.id,resource:activeResource.value,position:furnitureCursor.value,width:activeResource.value.width,depth:activeResource.value.depth,rotation:placementRotation.value}:undefined)
async function fetchFurniture(){furnitureController?.abort();const ctrl=new AbortController();furnitureController=ctrl;furnitureLoading.value=true;furnitureError.value='';try{resources.value=await loadFurniture(ctrl.signal)}catch(e){if(!ctrl.signal.aborted)furnitureError.value=e instanceof Error?e.message:'家具加载失败'}finally{if(furnitureController===ctrl)furnitureLoading.value=false}}
const placementRotation=ref(0),shelfDragging=ref(false)
const DRAG_TYPE='application/x-roomlab-furniture'
function chooseFurniture(id:string){setId.value='';toolGroup.value='furnish';furnitureId.value=id;placementRotation.value=0;setTool(id?'furniture':'select')}
function placeFurnitureAt(p:Point){if(!activeResource.value)return;safe(()=>{const item={...newPlacement(activeResource.value!,placementPoint(p)),rotation:placementRotation.value};validFurniture(item);history.applyFurniture([...furniture.value,item]);setTool('select');selectedFurniture.value=item.id})}
function beginShelfDrag(id:string,e:DragEvent){chooseFurniture(id);shelfDragging.value=true;if(e.dataTransfer){e.dataTransfer.effectAllowed='copy';e.dataTransfer.setData(DRAG_TYPE,id);e.dataTransfer.setData('text/plain',id)}}
function endShelfDrag(){if(shelfDragging.value){shelfDragging.value=false;furnitureCursor.value=undefined;if(tool.value==='furniture')setTool('select')}}
function shelfDragOver(e:DragEvent){if(!shelfDragging.value||!activeResource.value)return;e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='copy';furnitureCursor.value=placementPoint(worldAt({x:e.clientX,y:e.clientY}))}
function shelfDrop(e:DragEvent){if(!shelfDragging.value)return;e.preventDefault();const id=e.dataTransfer?.getData(DRAG_TYPE);if(id===furnitureId.value){placeFurnitureAt(worldAt({x:e.clientX,y:e.clientY}))}shelfDragging.value=false;furnitureCursor.value=undefined}
function rotatePlacement(step=90){if(tool.value==='furniture'){placementRotation.value=(placementRotation.value+step)%360;if(furnitureCursor.value)furnitureCursor.value=placementPoint(furnitureCursor.value);}else if(chosenFurniture.value)editFurniture({rotation:(chosenFurniture.value.rotation+step)%360})}
let handledFurnitureId:string|undefined
function selectRequestedFurniture(){const id=props.requestedFurniture;if(!id){handledFurnitureId=undefined;return}if(id===handledFurnitureId||furnitureLoading.value||!resources.value.length)return;const item=resources.value.find(r=>r.id===id);if(item){handledFurnitureId=id;changeGroup('furnish');chooseFurniture(id);emit('error','')}else if(!furnitureError.value)emit('error','所选家具资源已不存在')}
watch(()=>[props.requestedFurniture,furnitureLoading.value,resources.value],selectRequestedFurniture)
function editFurniture(patch:Partial<FurniturePlacement>){const item=chosenFurniture.value;if(!item)return;safe(()=>{const next={...item,...patch};validFurniture(next);history.applyFurniture(furniture.value.map(f=>f.id===item.id?next:f))})}
function furnitureNumber(field:'width'|'depth'|'rotation',e:Event){editFurniture({[field]:Number((e.target as HTMLInputElement).value)})}
function deleteFurniture(){safe(()=>{history.applyFurniture(furniture.value.filter(f=>f.id!==selectedFurniture.value));selectedFurniture.value=undefined})}
function duplicateFurniture(){const item=chosenFurniture.value;if(!item)return;safe(()=>{const next={...item,id:newId(),position:{x:item.position.x+20,y:item.position.y+20}};history.applyFurniture([...furniture.value,next]);selectedFurniture.value=next.id})}
function magneticPoint(item:FurniturePlacement,p:Point){if(!snapEnabled.value){magnet.value=undefined;return canonical(p)}const result=snapFurniture({...item,position:p},walls.value,furniture.value,Math.min(30,12/screenScale()));magnet.value=result;return result.position}
function placementPoint(p:Point){const r=activeResource.value;return r?magneticPoint({id:'preview',resourceId:r.id,resource:r,position:p,width:r.width,depth:r.depth,rotation:placementRotation.value},p):furniturePoint(p)}
function furniturePoint(p:Point){return snapEnabled.value?{x:Math.round(p.x/5)*5,y:Math.round(p.y/5)*5}:canonical(p)}
const canvasBackground=computed(()=>props.background??{color:'#f7f7f9',pattern:'grid' as const})
const showBackground=ref(false),backgroundButton=ref<HTMLButtonElement>(),backgroundPopup=ref<HTMLElement>(),backgroundPos=ref({left:0,top:0})
function positionBackground(){const b=backgroundButton.value;if(!b)return;const r=b.getBoundingClientRect(),width=Math.min(280,window.innerWidth-16),height=backgroundPopup.value?.offsetHeight??216;const top=r.bottom+height+15<=window.innerHeight?r.bottom+7:Math.max(8,r.top-height-7);backgroundPos.value={left:Math.max(8,Math.min(r.left,window.innerWidth-width-8)),top}}
function toggleBackground(){showBackground.value=!showBackground.value;if(showBackground.value){positionBackground();void nextTick(positionBackground)}}
function outsideBackground(e:PointerEvent){if(showBackground.value&&!backgroundButton.value?.contains(e.target as Node)&&!backgroundPopup.value?.contains(e.target as Node)&&!(e.target as HTMLElement)?.closest('.pill-select-menu'))showBackground.value=false}
function closeBackgroundOnResize(){showBackground.value=false}
const modeOptions=[{id:'select',label:'选择',icon:'cursor'},{id:'wall',label:'绘制墙体',icon:'wall'},{id:'pan',label:'平移',icon:'hand'},{id:'opening',label:'门窗',icon:'plan'}]
function changeMode(id:string){if(id==='opening')openStructure('opening');else if(id==='wall'){changeGroup('furnish');setTool('wall')}else if(id==='select'||id==='pan')setTool(id)}

const compactTools=ref(true)
const toolGroup=ref<'structure'|'furnish'>(window.matchMedia('(max-width:900px)').matches?'structure':'furnish')
const dockCollapsed=ref(false)
const groupTitles=[{id:'furnish',label:'家具与套装'},{id:'structure',label:'户型与门窗'}]
function changeGroup(g:string){if(g!=='furnish'&&g!=='structure')return;toolGroup.value=g;dockCollapsed.value=false;if(g!=='furnish'&&tool.value==='furniture')setTool('select')}
function openStructure(t:'opening'|'wall'){toolGroup.value='structure';dockCollapsed.value=false;setTool(t)}

function setBackground(patch:Partial<CanvasBackground>){safe(()=>props.saveBackground({...canvasBackground.value,...patch}))}
function backgroundColor(e:Event){setBackground({color:(e.target as HTMLInputElement).value})}
function backgroundPattern(e:Event){setBackground({pattern:(e.target as HTMLSelectElement).value as CanvasBackground['pattern']})}
const camera=ref({x:-100,y:-100,zoom:1})
const workbench=ref<HTMLElement>(),viewport=ref<HTMLElement>()
const viewportSize=ref({width:0,height:0,baseHeight:0}),expandedDockHeight=ref(Math.max(216,Math.min(window.innerHeight*.29,264)))
let viewportObserver:ResizeObserver|undefined
function measureViewport(){
 const root=workbench.value,v=viewport.value;if(!root||!v)return
 const {width:w,height:h}=v.getBoundingClientRect()
 // Reference height is the expanded dock layout, independent of the animated row.
 const desktop=window.innerWidth>=901
 expandedDockHeight.value=Math.max(216,Math.min(window.innerHeight*.29,264))
 const baseHeight=desktop?Math.max(1,root.clientHeight-(root.querySelector<HTMLElement>('.workspace-toolbar')?.offsetHeight??52)-expandedDockHeight.value):h
 const prev=viewportSize.value
 if(prev.width!==w||prev.height!==h||prev.baseHeight!==baseHeight)viewportSize.value={width:w,height:h,baseHeight}
}
const visibleWorld=computed(()=>{
 const {width,height,baseHeight}=viewportSize.value,z=camera.value.zoom
 if(!width||!height||!baseHeight)return {x:camera.value.x,y:camera.value.y,width:1000/z,height:700/z}
 const scale=Math.min(width/1000,baseHeight/700)*z
 const w=width/scale,h=height/scale
 return {x:camera.value.x+500/z-w/2,y:camera.value.y+350/z-baseHeight/(2*scale),width:w,height:h}
})
// The viewBox is based on the expanded dock's reference size, not its animated height.
// Top alignment keeps the world-to-screen transform fixed as the SVG viewport grows.
// visibleWorld still covers the full viewport for background painting and hit testing.
const viewBox=computed(()=>{
 const v=visibleWorld.value,{width,baseHeight}=viewportSize.value
 const referenceHeight=width&&baseHeight?baseHeight*v.width/width:v.height
 return [v.x,v.y,v.width,referenceHeight].join(' ')
})
const chosen=computed(()=>selected.value?wallIndex.value.get(selected.value):undefined)
const vertices=computed(()=>[...new Map(walls.value.flatMap(w=>[w.start,w.end]).map(p=>[key(p),p])).values()])
const totalArea=computed(()=>rooms.value.reduce((s,r)=>s+r.area,0))
const names={endpoint:'端点吸附',edge:'边缘吸附',alignment:'辅助对齐',grid:'网格吸附',free:'自由定位'}
let drag:{id:number;x:number;y:number;cx:number;cy:number;scale:number}|undefined
function world(e:PointerEvent|WheelEvent):Point{
 const m=svg.value?.getScreenCTM()
 if(!m)return {x:0,y:0}
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return {x:p.x,y:p.y}
}
// Same scale as the reference viewBox; no synchronous layout read in the template.
function screenScale(){
 const {width,baseHeight}=viewportSize.value
 return Math.min(width/1000,baseHeight/700)*camera.value.zoom||1
}
function snapped(p:Point){return snapPoint(p,walls.value,10/screenScale(),10,snapEnabled.value,anchor.value)}
function safe(fn:()=>void){try{fn();emit('error','')}catch(e){emit('error',e instanceof Error?e.message:'无法保存编辑')}}
function setTool(t:typeof tool.value){closeContext();clearRegion();naming.value=false;hoverRoom.value='';transformDrag=undefined;moving.value=undefined;magnet.value=undefined;tool.value=t;anchor.value=undefined;hover.value=undefined;selected.value=undefined;templateCursor.value=undefined;selectedOpening.value=undefined;openingPreview.value=undefined;selectedFurniture.value=undefined;furnitureCursor.value=undefined;setCursor.value=undefined}
function handleDown(e:PointerEvent){
 if(e.button!==0&&e.button!==1)return
 if(tool.value==='pan'||e.button===1){e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:camera.value.x,cy:camera.value.y,scale:screenScale()};svg.value?.setPointerCapture(e.pointerId);return}
 const p=world(e)
 if(tool.value==='set'){if(activeSet.value){safe(()=>{const items=instantiateSet(activeSet.value!,resources.value,furniturePoint(p),setAngle.value);items.forEach(validFurniture);history.applyFurniture([...furniture.value,...items]);setTool('select')})}return}
 if(tool.value==='furniture'){placeFurnitureAt(p);return}
 if(tool.value==='opening'){safe(()=>{const candidate=candidateOpening(p);if(!candidate)throw new Error('请点击已有墙体');history.applyOpenings([...openings.value,candidate.item]);setTool('select');selectedOpening.value=candidate.item.id});return}
 if(tool.value==='template'){if(activeTemplate.value){const points=placePreview(activeTemplate.value,p,templateAngle.value,walls.value,10/screenScale(),snapEnabled.value);safe(()=>history.apply(mergeTemplate(walls.value,points,thickness.value)));templateCursor.value=undefined}return}
 if(tool.value==='select'){
  if(naming.value){const r=rooms.value.find(r=>pointInRoom(p,r));if(!r){emit('error','请点击封闭房间内部');return}roomNameId.value=r.id;changeRoomNameTarget();naming.value=false;hoverRoom.value='';void nextTick(()=>document.querySelector<HTMLInputElement>('[aria-label="房间名称"]')?.focus());return}
  const box=regionBox.value
  if(regionCount.value&&box&&p.x>=box.x-5/screenScale()&&p.x<=box.x+box.width+5/screenScale()&&p.y>=box.y-5/screenScale()&&p.y<=box.y+box.height+5/screenScale()){regionDrag={id:e.pointerId,start:p,kind:'move'};svg.value?.setPointerCapture(e.pointerId);return}
  clearRegion()
  const item=orderFurniture(furniture.value).reverse().find(f=>containsFurniture(f,p))
  selectedFurniture.value=item?.id
  if(item){selected.value=undefined;selectedOpening.value=undefined;furnitureDrag={id:e.pointerId,start:p,item};svg.value?.setPointerCapture(e.pointerId);return}
  selectedOpening.value=pickOpening(p)?.id;if(selectedOpening.value){selected.value=undefined;return}selected.value=nearestWall(p,walls.value,Math.max(10/screenScale(),thickness.value/2))?.id;if(!selected.value){regionDrag={id:e.pointerId,start:p,kind:'box'};marquee.value={start:p,end:p};svg.value?.setPointerCapture(e.pointerId)}return}
 const q=snapped(p).point
 if(!anchor.value){anchor.value=q;hover.value={point:q,kind:'free'};return}
 if(distance(anchor.value,q)<1)return
 const from=anchor.value
 safe(()=>{history.apply(normalizeWalls([...walls.value,{id:newId(),start:from,end:q,thickness:thickness.value}]));anchor.value=q;hover.value={point:q,kind:'endpoint'}})
}
function handleMove(e:PointerEvent){
 if(naming.value){const r=rooms.value.find(r=>pointInRoom(world(e),r));hoverRoom.value=r?.id??'';return}
 if(transformDrag?.id===e.pointerId){const t=transformDrag,p=world(e);moving.value=t.handle?resizeFurniture(t.item,t.handle,p):rotateFurniture(t.item,t.start,p,!e.altKey);return}
 if(regionDrag?.id===e.pointerId){const p=world(e),r=regionDrag;if(r.kind==='box')marquee.value={start:r.start,end:p};else{const delta={x:p.x-r.start.x,y:p.y-r.start.y};groupDelta.value=snapEnabled.value?snapRegionDelta(walls.value,region.value,delta,12/screenScale()):delta}return}
 if(furnitureDrag&&furnitureDrag.id===e.pointerId){const p=world(e),{start,item}=furnitureDrag;moving.value={...item,position:magneticPoint(item,{x:item.position.x+p.x-start.x,y:item.position.y+p.y-start.y})};return}
 if(drag){camera.value={...camera.value,x:drag.cx-(e.clientX-drag.x)/drag.scale,y:drag.cy-(e.clientY-drag.y)/drag.scale};return}
 if(tool.value==='wall')hover.value=snapped(world(e));else if(tool.value==='template')templateCursor.value=world(e);else if(tool.value==='set')setCursor.value=furniturePoint(world(e));else if(tool.value==='furniture')furnitureCursor.value=placementPoint(world(e));else if(tool.value==='opening'){try{openingPreview.value=candidateOpening(world(e))}catch{openingPreview.value=undefined}}
}
function handleEnd(e:PointerEvent){if(transformDrag?.id===e.pointerId){const next=moving.value;transformDrag=undefined;moving.value=undefined;if(svg.value?.hasPointerCapture(e.pointerId))svg.value.releasePointerCapture(e.pointerId);if(next&&e.type==='pointerup')safe(()=>{validFurniture(next);history.applyFurniture(furniture.value.map(f=>f.id===next.id?next:f))});return}if(regionDrag?.id===e.pointerId){const r=regionDrag,m=marquee.value,d=groupDelta.value;regionDrag=undefined;marquee.value=undefined;groupDelta.value=undefined;if(svg.value?.hasPointerCapture(e.pointerId))svg.value.releasePointerCapture(e.pointerId);if(e.type==='pointerup'){if(r.kind==='box'&&m&&distance(m.start,m.end)>5/screenScale())region.value=selectRegion(walls.value,furniture.value,m.start,m.end);else if(r.kind==='move'&&d&&distance(d,{x:0,y:0})>.01)safe(()=>groupMove(d))}return}if(furnitureDrag?.id===e.pointerId){const next=moving.value;furnitureDrag=undefined;moving.value=undefined;magnet.value=undefined;if(svg.value?.hasPointerCapture(e.pointerId))svg.value.releasePointerCapture(e.pointerId);if(next&&e.type==='pointerup')safe(()=>history.applyFurniture(furniture.value.map(f=>f.id===next.id?next:f)));return}if(drag?.id===e.pointerId){drag=undefined;if(svg.value?.hasPointerCapture(e.pointerId))svg.value.releasePointerCapture(e.pointerId)}}
// Touch placement commits on release, so a second finger never accidentally adds a wall or object.
const touches=new Map<number,{start:Point;point:Point}>()
let pinch:{distance:number;mid:Point;world:Point;camera:{x:number;y:number;zoom:number};scale:number}|undefined
let suppressTouch=false
function screenMid(a:Point,b:Point):Point{return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
function worldAt(p:Point){const m=svg.value?.getScreenCTM();if(!m)return p;const q=new DOMPoint(p.x,p.y).matrixTransform(m.inverse());return {x:q.x,y:q.y}}
function onDown(e:PointerEvent){
 if(e.pointerType!=='touch'){handleDown(e);return}
 e.preventDefault()
 const p={x:e.clientX,y:e.clientY};touches.set(e.pointerId,{start:p,point:p});svg.value?.setPointerCapture(e.pointerId)
 if(touches.size===2){
  suppressTouch=true;drag=undefined;furnitureDrag=undefined;transformDrag=undefined;clearRegion();moving.value=undefined;hover.value=undefined
  const [a,b]=[...touches.values()].map(t=>t.point),mid=screenMid(a,b)
  pinch={distance:Math.max(1,distance(a,b)),mid,world:worldAt(mid),camera:{...camera.value},scale:screenScale()}
  return
 }
 if(touches.size===1&&!suppressTouch&&(tool.value==='select'||tool.value==='pan'))handleDown(e)
}
function onMove(e:PointerEvent){
 if(transformDrag?.id===e.pointerId){handleMove(e);return}
 if(e.pointerType!=='touch'){handleMove(e);return}
 const t=touches.get(e.pointerId);if(!t)return
 t.point={x:e.clientX,y:e.clientY}
 if(pinch&&touches.size>=2){
  const [a,b]=[...touches.values()].map(t=>t.point),mid=screenMid(a,b),old=pinch.camera
  const zoom=Math.max(.25,Math.min(5,old.zoom*distance(a,b)/pinch.distance)),scale=pinch.scale*zoom/old.zoom
  camera.value={zoom,x:pinch.world.x-(pinch.world.x-old.x)*old.zoom/zoom-(mid.x-pinch.mid.x)/scale,y:pinch.world.y-(pinch.world.y-old.y)*old.zoom/zoom-(mid.y-pinch.mid.y)/scale}
  return
 }
 if(!suppressTouch&&(tool.value==='select'||tool.value==='pan'))handleMove(e)
}
function endDrag(e:PointerEvent){
 if(transformDrag?.id===e.pointerId){handleEnd(e);return}
 if(e.pointerType!=='touch'){handleEnd(e);return}
 const t=touches.get(e.pointerId);if(!t)return
 const suppressed=suppressTouch
 touches.delete(e.pointerId)
 if(!suppressed){
  if(tool.value==='select'||tool.value==='pan')handleEnd(e)
  else if(e.type==='pointerup'&&distance(t.start,{x:e.clientX,y:e.clientY})<12)handleDown(e)
 }
 if(touches.size<2)pinch=undefined
 if(!touches.size)suppressTouch=false
 if(svg.value?.hasPointerCapture(e.pointerId))svg.value.releasePointerCapture(e.pointerId)
}
function zoomBy(factor:number,center?:Point){const old=camera.value,z=Math.max(.25,Math.min(5,old.zoom*factor)),p=center??{x:old.x+500/old.zoom,y:old.y+350/old.zoom};camera.value={zoom:z,x:p.x-(p.x-old.x)*old.zoom/z,y:p.y-(p.y-old.y)*old.zoom/z}}
function onWheel(e:WheelEvent){zoomBy(Math.exp(-e.deltaY*.0015),world(e))}
function fit(){const points=[...vertices.value,...furniture.value.flatMap(corners)];if(!points.length){camera.value={x:-100,y:-100,zoom:1};return}const xs=points.map(p=>p.x),ys=points.map(p=>p.y),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys),z=Math.max(.25,Math.min(5,760/Math.max(b-a,1),460/Math.max(d-c,1)));camera.value={zoom:z,x:(a+b)/2-500/z,y:(c+d)/2-350/z}}
function stop(){clearRegion();naming.value=false;hoverRoom.value='';transformDrag=undefined;moving.value=undefined;setCursor.value=undefined;furnitureCursor.value=undefined;openingPreview.value=undefined;anchor.value=undefined;hover.value=undefined;templateCursor.value=undefined;if(tool.value==='template'||tool.value==='opening'||tool.value==='furniture'||tool.value==='set')tool.value='wall'}
function undo(){stop();selected.value=undefined;selectedOpening.value=undefined;selectedFurniture.value=undefined;safe(history.undo)}
function redo(){stop();selected.value=undefined;selectedOpening.value=undefined;selectedFurniture.value=undefined;safe(history.redo)}
function remove(){if(!selected.value)return;safe(()=>{history.apply(walls.value.filter(w=>w.id!==selected.value));selected.value=undefined})}
function moveVertex(end:'start'|'end',axis:'x'|'y',e:Event){
 const v=Number((e.target as HTMLInputElement).value),w=chosen.value
 if(!w||!Number.isFinite(v)||Math.abs(v)>100000)return
 const old=w[end],p=canonical({...old,[axis]:v})
 // 所有共享该端点的墙一起移动，保持连接关系。
 safe(()=>{history.apply(normalizeWalls(walls.value.map(s=>({...s,start:key(s.start)===key(old)?p:s.start,end:key(s.end)===key(old)?p:s.end}))));if(!walls.value.some(s=>s.id===selected.value))selected.value=undefined})
}
const contextMenu=ref<{x:number;y:number;point:Point;kind:'furniture'|'wall'|'opening'|'canvas';title:string;id?:string}>()
const contextActions=computed<MenuAction[]>(()=>{
 switch(contextMenu.value?.kind){
 case 'furniture':return [{id:'edit',label:'编辑尺寸与角度'},{id:'rotate',label:'旋转 90°'},{id:'duplicate',label:'复制家具'},{id:'front',label:'移到同层最前'},{id:'back',label:'移到同层最后'},{id:'delete',label:'删除家具',danger:true,divider:true,shortcut:'Delete'}]
 case 'wall':return [{id:'edit',label:'编辑墙长与厚度'},{id:'door',label:'在此添加门'},{id:'window',label:'在此添加窗'},{id:'delete',label:'删除墙体',danger:true,divider:true,shortcut:'Delete'}]
 case 'opening':return [{id:'edit',label:'编辑门窗属性'},{id:'flip',label:'翻转方向'},{id:'delete',label:'删除门窗',danger:true,divider:true}]
 default:return [{id:'fit',label:'适应视图'},{id:'dimension',label:showDimensions.value?'隐藏尺寸标注':'显示尺寸标注'},{id:'grid',label:canvasBackground.value.pattern==='grid'?'隐藏网格':'显示网格'},{id:'wall',label:'绘制墙体',shortcut:'W'},{id:'furniture',label:'放置上次家具'}].filter(a=>a.id!=='furniture'||!!activeResource.value)
 }
})
function closeContext(){contextMenu.value=undefined}
function openContext(e:MouseEvent){
 if(tool.value!=='select')return
 const p=worldAt({x:e.clientX,y:e.clientY})
 setTool('select')
 const item=orderFurniture(furniture.value).reverse().find(f=>containsFurniture(f,p))
 const opening=item?undefined:pickOpening(p)
 const wall=item||opening?undefined:nearestWall(p,walls.value.filter(w=>distance(p,projectPoint(p,w.start,w.end).point)<=w.thickness/2+6/screenScale()),Math.max(30,12/screenScale()))
 selectedFurniture.value=item?.id;selectedOpening.value=opening?.id;selected.value=wall?.id
 contextMenu.value={x:e.clientX,y:e.clientY,point:p,kind:item?'furniture':opening?'opening':wall?'wall':'canvas',id:item?.id??opening?.id??wall?.id,title:item?.resource?.name??(item?'家具':opening?'门窗':wall?'墙体':'画布')}
}
async function contextAction(id:string){
 const menu=contextMenu.value;if(!menu)return;closeContext()
 if(id==='edit'){await nextTick();const el=document.querySelector<HTMLElement>('.workspace-inspector .wall-properties input');el?.focus({preventScroll:true});el?.scrollIntoView({block:'nearest'});return}
 if(id==='rotate'&&chosenFurniture.value)rotatePlacement()
 else if(id==='duplicate')duplicateFurniture()
 else if((id==='front'||id==='back')&&chosenFurniture.value){const item=chosenFurniture.value;safe(()=>{const rest=furniture.value.filter(f=>f.id!==item.id);history.applyFurniture(id==='front'?[...rest,item]:[item,...rest])})}
 else if(id==='delete'){if(menu.kind==='furniture')deleteFurniture();else if(menu.kind==='wall')remove();else if(menu.kind==='opening')deleteOpening()}
 else if((id==='door'||id==='window')&&chosen.value){const w=chosen.value;safe(()=>{const kind:OpeningKind=id==='door'?'swing':'window';const width=id==='door'?90:120;const item=openingAt(menu.point,w,kind,width);validOpening(item,walls.value,openings.value);history.applyOpenings([...openings.value,item]);setTool('select');selectedOpening.value=item.id})}
 else if(id==='flip'&&selectedDoor.value)editOpening({side:selectedDoor.value.side===1?-1:1})
 else if(id==='fit')fit()
 else if(id==='dimension')showDimensions.value=!showDimensions.value
 else if(id==='grid')setBackground({pattern:canvasBackground.value.pattern==='grid'?'plain':'grid'})
 else if(id==='wall')openStructure('wall')
 else if(id==='furniture'&&activeResource.value)chooseFurniture(activeResource.value.id)
}
function changeWallThickness(e:Event){const w=chosen.value,n=Number((e.target as HTMLInputElement).value);if(!w||!Number.isFinite(n)||n<5||n>60){emit('error','墙厚须为 5–60 cm');return}safe(()=>history.apply(walls.value.map(x=>x.id===w.id?{...x,thickness:n}:x)))}
function changeWallLength(e:Event){const w=chosen.value,n=Number((e.target as HTMLInputElement).value);if(!w||!Number.isFinite(n)||n<1||n>100000){emit('error','墙长须为 1–100000 cm');return}const old=w.end,l=distance(w.start,old);if(l<.01)return;const p=canonical({x:w.start.x+(old.x-w.start.x)*n/l,y:w.start.y+(old.y-w.start.y)*n/l});safe(()=>history.apply(normalizeWalls(walls.value.map(s=>({...s,start:key(s.start)===key(old)?p:s.start,end:key(s.end)===key(old)?p:s.end})))))}
function onKey(e:KeyboardEvent){
 if(contextMenu.value)return
 if(e.key==='Escape'&&showBackground.value){showBackground.value=false;return}
 if((e.target as HTMLElement|null)?.closest('input,textarea,select,[contenteditable]'))return
 if(e.key==='Escape'){stop();selected.value=undefined;selectedOpening.value=undefined;selectedFurniture.value=undefined}
 else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}
 else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}
 else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&['v','w','h'].includes(e.key.toLowerCase())){e.preventDefault();if(e.key.toLowerCase()==='w')changeMode('wall');else setTool(e.key.toLowerCase()==='v'?'select':'pan')}
 else if(e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(tool.value==='furniture'||chosenFurniture.value)){e.preventDefault();rotatePlacement(1)}
 else if(e.key==='Delete'&&(selected.value||selectedOpening.value||selectedFurniture.value)){e.preventDefault();selectedFurniture.value?deleteFurniture():selectedOpening.value?deleteOpening():remove()}
}
onMounted(()=>{measureViewport();viewportObserver=new ResizeObserver(measureViewport);if(workbench.value)viewportObserver.observe(workbench.value);if(viewport.value)viewportObserver.observe(viewport.value);window.addEventListener('keydown',onKey);window.addEventListener('pointerdown',outsideBackground,true);window.addEventListener('resize',closeBackgroundOnResize);void fetchTemplates();void fetchFurniture();void fetchSets();if(props.autoFit)fit()});onUnmounted(()=>{viewportObserver?.disconnect();shelfDragging.value=false;touches.clear();window.removeEventListener('keydown',onKey);window.removeEventListener('pointerdown',outsideBackground,true);window.removeEventListener('resize',closeBackgroundOnResize);templateController?.abort();furnitureController?.abort();setController?.abort()})
const polygon=(p:Point[])=>p.map(q=>q.x+','+q.y).join(' ')
const midpoint=(w:Wall)=>({x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2})
</script>
<template><div ref="workbench" class="plan-workbench workspace-grid workspace-v3 workspace-v4" :style="{'--dock-expanded-px':expandedDockHeight+'px'}" :class="{'dock-collapsed':dockCollapsed}">
<div class="plan-toolbar workspace-toolbar" role="toolbar" aria-label="绘图工具"><slot name="title"/><div class="workspace-toolstrip">
   <LiquidTabs class="mode-tabs" label="画布模式" :options="modeOptions" :model-value="tool" @change="changeMode"/><span class="tool-separator"></span><button :disabled="!history.canUndo.value" @click="undo"><UiIcon name="undo" :size="18"/>撤销</button><button :disabled="!history.canRedo.value" @click="redo"><UiIcon name="redo" :size="18"/>重做</button><button v-show="tool==='wall'" :disabled="!anchor" @click="stop">结束绘制</button><button ref="backgroundButton" :aria-expanded="showBackground" @click="toggleBackground"><UiIcon name="settings" :size="18"/>画布背景</button>
   </div><div class="workspace-options"><label class="snap-toggle"><input v-model="snapEnabled" type="checkbox">智能吸附</label><label class="snap-toggle"><input v-model="showCollisions" type="checkbox">碰撞提醒</label>
   <label class="snap-toggle"><input v-model="showDimensions" type="checkbox">尺寸标注</label>
  </div></div>
<aside class="workspace-inspector" data-testid="workspace-inspector"><div class="workspace-panel-title">属性检查器</div><div v-if="regionCount" class="wall-properties" data-testid="region-inspector"><strong>区域选择</strong><span>{{region.walls.length}} 墙段 · {{region.furniture.length}} 家具</span><label>水平移动 <input type="number" aria-label="区域水平移动" value="0" @change="groupNudge('x',$event)"> cm</label><label>垂直移动 <input type="number" aria-label="区域垂直移动" value="0" @change="groupNudge('y',$event)"> cm</label><button class="button secondary" @click="clearRegion">取消框选</button></div><div v-if="chosenFurniture" class="wall-properties"><strong>{{chosenFurniture.resource?.name||'家具属性'}}</strong><label>家具宽度 <input aria-label="家具宽度" type="number" min="5" max="2000" :value="chosenFurniture.width" @change="furnitureNumber('width',$event)"> cm</label><label>家具进深 <input aria-label="家具进深" type="number" min="5" max="2000" :value="chosenFurniture.depth" @change="furnitureNumber('depth',$event)"> cm</label><label>家具旋转 <input aria-label="家具旋转" type="number" :value="chosenFurniture.rotation" @change="furnitureNumber('rotation',$event)">°</label><button class="button secondary" @click="editFurniture({rotation:(chosenFurniture.rotation+90)%360})">旋转 90°</button><button class="button secondary" @click="duplicateFurniture">复制家具</button><button class="button secondary" @click="deleteFurniture">删除家具</button></div>
  <div v-if="selectedDoor" class="wall-properties"><strong>门窗属性</strong><label>宽度 <input type="number" :value="selectedDoor.width" min="20" @change="changeDoorNumber('width',$event)"> cm</label><label>距墙起点 <input type="number" :value="Math.round(selectedDoor.offset*100)/100" @change="changeDoorNumber('offset',$event)"> cm</label><template v-if="['swing','double','sliding','window','floorWindow'].includes(selectedDoor.kind)"><label>开合比例 <input aria-label="开合比例" type="range" min="0" max="1" step=".05" :value="selectedDoor.open" @change="changeDoorNumber('open',$event)"></label><button class="button secondary" @click="editOpening({open:selectedDoor.open>0?0:1})">切换开合</button><button class="button secondary" @click="editOpening({side:selectedDoor.side===1?-1:1})">翻转方向</button></template><button class="button secondary" @click="deleteOpening">删除门窗</button></div>
  <div v-if="chosen" class="wall-properties"><strong>墙体属性</strong><label>墙长 <input aria-label="墙体长度" type="number" min="1" max="100000" :value="Math.round(distance(chosen.start,chosen.end)*100)/100" @change="changeWallLength"> cm</label><label>墙厚 <input aria-label="墙体厚度" type="number" min="5" max="60" :value="chosen.thickness" @change="changeWallThickness"> cm</label><label v-for="axis in (['x','y'] as const)" :key="'start'+axis">起点 {{axis}} <input type="number" :value="chosen.start[axis]" @change="moveVertex('start',axis,$event)"></label><label v-for="axis in (['x','y'] as const)" :key="'end'+axis">终点 {{axis}} <input type="number" :value="chosen.end[axis]" @change="moveVertex('end',axis,$event)"></label><button class="button secondary" @click="remove">删除墙体</button></div>

  <slot name="inspector"/></aside>
<section class="workspace-canvas" data-testid="workspace-center"><div ref="viewport" class="plan-viewport" :style="{backgroundColor:canvasBackground.color}">
   <svg ref="svg" data-testid="plan-canvas" :viewBox="viewBox" preserveAspectRatio="xMinYMin meet" :class="['drawing-canvas','tool-'+tool]" aria-label="二维户型绘图画布" @pointerdown="onDown" @pointermove="onMove" @pointerup="endDrag" @pointercancel="endDrag" @lostpointercapture="endDrag" @pointerleave="hoverRoom='';hover=undefined;templateCursor=undefined;openingPreview=undefined;furnitureCursor=undefined;setCursor=undefined" @contextmenu.prevent="openContext" @wheel.prevent="onWheel" @dragover="shelfDragOver" @dragleave="furnitureCursor=undefined" @drop="shelfDrop">
    <defs><pattern id="minor-grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#e5e5ea" stroke-width=".5"/></pattern><pattern id="major-grid" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="url(#minor-grid)"/><path d="M100 0H0V100" fill="none" stroke="#d1d1d6" stroke-width="1"/></pattern><pattern id="dot-grid" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="1.2" fill="#8e8e93" opacity=".45"/></pattern></defs>
    <rect :x="visibleWorld.x" :y="visibleWorld.y" :width="visibleWorld.width" :height="visibleWorld.height" data-testid="canvas-background" :fill="canvasBackground.pattern==='grid'?'url(#major-grid)':canvasBackground.pattern==='dots'?'url(#dot-grid)':canvasBackground.color"/>
    <g v-for="r in displayedRooms" :key="r.id" v-memo="[r,naming&&hoverRoom===r.id,camera.zoom]" pointer-events="none"><path data-testid="room-face" :d="roomPath(r)" fill-rule="evenodd" :fill="naming&&hoverRoom===r.id?'#cfe9d3':'#eceef1'" :stroke="naming&&hoverRoom===r.id?'#8bb79a':'none'" :stroke-width="1.5/camera.zoom" :data-room-hover="naming&&hoverRoom===r.id?'true':undefined" fill-opacity=".88" class="room-fill"/></g>
    <g v-for="w in displayedWalls" :key="w.id" v-memo="[w,chosen?.id===w.id,region.walls.includes(w.id),camera.zoom]" pointer-events="none"><line data-testid="wall-segment" :x1="w.start.x" :y1="w.start.y" :x2="w.end.x" :y2="w.end.y" :stroke="chosen?.id===w.id||region.walls.includes(w.id)?'#777780':'#45454b'" :stroke-width="w.thickness" stroke-linecap="square"/><text v-if="chosen?.id===w.id" :x="midpoint(w).x" :y="midpoint(w).y-12/camera.zoom" text-anchor="middle" :font-size="12/camera.zoom" class="room-label">{{(distance(w.start,w.end)/100).toFixed(2)}} m</text></g>
    <ArchitecturalDimensions v-if="showDimensions&&!groupDelta" :walls="displayedWalls" :rooms="displayedRooms" :zoom="camera.zoom" :scale="screenScale()"/>
    <OpeningSymbol v-for="o in displayedOpenings" :key="o.id" :item="o" :wall="wallFor(o.wallId)" :selected="o.id===selectedOpening"/>
    <g v-if="openingPreview&&tool==='opening'" opacity=".55"><OpeningSymbol :item="openingPreview.item" :wall="openingPreview.wall"/></g>
    <g v-for="f in renderedFurniture" :key="f.id" v-memo="[f,conflicted.has(f.id),f.id===selectedFurniture||region.furniture.includes(f.id)]" :transform="furnitureTransform(f)" data-testid="furniture-placement" pointer-events="none"><FurnitureSymbol v-if="f.resource" :item="f.resource"/><rect v-else width="100" height="100" rx="5" fill="#d7cfbd"/><rect v-if="showCollisions&&conflicted.has(f.id)" data-testid="collision-mark" width="100" height="100" fill="#ff3b3030" stroke="#d82c28" stroke-width="2" vector-effect="non-scaling-stroke"/><rect v-if="(f.id===selectedFurniture||region.furniture.includes(f.id))&&!conflicted.has(f.id)" width="100" height="100" fill="none" stroke="#73737b" stroke-width="2" vector-effect="non-scaling-stroke" stroke-dasharray="5 3"/></g>
    <g v-for="(r,i) in roomLabels" :key="r.id" v-memo="[r,i,roomNames[r.id],camera.zoom]" pointer-events="none"><text :x="r.label.x" :y="r.label.y-5" text-anchor="middle" class="room-label" :font-size="labelSize(r,i)" data-testid="room-name">{{displayRoomName(r,i,roomNames)}}</text><text :x="r.label.x" :y="r.label.y+labelSize(r,i)" text-anchor="middle" class="room-label" :font-size="labelSize(r,i)*.8">{{r.area.toFixed(2)}} m²</text></g>
    <g v-if="tool==='furniture'&&furniturePreview&&furniturePreview.resource" :transform="furnitureTransform(furniturePreview)" opacity=".55" pointer-events="none"><FurnitureSymbol :item="furniturePreview.resource"/><rect width="100" height="100" :fill="conflicted.has('preview')?'#ff3b3030':'none'" :stroke="conflicted.has('preview')?'#d82c28':'#73737b'" stroke-width="2" vector-effect="non-scaling-stroke" data-testid="placement-preview" :data-conflict="conflicted.has('preview')"/></g>
    <line v-if="magnet?.guide&&(furniturePreview||moving)" :x1="magnet.guide.a.x" :y1="magnet.guide.a.y" :x2="magnet.guide.b.x" :y2="magnet.guide.b.y" stroke="#73737b" stroke-width="1.5" stroke-dasharray="5 3" vector-effect="non-scaling-stroke" pointer-events="none" data-testid="furniture-snap-guide"/>
    <g v-if="tool==='set'" opacity=".55" pointer-events="none"><g v-for="(f,i) in setPreview" :key="i" :transform="furnitureTransform(f)"><FurnitureSymbol v-if="f.resource" :item="f.resource"/></g></g>
    <circle v-for="p in vertices" :key="key(p)" :cx="p.x" :cy="p.y" :r="3/camera.zoom" fill="#ffffff" stroke="#73737b" :stroke-width="1/camera.zoom" pointer-events="none"/>
    <g v-if="hover&&tool==='wall'" pointer-events="none">
     <line v-if="hover.guideX!==undefined" :x1="hover.guideX" :x2="hover.guideX" :y1="camera.y" :y2="camera.y+700/camera.zoom" class="snap-guide" vector-effect="non-scaling-stroke"/>
     <line v-if="hover.guideY!==undefined" :y1="hover.guideY" :y2="hover.guideY" :x1="camera.x" :x2="camera.x+1000/camera.zoom" class="snap-guide" vector-effect="non-scaling-stroke"/>
     <line v-if="anchor" :x1="anchor.x" :y1="anchor.y" :x2="hover.point.x" :y2="hover.point.y" stroke="#7fb8f8" :stroke-width="thickness" stroke-dasharray="7 4"/>
     <circle :cx="hover.point.x" :cy="hover.point.y" :r="5/camera.zoom" fill="#ffffff" stroke="#73737b" :stroke-width="2/camera.zoom"/>
     <text v-if="anchor" :x="(anchor.x+hover.point.x)/2" :y="(anchor.y+hover.point.y)/2-10/camera.zoom" class="room-label" :font-size="12/camera.zoom" text-anchor="middle">{{(distance(anchor,hover.point)/100).toFixed(2)}} m</text>
    </g>
    <polygon v-if="tool==='template'&&templatePreview.length" :points="polygon(templatePreview)" fill="#bdbdc6" fill-opacity=".32" stroke="#73737b" stroke-width="3" stroke-dasharray="8 5" pointer-events="none"/>
    <g v-if="displayedSelection" data-testid="region-selection" pointer-events="none"><rect :x="displayedSelection.x" :y="displayedSelection.y" :width="displayedSelection.width" :height="displayedSelection.height" fill="#7777800b" stroke="#64646e" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/></g>
    <rect v-if="marquee" v-bind="selectionRect(marquee.start,marquee.end)" data-testid="selection-marquee" fill="#77778016" stroke="#777780" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>
    <g v-if="tool==='select'&&transformItem&&!naming" class="transform-handles">
     <line :x1="handlePoint(transformItem,{x:0,y:-1}).x" :y1="handlePoint(transformItem,{x:0,y:-1}).y" :x2="handlePoint(transformItem,{x:0,y:-1},22/screenScale()).x" :y2="handlePoint(transformItem,{x:0,y:-1},22/screenScale()).y" stroke="#777780" vector-effect="non-scaling-stroke" pointer-events="none"/>
     <circle v-for="h in resizeHandles" :key="h.x+','+h.y" :cx="handlePoint(transformItem,h).x" :cy="handlePoint(transformItem,h).y" :r="5/screenScale()" fill="white" stroke="#64646e" vector-effect="non-scaling-stroke" class="resize-handle" :data-testid="'resize-'+h.x+'-'+h.y" @pointerdown="startTransform($event,h)"/>
     <circle :cx="handlePoint(transformItem,{x:0,y:-1},22/screenScale()).x" :cy="handlePoint(transformItem,{x:0,y:-1},22/screenScale()).y" :r="6/screenScale()" fill="white" stroke="#64646e" stroke-width="1.5" vector-effect="non-scaling-stroke" class="rotate-handle" data-testid="rotate-handle" @pointerdown="startTransform($event)"/>
    </g>
    <circle v-if="anchor" :cx="anchor.x" :cy="anchor.y" :r="4/camera.zoom" fill="#0071e3" pointer-events="none"/>
   </svg>
   <div v-if="!walls.length&&!anchor&&tool==='wall'" class="canvas-hint">点击画布开始绘制</div>
   <div class="zoom-panel"><button aria-label="缩小" @click="zoomBy(.8)">−</button><span>{{Math.round(camera.zoom*100)}}%</span><button aria-label="放大" @click="zoomBy(1.25)">+</button><button @click="fit">适应视图</button></div>
  </div>
  <div v-if="showCollisions&&collisions.length" class="canvas-warning" data-testid="collision-summary" role="status">{{collisions.length}} 处可能碰撞{{furniturePreview||moving?' · 当前拖动':''}}</div>
  <div v-if="naming" class="canvas-mode-hint">点击封闭房间内任意位置</div>
  </section>
<aside class="workspace-tools" data-testid="workspace-tools"><button class="dock-notch" :aria-label="dockCollapsed?'展开资源栏':'收起资源栏'" :title="dockCollapsed?'展开资源栏':'收起资源栏'" :aria-expanded="!dockCollapsed" @click="dockCollapsed=!dockCollapsed"><svg viewBox="0 0 20 12" width="20" height="12" aria-hidden="true"><path d="M5 4L10 8L15 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
 <div class="dock-inner" :inert="dockCollapsed" :aria-hidden="dockCollapsed"><div class="tool-tabs"><LiquidTabs class="tool-tab-list" :options="groupTitles" :model-value="toolGroup" label="设计工具分类" @change="changeGroup"/></div>
  <div class="tool-groups mobile-open">
  <div class="tool-section" :class="{'section-inactive':compactTools&&toolGroup!=='structure'}" data-tool-group="structure">
  <div class="plan-toolbar template-toolbar structure-card"><strong><UiIcon name="plan" :size="17"/>户型模块</strong><label>模块类型 <select aria-label="户型模块" :value="templateId" :disabled="templateLoading" @change="chooseTemplate"><option value="">{{templateLoading?'加载中…':'选择模块'}}</option><option v-for="t in templates" :key="t.id" :value="t.id">{{t.name}}</option></select></label><label v-if="templateId">旋转角度 <span class="structure-unit"><input v-model.number="templateAngle" type="number" min="-360" max="360" @change="templateAngle=Number.isFinite(Number(templateAngle))?Number(templateAngle)%360:0"><span>°</span></span></label><button v-if="templateId" :aria-pressed="tool==='template'" @click="setTool('template')">放置模块</button><span v-if="templateError" role="alert">{{templateError}} <button @click="fetchTemplates">重试</button></span></div>
  <div class="plan-toolbar template-toolbar structure-card"><strong><UiIcon name="wall" :size="17"/>门窗</strong><label>门窗类型 <select v-model="openingKind" aria-label="门窗类型" @change="chooseOpening"><option v-for="o in openingCatalog" :key="o.kind" :value="o.kind">{{o.name}}</option></select></label><label>门窗宽度 <span class="structure-unit"><input v-model.number="openingWidth" type="number" min="20" max="1000" aria-label="门窗宽度"><span>cm</span></span></label><button :aria-pressed="tool==='opening'" @click="setTool('opening')">放置门窗</button></div>
  <form v-if="rooms.length" class="plan-toolbar template-toolbar structure-card" @submit.prevent="saveRoomName"><strong class="room-naming-title"><UiIcon name="home" :size="17"/>房间命名<button type="button" :aria-pressed="naming" @click="beginName">在画布选择房间</button></strong><label class="room-select-legacy">命名房间 <select v-model="roomNameId" aria-label="命名房间" @change="changeRoomNameTarget"><option value="">选择房间</option><option v-for="(r,i) in rooms" :key="r.id" :value="r.id">{{displayRoomName(r,i,roomNames)}}</option></select></label><label v-if="roomNameId">房间名称 <input v-model="roomNameDraft" aria-label="房间名称" maxlength="60" placeholder="留空恢复默认"></label><button type="submit" :disabled="!roomNameId">保存房间名称</button></form>
  </div><div class="tool-section" :class="{'section-inactive':compactTools&&toolGroup!=='furnish'}" data-tool-group="furnish">
  <FurnitureShelf :items="resources" :selected="furnitureId" :loading="furnitureLoading" :error="furnitureError" :sets="sets" :set-id="setId" :set-loading="setLoading" :set-error="setError" @select="chooseFurniture" @dragstart="beginShelfDrag" @dragend="endShelfDrag" @retry="fetchFurniture" @select-set="selectSet" @retry-sets="fetchSets"/>
  
  
  
    </div></div><div class="plan-toolbar template-toolbar furniture-actions"><label class="thickness-control">墙厚 <input aria-label="新建墙体厚度" v-model.number="thickness" type="number" min="5" max="60" step="1" @change="thickness=Math.max(5,Math.min(60,Number(thickness)||12))"> cm</label><div class="dock-stats"><span data-testid="room-summary">房间 {{rooms.length}} · {{totalArea.toFixed(2)}} m²</span><span>墙段 {{walls.length}}</span></div><button class="render-launch" :disabled="!walls.length&&!furniture.length" @click="renderOpen=true"><UiIcon name="plan" :size="16"/>3D渲染</button><button v-if="tool==='furniture'" @click="rotatePlacement()">旋转 {{placementRotation}}°</button><template v-if="activeSet&&tool==='set'"><label>套装角度 <input v-model.number="setAngle" type="number" @change="setAngle=Number.isFinite(Number(setAngle))?Number(setAngle)%360:0">°</label><button @click="setTool('set')">放置套装</button></template></div></div>
  </aside>
<Teleport to="body"><div v-if="showBackground" ref="backgroundPopup" class="background-popover" role="dialog" aria-label="画布背景设置" :style="{left:backgroundPos.left+'px',top:backgroundPos.top+'px'}"><div class="background-heading"><strong>画布背景</strong><button aria-label="关闭背景设置" @click="showBackground=false">×</button></div><div class="background-fields"><label>背景颜色 <input aria-label="背景颜色" type="color" :value="canvasBackground.color" @change="backgroundColor"></label><label>背景样式 <select aria-label="背景样式" :value="canvasBackground.pattern" @change="backgroundPattern"><option value="grid">网格</option><option value="dots">点阵</option><option value="plain">纯色</option></select></label><button @click="setBackground({color:'#f7f7f9',pattern:'grid'})">恢复默认背景</button></div></div></Teleport>
<CanvasContextMenu v-if="contextMenu" :x="contextMenu.x" :y="contextMenu.y" :title="contextMenu.title" :actions="contextActions" @close="closeContext" @action="contextAction"/>
<RenderDialog v-if="renderOpen" :plan="{walls,openings,furniture,roomNames}" @close="renderOpen=false"/></div></template>
<style scoped>
.workspace-v3{display:grid;grid-template-columns:248px minmax(0,1fr) 268px;grid-template-rows:52px minmax(0,1fr);width:100%;height:100%;min-width:0;min-height:0;gap:0;background:#fff;overflow:hidden}
.workspace-toolbar{grid-column:1/-1;display:flex;align-items:center;gap:10px;min-width:0;padding:0 12px;border-bottom:1px solid var(--line);background:#fff;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}.workspace-toolbar::-webkit-scrollbar{display:none}
.workspace-toolbar :deep(.compact-title){flex:0 1 250px;min-width:150px;max-width:270px;height:auto;padding:0 10px 0 0;border:0;border-right:1px solid var(--line);gap:7px;align-self:stretch}.workspace-toolbar :deep(.compact-title h1){font-size:15px}.workspace-toolbar :deep(.compact-title>a){font-size:12px}.workspace-toolbar :deep(.compact-title .editor-save){font-size:11px;max-width:88px;overflow:hidden;text-overflow:ellipsis}
.workspace-toolstrip,.workspace-options{display:flex;align-items:center;gap:4px;flex:none;white-space:nowrap}.workspace-options{margin-left:auto;gap:12px;padding-left:10px;border-left:1px solid var(--line)}
.plan-toolbar button,.zoom-panel button,.tool-tabs button{display:inline-flex;align-items:center;justify-content:center;gap:5px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--ink);padding:7px 9px;min-height:34px;font-size:13px;white-space:nowrap;transition:background var(--motion-fast),color var(--motion-fast)}
.plan-toolbar button:hover:not(:disabled),.zoom-panel button:hover,.tool-tabs button:hover{background:#f1f4f9}.plan-toolbar button[aria-pressed=true]{background:var(--accent-soft);color:var(--accent);border-color:#cbdff9}.tool-separator{width:1px;height:24px;background:var(--line);margin:0 3px}.snap-toggle{display:flex;align-items:center;gap:5px;font-size:12px;white-space:nowrap}.snap-toggle input{appearance:none;display:inline-grid;place-content:center;width:17px;height:17px;flex:none;border:1px solid #b9b9c0;border-radius:50%;background:white;cursor:pointer;margin:0}.snap-toggle input:checked{background:#0071e3;border-color:#0071e3}.snap-toggle input:checked::after{content:'';width:7px;height:4px;border-left:2px solid white;border-bottom:2px solid white;transform:rotate(-45deg) translateY(-1px)}
.workspace-tools,.workspace-inspector{min-width:0;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;padding:14px 12px;display:flex;flex-direction:column;gap:12px;background:#fff}.workspace-tools{border-right:1px solid var(--line)}.workspace-inspector{border-left:1px solid var(--line)}.workspace-panel-title{font-size:15px;font-weight:600;padding:0 2px;color:var(--ink)}
.tool-tabs{display:flex;flex-direction:column;gap:6px;position:sticky;top:-14px;z-index:2;background:white;padding:5px 0 9px;border-bottom:1px solid var(--line)}.tool-tab-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;background:#f3f3f5;border-radius:10px;padding:3px}.tool-tabs button{font-size:12px;white-space:normal;line-height:1.3;padding:6px 3px;min-height:36px}.tool-tabs button[aria-pressed=true]{background:#fff;color:var(--accent);font-weight:600;box-shadow:0 1px 3px #00000012}.tool-compact-toggle,.mobile-tools-toggle{display:none!important}.tool-groups,.tool-section{display:flex;flex-direction:column;gap:10px;min-width:0;max-width:100%}.tool-section.section-inactive{display:none}.template-toolbar{display:grid;gap:8px;align-items:stretch;min-width:0;border:0;border-top:1px solid var(--line);padding:12px 0 0;background:transparent}.template-toolbar label{display:grid;gap:5px;font-size:12px;color:var(--muted);min-width:0;max-width:100%}.template-toolbar input:not([type=color]),.template-toolbar select{width:100%;max-width:100%;min-height:36px;padding:7px 9px;font-size:13px}.template-toolbar button{border:1px solid var(--line);background:white}.furniture-actions{display:flex;flex-wrap:wrap;gap:6px}.furniture-actions button{flex:1;min-width:0}
.workspace-canvas{display:flex;flex-direction:column;min-width:0;min-height:0;background:#f5f5f7;overflow:hidden}.plan-viewport{position:relative;flex:1;min-width:0;min-height:0;overflow:hidden;background:#f7f7f9}.drawing-canvas{display:block;width:100%;height:100%;min-height:0;touch-action:none;user-select:none}.tool-wall,.tool-template,.tool-opening,.tool-furniture,.tool-set{cursor:crosshair}.tool-select{cursor:default}.tool-pan{cursor:grab}.tool-pan:active{cursor:grabbing}.room-label{fill:#0066cc;paint-order:stroke;stroke:#f7f7f9;stroke-width:1.5px;stroke-linejoin:round}.snap-guide{stroke:#0071e3;stroke-dasharray:5 3;stroke-width:1}.canvas-hint{position:absolute;top:12px;left:12px;pointer-events:none;font-size:13px;background:#fff;color:var(--muted);border:1px solid var(--line);padding:8px 12px;border-radius:8px}
.zoom-panel{position:absolute;bottom:14px;right:14px;display:flex;align-items:center;gap:4px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:4px;box-shadow:0 4px 18px #00000009;font-size:13px;font-variant-numeric:tabular-nums}.zoom-panel button{min-width:36px;padding:7px}.plan-status{flex:none;display:flex;align-items:center;gap:12px;height:32px;min-height:32px;padding:4px 12px;background:white;border-top:1px solid var(--line);color:var(--muted);font-size:12px;overflow:hidden}.plan-status>span{white-space:nowrap}.plan-status>span:first-child{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}.collision-note{color:var(--danger);font-weight:600}.wall-properties{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;min-width:0;border-bottom:1px solid var(--line);padding:0 0 12px;font-size:13px}.wall-properties strong,.wall-properties label,.wall-properties>span,.wall-properties>button:last-child{grid-column:1/-1}.wall-properties strong{font-size:14px}.wall-properties label{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:6px}.wall-properties input:not([type=range]){width:72px;min-height:34px;padding:6px}.wall-properties input[type=range]{width:100%;min-width:0}.wall-properties .button{min-height:34px;font-size:12px;padding:6px 8px;border-radius:8px}
@media(min-width:901px) and (max-width:1200px){.workspace-v3{grid-template-columns:220px minmax(0,1fr) 232px}.workspace-toolbar{gap:5px;padding:0 8px}.workspace-toolbar :deep(.compact-title){min-width:145px;max-width:210px}.workspace-toolbar :deep(.compact-title .editor-save){display:none}.workspace-toolstrip button{padding:6px}.workspace-options{gap:8px}}
@media(max-width:900px){.workspace-v3{display:flex;flex-direction:column;height:auto;overflow:visible;gap:0}.workspace-toolbar{width:100%;min-height:48px;flex-wrap:wrap;overflow:visible;gap:4px;padding:8px}.workspace-toolbar :deep(.compact-title){flex:1 1 100%;max-width:none;border:0;padding:4px 0 8px}.workspace-toolstrip,.workspace-options{flex:1 1 100%;overflow-x:auto;scrollbar-width:thin;padding:0 0 5px;border:0}.workspace-options{justify-content:flex-start}.workspace-tools,.workspace-inspector{overflow:visible;padding:12px;border:0;border-bottom:1px solid var(--line)}.tool-tabs{position:static;display:flex;flex-direction:row;flex-wrap:wrap;align-items:center}.tool-tab-list{flex:1}.mobile-tools-toggle{display:inline-flex!important;min-height:44px!important}.tool-groups:not(.mobile-open){display:none}.tool-section.section-inactive{display:none}.workspace-canvas .plan-viewport{flex:none;height:clamp(350px,55dvh,600px);min-height:350px}.workspace-canvas .drawing-canvas{min-height:350px}.plan-toolbar button,.zoom-panel button,.wall-properties .button{min-height:44px}.zoom-panel{bottom:8px;right:8px}.wall-properties{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:901px){.workspace-v3{--left-panel:248px;--right-panel:268px;grid-template-columns:var(--left-panel) minmax(0,1fr) var(--right-panel);grid-template-rows:52px minmax(0,1fr)}.workspace-toolbar{display:grid;grid-template-columns:var(--left-panel) minmax(0,1fr) var(--right-panel);padding:0;gap:0;overflow:hidden;align-items:stretch}.workspace-toolbar :deep(.compact-title){width:100%;min-width:0;max-width:none;height:100%;padding:0 12px;border-right:1px solid var(--line)}.workspace-toolstrip{min-width:0;overflow-x:auto;overflow-y:hidden;padding:0 8px;scrollbar-width:none}.workspace-options{min-width:0;margin:0;padding:0 8px;gap:6px;justify-content:center;border-left:1px solid var(--line)}.workspace-options .snap-toggle{font-size:12px}.workspace-tools,.workspace-inspector,.workspace-canvas{grid-row:2;align-self:stretch}.workspace-tools{grid-column:1}.workspace-canvas{grid-column:2}.workspace-inspector{grid-column:3}}@media(min-width:901px) and (max-width:1200px){.workspace-v3{--left-panel:220px;--right-panel:232px}.workspace-options{gap:4px;padding-inline:4px}.workspace-options .snap-toggle{font-size:11px}.workspace-options .snap-toggle input{width:14px;height:14px}}

/* Property-first layout: inspector spans the full left rail, asset dock below the canvas. */
@media(min-width:901px){
.workspace-v4{--inspector-width:264px;--dock-height:clamp(216px,29dvh,264px);grid-template-columns:var(--inspector-width) minmax(0,1fr);grid-template-rows:52px minmax(0,1fr) var(--dock-height)}
.workspace-v4 .workspace-toolbar{grid-template-columns:var(--inspector-width) minmax(0,1fr) auto}
.workspace-v4 .workspace-inspector{grid-column:1;grid-row:2/4;border-left:0;border-right:1px solid var(--line);padding:14px 12px}
.workspace-v4 .workspace-canvas{grid-column:2;grid-row:2}
.workspace-v4 .workspace-tools{grid-column:2;grid-row:3;border:0;border-top:1px solid var(--line);padding:0 12px 8px;gap:5px;overflow-y:auto}
.workspace-v4 .tool-tabs{flex-direction:row;align-items:center;position:sticky;top:0;padding:5px 0;background:white;border-bottom:1px solid var(--line)}
.workspace-v4 .tool-tab-list{display:flex;width:max-content;max-width:100%;gap:3px;padding:3px;border-radius:999px}.workspace-v4 .tool-tab-list button{padding:5px 16px;min-height:28px;border-radius:999px}
.workspace-v4 .tool-section{flex-direction:row;align-items:flex-start;gap:12px}.workspace-v4 .tool-section.section-inactive{display:none}
.workspace-v4 .tool-section[data-tool-group=furnish]{display:grid;grid-template-columns:minmax(0,1fr) 150px;align-items:start;column-gap:10px;row-gap:5px}
.workspace-v4 .tool-section[data-tool-group=furnish].section-inactive{display:none}
.workspace-v4 .tool-section[data-tool-group=furnish]>.furniture-shelf{grid-row:1/4;grid-column:1}
.workspace-v4 .tool-section[data-tool-group=furnish]>.furniture-actions{grid-column:2;grid-row:1;display:grid;padding:0;border:0;gap:4px}
.workspace-v4 .tool-section[data-tool-group=furnish]>.template-toolbar:not(.furniture-actions){grid-column:2;gap:5px;padding:6px 0 0}
.workspace-v4 .tool-section[data-tool-group=structure]>.template-toolbar,.workspace-v4 .tool-section[data-tool-group=layout]>.template-toolbar{flex:1;min-width:0;max-width:none;border:0;padding:2px 0;display:flex;flex-wrap:wrap;align-items:end;gap:8px}
.workspace-v4 .tool-section[data-tool-group=structure] label,.workspace-v4 .tool-section[data-tool-group=layout] label{flex:1;min-width:100px}
.workspace-v4 .workspace-options{padding:0 10px;gap:8px}
.workspace-v4 .workspace-inspector .wall-properties{padding-bottom:14px}
}
@media(min-width:901px) and (max-width:1100px){.workspace-v4{--inspector-width:224px}.workspace-v4 .workspace-options{gap:4px;padding:0 4px}.workspace-v4 .tool-section[data-tool-group=furnish]{grid-template-columns:minmax(0,1fr) 126px}}
@media(max-width:900px){.workspace-v4 .workspace-inspector{order:1;padding:8px 12px}.workspace-v4 .workspace-toolbar{order:0}.workspace-v4 .workspace-canvas{order:2}.workspace-v4 .workspace-tools{order:3;border-top:1px solid var(--line)}.workspace-v4 .tool-tab-list{border-radius:999px}.workspace-v4 .tool-tab-list button{border-radius:999px}.workspace-v4 .workspace-inspector>.workspace-panel-title{font-size:14px}.workspace-v4 .workspace-inspector .wall-properties{grid-template-columns:repeat(2,minmax(0,1fr))}.workspace-v4 .workspace-inspector .wall-properties label{grid-column:auto}.workspace-v4 .workspace-inspector .wall-properties strong{grid-column:1/-1}}

.workspace-v4 .tool-tab-list{display:grid;gap:0;padding:4px;width:min(390px,100%)}.workspace-v4 .tool-tab-list :deep(button){border-radius:999px;padding:5px 9px;background:transparent!important;border:0;box-shadow:none;min-height:30px;font-weight:500}.workspace-v4 .tool-tab-list :deep(button[aria-pressed=true]){color:var(--accent);background:transparent!important;box-shadow:none}.workspace-v4 .tool-section:not(.section-inactive){animation:dock-arrive .22s var(--motion-ease) both}@keyframes dock-arrive{from{opacity:.65}to{opacity:1}}
@media(min-width:901px){.workspace-v4 .workspace-tools{overflow:hidden}.workspace-v4 .tool-tabs{flex:none;position:static}.workspace-v4 .tool-groups{flex:1;min-height:0;overflow:hidden}.workspace-v4 .tool-section{height:100%;min-height:0;overflow-y:auto;overscroll-behavior:contain}.workspace-v4 .tool-section[data-tool-group=furnish]:not(.section-inactive){display:grid;grid-template-columns:minmax(0,1fr) 150px;grid-template-rows:auto minmax(0,1fr);overflow:hidden}.workspace-v4 .tool-section[data-tool-group=furnish]>.furniture-shelf{grid-row:1/-1;min-height:0}.workspace-v4 .tool-section[data-tool-group=furnish]>.template-toolbar:not(.furniture-actions){min-height:0;max-height:100%;overflow-y:auto}.workspace-v4 .tool-section[data-tool-group=furnish]:has(form){overflow-y:auto;grid-template-rows:auto auto auto}.workspace-v4 .tool-section[data-tool-group=furnish]:has(form)>.furniture-shelf{grid-row:1/4;min-height:180px}}
@media(max-width:900px){.workspace-v4 .tool-tab-list{flex:1;min-width:0}.workspace-v4 .tool-tab-list :deep(button){min-height:44px;font-size:12px}}
@media(prefers-reduced-motion:reduce){.workspace-v4 .tool-section:not(.section-inactive){animation:none}}

.workspace-v4 .tool-tab-list{width:min(300px,100%);grid-template-columns:repeat(2,minmax(0,1fr))}
.mode-tabs{flex:none;width:max-content;min-width:0;grid-auto-columns:max-content}.workspace-toolstrip .mode-tabs :deep(button){background:transparent!important;border:0;box-shadow:none;border-radius:999px;padding:6px 9px;min-height:30px;font-size:12px;gap:4px}.workspace-toolstrip .mode-tabs :deep(button[aria-pressed=true]){color:var(--accent)}.workspace-toolstrip>button[aria-expanded=true]{background:#eaeaf0;border-color:transparent}.mode-tabs :deep(svg){width:15px;height:15px}.workspace-toolstrip .mode-tabs :deep(.liquid-pill){background:white}
.workspace-v4 .furniture-actions .thickness-control{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:4px}.workspace-v4 .furniture-actions .thickness-control input{width:100%;min-height:29px;padding:4px 8px}
.background-popover{position:fixed;z-index:1100;width:min(280px,calc(100vw - 16px));padding:14px;border-radius:20px;background:#fff;border:1px solid var(--line);box-shadow:0 12px 36px #0002;animation:background-in .18s var(--motion-ease) both;transform-origin:top center}.background-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-size:14px}.background-heading button{border:0;border-radius:50%;width:28px;height:28px;background:#f5f5f7;font-size:19px}.background-fields{display:grid;gap:10px}.background-fields label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}.background-fields select{flex:1;min-height:34px}.background-fields input[type=color]{width:48px;height:32px;border:0;background:none}.background-fields button{background:#f5f5f7;border:1px solid var(--line);min-height:34px;padding:6px;border-radius:999px}@keyframes background-in{from{opacity:0;transform:translateY(-5px) scale(.98)}to{opacity:1;transform:none}}
.workspace-v4 .tool-section[data-tool-group=structure]:not(.section-inactive){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:start}.workspace-v4 .tool-section[data-tool-group=structure]>.structure-card{display:grid;grid-template-columns:minmax(0,1fr);padding:10px 12px;gap:6px;background:#f7f7f9;border:1px solid #e8e8ec;border-radius:16px;align-content:start;align-items:center}.structure-card strong{display:flex;gap:6px;align-items:center;font-size:13px;color:var(--ink)}.workspace-v4 .structure-card label{min-width:0;display:grid;gap:4px}.workspace-v4 .structure-card button{border-radius:999px;min-height:31px;padding:4px 10px}
@media(max-width:900px){.workspace-v4 .tool-section[data-tool-group=structure]:not(.section-inactive){grid-template-columns:1fr}.workspace-v4 .structure-card button{min-height:44px}.mode-tabs{max-width:none}.workspace-toolstrip .mode-tabs :deep(button){min-height:40px}}
@media(prefers-reduced-motion:reduce){.background-popover{animation:none}}

/* A compact property form, not three tall cards in a small scroll container. */
.workspace-v4 .tool-section[data-tool-group=structure]:not(.section-inactive){overflow:visible;align-items:stretch;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.workspace-v4 .tool-section[data-tool-group=structure]>.structure-card{min-width:0;min-height:0;height:100%;align-content:start;grid-template-columns:minmax(0,1fr);gap:5px;padding:8px 10px}
.workspace-v4 .structure-card strong{min-height:18px;font-size:13px;margin-bottom:1px}
.workspace-v4 .tool-section[data-tool-group=structure] .structure-card label{grid-template-columns:64px minmax(0,1fr);gap:5px;align-items:center;min-width:0;font-size:12px}
.workspace-v4 .structure-card select,.workspace-v4 .structure-card input:not([type=color]){height:28px;min-height:28px;padding:4px 9px;font-size:12px;line-height:18px;width:100%}
.workspace-v4 .structure-card .structure-unit{display:flex;align-items:center;gap:4px;min-width:0}
.workspace-v4 .structure-card .structure-unit input{flex:1;min-width:0}
.workspace-v4 .structure-card button{min-height:28px;height:28px;padding:3px 8px;line-height:18px;font-size:12px}
.workspace-v4 .structure-card [role=alert]{font-size:11px;line-height:1.2}
.zoom-panel{border-radius:999px;gap:3px;padding:4px;isolation:isolate;overflow:hidden;box-shadow:0 4px 16px #0000000d}
.zoom-panel button{border-radius:999px;border-color:transparent!important;background:transparent;transition:background .15s,box-shadow .15s,transform .15s}
.zoom-panel button:hover,.zoom-panel button:focus-visible{background:#eeeef1;box-shadow:inset 0 1px 4px #00000008;outline:none}
.zoom-panel button:active{background:#e4e4e8;transform:scale(.97)}
.plan-toolbar button[aria-pressed=true]:not(:disabled){border-color:transparent;background:#ebebef;color:var(--accent);box-shadow:0 1px 4px #0000000b}
@media(min-width:901px){.workspace-v4 .tool-section[data-tool-group=structure]:not(.section-inactive){height:100%;min-height:0;overflow:hidden}.workspace-v4 .tool-section[data-tool-group=structure]>.structure-card{overflow:visible}}
@media(min-width:901px) and (max-width:1100px){.workspace-v4 .tool-section[data-tool-group=structure]>.structure-card{padding:6px;gap:4px}.workspace-v4 .tool-section[data-tool-group=structure] .structure-card label{grid-template-columns:54px minmax(0,1fr);font-size:11px}}
@media(max-width:900px){.workspace-v4 .tool-section[data-tool-group=structure]:not(.section-inactive){grid-template-columns:1fr;height:auto}.workspace-v4 .tool-section[data-tool-group=structure]>.structure-card{height:auto;padding:10px;gap:7px}.workspace-v4 .structure-card select,.workspace-v4 .structure-card input:not([type=color]),.workspace-v4 .structure-card button{min-height:40px;height:40px;font-size:14px}.workspace-v4 .tool-section[data-tool-group=structure] .structure-card label{grid-template-columns:85px minmax(0,1fr);font-size:13px}}

.workspace-v4 .tool-tabs{justify-content:space-between}.dock-toggle{border:0;background:#f5f5f7!important;border-radius:999px;padding:4px 12px!important;min-height:30px!important;margin-left:auto;white-space:nowrap!important}.dock-toggle:hover{box-shadow:0 2px 9px #00000012}
@media(min-width:901px){.workspace-v4.dock-collapsed{--dock-height:44px}.workspace-v4.dock-collapsed .workspace-tools{padding-bottom:0}.workspace-v4 .tool-section[data-tool-group=furnish]:not(.section-inactive){grid-template-columns:minmax(0,1fr) 142px}.workspace-v4 .tool-section[data-tool-group=furnish]>.furniture-actions{grid-row:1/-1;align-content:start}}
@media(max-width:900px){.dock-toggle{min-height:40px!important}}

.resize-handle{cursor:crosshair;pointer-events:all}.rotate-handle{cursor:grab;pointer-events:all}.rotate-handle:active{cursor:grabbing}.resize-handle:hover,.rotate-handle:hover{fill:#dedee4}
.workspace-v4 .structure-card:has(.room-select-legacy){grid-template-rows:auto auto auto auto;gap:4px}
.workspace-v4 .structure-card .room-naming-title{display:flex;align-items:center;gap:4px;min-width:0;white-space:nowrap}.workspace-v4 .room-naming-title button{margin-left:auto;height:24px;min-height:24px;padding:2px 5px;font-size:10px}.workspace-v4 .structure-card:has(.room-select-legacy){grid-template-rows:auto auto auto auto;gap:4px}@media(max-width:900px){.workspace-v4 .room-naming-title button{min-height:40px;font-size:12px}}

.workspace-v4 .workspace-tools{position:relative;overflow:visible;padding:0;background:#fff;gap:0}
.workspace-v4 .dock-notch{position:absolute;z-index:5;left:50%;top:-13px;transform:translateX(-50%);width:78px;height:15px;border:1px solid var(--line);border-bottom:0;border-radius:13px 13px 0 0;display:grid;place-items:center;background:#fff;color:#777780;padding:0;cursor:pointer;min-height:0;box-shadow:0 -3px 10px #00000008}
.dock-notch svg{transition:transform .24s ease}.dock-collapsed .dock-notch svg{transform:rotate(180deg)}.dock-notch:hover{background:#f5f5f7}
.dock-inner{display:grid;grid-template-columns:minmax(0,1fr) 142px;grid-template-rows:auto minmax(0,1fr);gap:4px 10px;padding:0 12px 8px;min-height:0;overflow:hidden;height:100%;opacity:1;transition:opacity .18s ease}
.dock-inner>.tool-tabs{grid-column:1/-1;grid-row:1}.dock-inner>.tool-groups{grid-column:1;grid-row:2}.dock-inner>.furniture-actions{grid-column:2;grid-row:2;align-content:start;display:grid;border:0;padding:3px 0 0;gap:8px}
.dock-inner>.furniture-actions .thickness-control{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px;align-items:center}.dock-inner>.furniture-actions .thickness-control input{width:100%;min-height:30px;padding:4px 8px}
.dock-stats{display:grid;gap:5px;border-top:1px solid var(--line);padding:8px 0;color:var(--muted);font-size:11px;line-height:1.5;font-variant-numeric:tabular-nums}
.canvas-warning,.canvas-mode-hint{position:absolute;z-index:3;top:8px;right:12px;padding:6px 10px;border-radius:999px;background:#fff;box-shadow:0 2px 9px #0001;font-size:12px;pointer-events:none}.canvas-warning{color:var(--danger)}.canvas-mode-hint{left:12px;right:auto;color:var(--muted)}
.workspace-v4 .workspace-canvas{position:relative}
@media(min-width:901px){.workspace-v4{--dock-height:clamp(216px,29dvh,264px);grid-template-rows:52px minmax(0,1fr) var(--dock-height);transition:grid-template-rows 260ms cubic-bezier(.22,.61,.36,1)}.workspace-v4.dock-collapsed{--dock-height:0px;grid-template-rows:52px minmax(0,1fr) 0px}.workspace-v4.dock-collapsed .workspace-tools{border-top:0}.workspace-v4 .tool-section[data-tool-group=furnish]:not(.section-inactive){grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}.workspace-v4 .tool-section[data-tool-group=furnish]>.furniture-shelf{grid-column:1;grid-row:1}.workspace-v4 .dock-inner>.tool-groups{overflow:hidden}.workspace-v4.dock-collapsed .dock-inner{opacity:0;pointer-events:none;visibility:hidden;transition:opacity .18s,visibility 0s .26s}.workspace-v4 .tool-section[data-tool-group=structure]>.structure-card{padding:6px;gap:4px}.workspace-v4 .structure-card label{min-width:0!important}}
@media(max-width:900px){.workspace-v4 .workspace-tools{padding:0}.dock-inner{display:grid;grid-template-columns:1fr;grid-template-rows:auto auto auto;max-height:900px;transition:max-height .28s ease,opacity .18s ease}.dock-inner>.furniture-actions{grid-row:3;grid-column:1}.dock-inner>.tool-groups{grid-column:1;grid-row:2}.dock-collapsed .dock-inner{max-height:0;opacity:0;padding:0;visibility:hidden;transition:max-height .28s,opacity .18s,visibility 0s .28s}.dock-notch{min-height:0}}
@media(prefers-reduced-motion:reduce){.workspace-v4,.dock-inner,.dock-notch svg{transition:none!important}}

@media(min-width:901px){.workspace-v4{grid-template-rows:52px minmax(0,1fr) var(--dock-expanded-px,264px)}.workspace-v4.dock-collapsed{grid-template-rows:52px minmax(0,1fr) 0px}.workspace-v4 .workspace-tools{min-height:0;clip-path:inset(-24px 0 0)}.dock-inner{min-height:0;flex:none;height:calc(var(--dock-expanded-px) - 1px)}.workspace-v4 .dock-inner>.tool-groups{min-height:0}.workspace-v4 .tool-section[data-tool-group=structure]:not(.section-inactive){grid-template-columns:repeat(3,minmax(0,1fr))}.workspace-v4 .room-naming-title{flex-wrap:wrap;white-space:normal}.workspace-v4 .room-naming-title button{margin-left:0}.workspace-v4 .structure-card .room-naming-title{font-size:12px}}
@media(max-width:900px){.dock-collapsed .dock-inner{pointer-events:none}.workspace-v4 .workspace-tools{min-height:0}}
.room-fill{transition:fill 100ms ease,stroke 100ms ease}.drawing-canvas:has([data-room-hover=true]){cursor:crosshair}
.workspace-v4 .render-launch{border:0;background:#f0f0f3;border-radius:999px;min-height:32px;font-size:12px;padding:5px 9px;font-weight:600}.workspace-v4 .render-launch:hover:not(:disabled){background:white;box-shadow:0 2px 10px #0002}
</style>
