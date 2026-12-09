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
export function makeRoomAccess(room:Room,sides:RoomSide[],ports:RoomPort[]){
 const envelopes=sides.map(({wall})=>wallBox(wall))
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
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const p={x:x0+(i+.5)*step,y:y0+(j+.5)*step},k=j*nx+i
  if(!pointInRoom(p,room)||sides.some(({wall:w})=>distance(p,projectPoint(p,w.start,w.end).point)<routeRadius+w.thickness/2))continue
  cells[k]=p
  landings.forEach((c,n)=>{if(distance(p,c)<step*1.6)seeds[n].push(k)})
 }
 function fits(f:FurniturePlacement,existing:readonly FurniturePlacement[]){
  return pointInRoom(f.position,room)&&corners(f).every(p=>pointInRoom(p,room))&&
   !envelopes.some(w=>overlaps(w,f))&&!zones.some(z=>overlaps(z,f))&&!existing.some(a=>overlaps({...f,width:f.width+2,depth:f.depth+2},a))
 }
 function accessible(items:readonly FurniturePlacement[]){
  if(!seeds.length)return false
  const free=new Uint8Array(cells.length)
  for(let k=0;k<cells.length;k++){const p=cells[k];if(p&&!items.some(f=>{
   const q=local(p,f);return Math.abs(q.x)<f.width/2+routeRadius&&Math.abs(q.y)<f.depth/2+routeRadius
  }))free[k]=1}
  const start=seeds[0].find(k=>free[k]);if(start===undefined)return false
  const queue=[start],reached=new Set<number>();free[start]=2
  function visit(k:number){if(free[k]===1){free[k]=2;queue.push(k)}}
  for(let i=0;i<queue.length;i++){
   const k=queue[i],p=cells[k]!
   if(k%nx>0)visit(k-1);if(k%nx<nx-1)visit(k+1);if(k>=nx)visit(k-nx);if(k<(ny-1)*nx)visit(k+nx)
   items.forEach((f,index)=>{if(!reached.has(index)&&reachableFace(local(p,f),f))reached.add(index)})
  }
  return seeds.every(group=>group.some(k=>free[k]===2))&&reached.size===items.length
 }
 return {fits,accessible}
}

