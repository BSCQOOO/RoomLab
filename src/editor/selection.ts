import type {Point,Wall,Opening,FurniturePlacement} from '../models/project'
import {canonical,distance,key,normalizeWalls,detectRooms,pointInRoom} from './geometry'
import {corners} from './spatialAnalysis'
import {remapOpenings,validOpening} from './openings'
import {remapRoomNames} from './roomNames'
import type {PlanState} from './history'
export interface Selection {walls:string[];furniture:string[]}
export const emptySelection=():Selection=>({walls:[],furniture:[]})
export function selectionRect(a:Point,b:Point){return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)}}
function within(p:Point,r:ReturnType<typeof selectionRect>){return p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height}
// Full containment avoids accidentally grabbing walls that merely cross the rectangle.
export function selectRegion(walls:readonly Wall[],furniture:readonly FurniturePlacement[],a:Point,b:Point):Selection{
 const r=selectionRect(a,b)
 return {walls:walls.filter(w=>within(w.start,r)&&within(w.end,r)).map(w=>w.id),furniture:furniture.filter(f=>corners(f).every(p=>within(p,r))).map(f=>f.id)}
}
export function selectionBounds(walls:readonly Wall[],furniture:readonly FurniturePlacement[],s:Selection){
 const points=[...walls.filter(w=>s.walls.includes(w.id)).flatMap(w=>[w.start,w.end]),...furniture.filter(f=>s.furniture.includes(f.id)).flatMap(corners)]
 if(!points.length)return undefined
 return selectionRect({x:Math.min(...points.map(p=>p.x)),y:Math.min(...points.map(p=>p.y))},{x:Math.max(...points.map(p=>p.x)),y:Math.max(...points.map(p=>p.y))})
}
export function moveRegion(walls:readonly Wall[],furniture:readonly FurniturePlacement[],s:Selection,delta:Point){
 const vertices=new Set(walls.filter(w=>s.walls.includes(w.id)).flatMap(w=>[key(w.start),key(w.end)]))
 const shift=(p:Point)=>canonical({x:p.x+delta.x,y:p.y+delta.y})
 return {walls:walls.map(w=>({...w,start:vertices.has(key(w.start))?shift(w.start):w.start,end:vertices.has(key(w.end))?shift(w.end):w.end})),furniture:furniture.map(f=>s.furniture.includes(f.id)?{...f,position:shift(f.position)}:f)}
}
// Preserve attached openings, including on stretched adjacent walls. Reject invalid
// intersections rather than silently removing an opening or breaking a room.
export function commitRegion(state:PlanState,s:Selection,delta:Point):PlanState{
 const moved=moveRegion(state.walls,state.furniture,s,delta)
 const openings=state.openings.map(o=>{const a=state.walls.find(w=>w.id===o.wallId)!,b=moved.walls.find(w=>w.id===o.wallId)!;return {...o,offset:o.offset/distance(a.start,a.end)*distance(b.start,b.end)}})
 openings.forEach(o=>validOpening(o,moved.walls,openings))
 const walls=normalizeWalls(moved.walls),nextOpenings=remapOpenings(moved.walls,walls,openings)
 const names=remapRoomNames(state.walls,walls,state.roomNames??{})
 const oldRooms=detectRooms(state.walls),newRooms=detectRooms(walls)
 for(const room of oldRooms){const name=state.roomNames?.[room.id];if(!name||Object.values(names).includes(name))continue
  const all=room.points.every(p=>state.walls.some(w=>s.walls.includes(w.id)&&(key(w.start)===key(p)||key(w.end)===key(p))))
  if(all){const p={x:room.label.x+delta.x,y:room.label.y+delta.y},matches=newRooms.filter(r=>pointInRoom(p,r));if(matches.length===1&&!names[matches[0].id])names[matches[0].id]=name}
 }
 return {walls,openings:nextOpenings,furniture:moved.furniture,roomNames:names}
}
export function snapRegionDelta(walls:readonly Wall[],s:Selection,delta:Point,tolerance:number){
 const selected=walls.filter(w=>s.walls.includes(w.id)).flatMap(w=>[w.start,w.end])
 const keys=new Set(selected.map(key)),others=walls.flatMap(w=>[w.start,w.end]).filter(p=>!keys.has(key(p)))
 let best=tolerance,result=delta
 for(const a of selected)for(const b of others){const d={x:b.x-a.x,y:b.y-a.y},error=distance(d,delta);if(error<best){best=error;result=d}}
 return result
}
export type Handle={x:-1|0|1;y:-1|0|1}
export const resizeHandles:Handle[]=[{x:-1,y:-1},{x:0,y:-1},{x:1,y:-1},{x:1,y:0},{x:1,y:1},{x:0,y:1},{x:-1,y:1},{x:-1,y:0}]
const rotate=(p:Point,a:number)=>({x:p.x*Math.cos(a)-p.y*Math.sin(a),y:p.x*Math.sin(a)+p.y*Math.cos(a)})
export function handlePoint(f:FurniturePlacement,h:Handle,extra=0):Point{
 const p=rotate({x:h.x*(f.width/2+extra),y:h.y*(f.depth/2+extra)},f.rotation*Math.PI/180);return{x:f.position.x+p.x,y:f.position.y+p.y}
}
// Opposite edge stays anchored in the item's local coordinate system.
export function resizeFurniture(f:FurniturePlacement,h:Handle,p:Point):FurniturePlacement{
 const a=f.rotation*Math.PI/180,q=rotate({x:p.x-f.position.x,y:p.y-f.position.y},-a)
 const width=h.x?Math.max(5,Math.min(2000,f.width/2+h.x*q.x)):f.width,depth=h.y?Math.max(5,Math.min(2000,f.depth/2+h.y*q.y)):f.depth
 const d=rotate({x:h.x*(width-f.width)/2,y:h.y*(depth-f.depth)/2},a)
 return {...f,width:Math.round(width*10)/10,depth:Math.round(depth*10)/10,position:canonical({x:f.position.x+d.x,y:f.position.y+d.y})}
}
export function rotateFurniture(f:FurniturePlacement,start:Point,p:Point,snap=true):FurniturePlacement{
 const angle=(q:Point)=>Math.atan2(q.y-f.position.y,q.x-f.position.x)*180/Math.PI
 let rotation=((f.rotation+angle(p)-angle(start))%360+360)%360
 const right=Math.round(rotation/90)*90;if(snap&&Math.abs(right-rotation)<=5)rotation=right%360
 return {...f,rotation:Math.round(rotation*10)/10}
}
