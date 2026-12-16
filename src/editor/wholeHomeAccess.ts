import type {FurniturePlacement, Opening, Point, Wall} from '../models/project'
import {distance,pointInRoom,projectPoint,type Room} from './geometry'
import {openingCenter,wallAngle} from './openings'
import {corners,overlaps} from './spatialAnalysis'

export type RoomSide = {wall:Wall;side:1|-1}
export type RoomPort = RoomSide & {opening:Opening}
export const isPassage=(kind:Opening['kind'])=>['swing','double','sliding','opening'].includes(kind)
export function normal(w:Wall){
 const n=distance(w.start,w.end)
 return {x:(w.start.y-w.end.y)/n,y:(w.end.x-w.start.x)/n}
}
function wallBox(w:Wall){return {position:{x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2},width:distance(w.start,w.end),depth:w.thickness,rotation:wallAngle(w)}}
function insideFrom(port:RoomPort,depth:number){
 const c=openingCenter(port.wall,port.opening),n=normal(port.wall)
 return {x:c.x+n.x*port.side*depth,y:c.y+n.y*port.side*depth}
}
// A conservative clear width for a single person inside a furnished concept plan.
// Not an accessibility, egress, construction or building-code calculation.
export const routeRadius=30
const step=10
function local(p:Point,f:FurniturePlacement){
 const x=p.x-f.position.x,y=p.y-f.position.y
 // Template furniture is cardinal; branches avoid trigonometry in each flood-fill cell.
 switch(((f.rotation%360)+360)%360){
  case 0:return {x,y};case 90:return {x:y,y:-x};case 180:return {x:-x,y:-y};default:return {x:-y,y:x}
 }
}
function reachableFace(q:Point,f:FurniturePlacement){
 const hx=f.width/2,hy=f.depth/2,band=routeRadius+step*1.6
 const front=Math.abs(q.x)<hx*.85&&q.y>=hy&&q.y<=hy+band
 const back=Math.abs(q.x)<hx*.85&&q.y<=-hy&&q.y>=-hy-band
 const side=Math.abs(q.y)<hy*.85&&Math.abs(q.x)>=hx&&Math.abs(q.x)<=hx+band
 const shape=f.resource?.shape
 if(shape&&['counter','stove','fridge','toilet','washer','sink','desk','wardrobe','cabinet','tv'].includes(shape))return front
 if(shape==='bed'||shape==='singlebed')return side||front
 return side||front||back
}
export function makeRoomAccess(room:Room,sides:RoomSide[],ports:RoomPort[],windows:RoomPort[]=[]){
 const envelopes=sides.map(({wall})=>wallBox(wall))
 // Inspect a narrow strip in front of each exterior window, independently
 // of passage zones: low pieces can sit below a sill; tall ones cannot.
 const glazing=windows.map(p=>({
  position:insideFrom(p,17), width:p.opening.width+4, depth:34,
  rotation:wallAngle(p.wall), floor:p.opening.kind==='floorWindow'
 }))
 const tall=new Set(['wardrobe','bookshelf','fridge','tv'])
 function blocksWindow(f:FurniturePlacement) {
  if(!glazing.length)return false
  const shape=f.resource?.shape??''
  const bed=shape==='bed'||shape==='singlebed'
  return glazing.some(w=>(w.floor||tall.has(shape)||(bed&&Math.abs(Math.sin((f.rotation-w.rotation)*Math.PI/180))<.01))&&overlaps(w,f))
 }
 const zones=ports.map(p=>{
  const o=p.opening,into=p.side===o.side
  const leaf=!into?0:o.kind==='swing'?o.width:o.kind==='double'?o.width/2:0
  const depth=Math.max(68,leaf+4)
  return {position:insideFrom(p,depth/2),width:o.width+6,depth,rotation:wallAngle(p.wall)}
 })
 const xs=room.points.map(p=>p.x),ys=room.points.map(p=>p.y)
 const x0=Math.min(...xs),y0=Math.min(...ys),nx=Math.ceil((Math.max(...xs)-x0)/step),ny=Math.ceil((Math.max(...ys)-y0)/step)
 const cells:(Point|undefined)[]=Array(nx*ny),seeds:number[][]=ports.map(()=>[])
 const landings=ports.map(p=>insideFrom(p,p.wall.thickness/2+routeRadius+step))
 // Axis-aligned walls cover nearly all generated plans. Avoid a projection,
 // multiple point allocations and a square root per sample, including near corners.
 const barriers=sides.map(({wall:w})=>{
  const r=routeRadius+w.thickness/2
  const left=Math.min(w.start.x,w.end.x),right=Math.max(w.start.x,w.end.x)
  const top=Math.min(w.start.y,w.end.y),bottom=Math.max(w.start.y,w.end.y)
  if(left!==right&&top!==bottom)return (p:Point)=>distance(p,projectPoint(p,w.start,w.end).point)<r
  return (p:Point)=>{
   const dx=Math.max(0,left-p.x,p.x-right),dy=Math.max(0,top-p.y,p.y-bottom)
   return dx*dx+dy*dy<r*r
  }
 })
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const p={x:x0+(i+.5)*step,y:y0+(j+.5)*step},k=j*nx+i
  if(!pointInRoom(p,room)||barriers.some(blocked=>blocked(p)))continue
  cells[k]=p
  landings.forEach((c,n)=>{if((p.x-c.x)**2+(p.y-c.y)**2<(step*1.6)**2)seeds[n].push(k)})
 }
 function fits(f:FurniturePlacement,existing:readonly FurniturePlacement[]){
  return !blocksWindow(f)&&pointInRoom(f.position,room)&&corners(f).every(p=>pointInRoom(p,room))&&
   !envelopes.some(w=>overlaps(w,f))&&!zones.some(z=>overlaps(z,f))&&!existing.some(a=>overlaps({...f,width:f.width+2,depth:f.depth+2},a))
 }
 const masks=new WeakMap<FurniturePlacement,{state:string;blocked:number[];faces:number[]}>()
 const surface=new Uint8Array(cells.map(p=>p?1:0)),free=new Uint8Array(surface.length),queue=new Int32Array(surface.length)
 function mask(f:FurniturePlacement){
  const state=[f.position.x,f.position.y,f.rotation,f.width,f.depth].join(',')
  const hit=masks.get(f);if(hit?.state===state)return hit
  const reach=Math.max(f.width,f.depth)/2+routeRadius+step*2
  const blocked:number[]=[],faces:number[]=[]
  for(let j=Math.max(0,Math.floor((f.position.y-y0-reach)/step));j<Math.min(ny,Math.ceil((f.position.y-y0+reach)/step));j++)
   for(let i=Math.max(0,Math.floor((f.position.x-x0-reach)/step));i<Math.min(nx,Math.ceil((f.position.x-x0+reach)/step));i++){
    const k=j*nx+i,p=cells[k];if(!p)continue
    const q=local(p,f)
    if(Math.abs(q.x)<f.width/2+routeRadius&&Math.abs(q.y)<f.depth/2+routeRadius)blocked.push(k)
    if(reachableFace(q,f))faces.push(k)
   }
  const m={state,blocked,faces};masks.set(f,m);return m
 }
 function accessible(items:readonly FurniturePlacement[]){
  if(!seeds.length)return false
  free.set(surface)
  const checks=items.map(mask)
  for(const p of checks)for(const k of p.blocked)free[k]=0
  const start=seeds[0].find(k=>free[k]);if(start===undefined)return false
  let end=1;queue[0]=start;free[start]=2
  function visit(k:number){if(free[k]===1){free[k]=2;queue[end++]=k}}
  for(let i=0;i<end;i++){
   const k=queue[i]
   if(k%nx>0)visit(k-1);if(k%nx<nx-1)visit(k+1);if(k>=nx)visit(k-nx);if(k<(ny-1)*nx)visit(k+nx)
  }
  return seeds.every(group=>group.some(k=>free[k]===2))&&checks.every(({faces})=>faces.some(k=>free[k]===2))
 }
 return {fits,accessible}
}

