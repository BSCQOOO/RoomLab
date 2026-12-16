import type {Wall,Point,FurniturePlacement,Opening} from '../models/project'
import {detectRooms,pointInRoom,type Room} from './geometry'
import {openingCenter} from './openings'
export type RoomNames=Record<string,string>
export function displayRoomName(room:Room,index:number,names?:Readonly<RoomNames>){return names?.[room.id]||'房间 '+(index+1)}
// Score clear space for a two-line label. Point-in-polygon alone can place
// the text on a wall, over a bed, or directly in the arc of an open door.
type Obstacle={x:number;y:number;rx:number;ry:number}
function envelope(x:number,y:number,width:number,depth:number,rotation:number):Obstacle{
 const c=Math.abs(Math.cos(rotation)),s=Math.abs(Math.sin(rotation))
 return {x,y,rx:(width*c+depth*s)/2,ry:(depth*c+width*s)/2}
}
export function layoutRoomLabels(rooms:readonly Room[],walls:readonly Wall[],openings:readonly Opening[],furniture:readonly FurniturePlacement[]){
 const byId=new Map(walls.map(w=>[w.id,w]))
 const obstacles=furniture.filter(f=>!['rug','roundrug','mat'].includes(f.resource?.shape??''))
  .map(f=>envelope(f.position.x,f.position.y,f.width,f.depth,f.rotation*Math.PI/180))
 for(const o of openings){
  const w=byId.get(o.wallId)
  if(!w||o.open<=0||!(o.kind==='swing'||o.kind==='double'))continue
  const p=openingCenter(w,o),angle=Math.atan2(w.end.y-w.start.y,w.end.x-w.start.x)
  const depth=o.width*(o.kind==='double'?.5:1)*Math.sin(o.open*Math.PI/2),shift=o.side*depth/2
  obstacles.push(envelope(p.x-Math.sin(angle)*shift,p.y+Math.cos(angle)*shift,o.width,depth,angle))
 }
 return rooms.map(room=>{
  const xs=room.points.map(p=>p.x),ys=room.points.map(p=>p.y)
  const left=Math.min(...xs),top=Math.min(...ys),right=Math.max(...xs),bottom=Math.max(...ys)
  const cx=(left+right)/2,cy=(top+bottom)/2
  const nearby=obstacles.filter(o=>o.x+o.rx>left&&o.x-o.rx<right&&o.y+o.ry>top&&o.y-o.ry<bottom)
  // Measure in a 2:1 label frame. Use actual segments, including concave
  // corners and holes, rather than the bounding rectangle of the room.
  const edges=[room.points,...room.holes].flatMap(ring=>ring.map((p,i)=>{
   const q=ring[(i+1)%ring.length],dx=q.x-p.x,dy=2*(q.y-p.y)
   return {p,dx,dy,den:dx*dx+dy*dy||1}
  }))
  let best=-Infinity,label=room.label,clearWidth=0
  function consider(p:Point){
   if(!pointInRoom(p,room))return
   let d2=Infinity
   for(const {p:a,dx,dy,den} of edges){
    const x=p.x-a.x,y=2*(p.y-a.y),t=Math.max(0,Math.min(1,(x*dx+y*dy)/den))
    d2=Math.min(d2,(x-t*dx)**2+(y-t*dy)**2)
   }
   let clear=Math.max(0,Math.sqrt(d2)-10)
   for(const o of nearby){
    const x=Math.max(0,Math.abs(p.x-o.x)-o.rx),y=Math.max(0,Math.abs(p.y-o.y)-o.ry)
    clear=Math.min(clear,Math.sqrt(x*x+4*y*y))
   }
   const score=Math.min(clear,110)-Math.hypot(p.x-cx,p.y-cy)*.13
   if(score>best){best=score;label=p;clearWidth=clear*2}
  }
  consider(room.label)
  for(let j=1;j<12;j++)for(let i=1;i<12;i++)consider({x:left+(right-left)*i/12,y:top+(bottom-top)*j/12})
  return {...room,label,clearWidth}
 })
}
// Only preserve a changed room name when the match is one-to-one. Split/merge results remain unnamed.
export function remapRoomNames(oldWalls:readonly Wall[],newWalls:readonly Wall[],names:RoomNames):RoomNames{
 const old=detectRooms(oldWalls),next=detectRooms(newWalls),result:RoomNames={}
 const taken=new Set<string>()
 for(const room of next){if(Object.hasOwn(names,room.id)){result[room.id]=names[room.id];taken.add(room.id)}}
 for(const room of old){
  if(!names[room.id]||taken.has(room.id))continue
  const candidates=next.filter(n=>pointInRoom(room.label,n)||pointInRoom(n.label,room))
  if(candidates.length!==1)continue
  const n=candidates[0];if(taken.has(n.id))continue
  if(old.filter(o=>pointInRoom(o.label,n)||pointInRoom(n.label,o)).length!==1)continue
  result[n.id]=names[room.id];taken.add(n.id)
 }
 return result
}
