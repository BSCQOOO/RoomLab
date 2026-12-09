import type {Wall,Point,FurniturePlacement} from '../models/project'
import {detectRooms,pointInRoom,type Room} from './geometry'
import {containsFurniture} from './furniture'
export type RoomNames=Record<string,string>
export function displayRoomName(room:Room,index:number,names?:Readonly<RoomNames>){return names?.[room.id]||'房间 '+(index+1)}
// A furnished drawing should label clear floor rather than the top of a bed.
export function roomLabelAwayFromFurniture(room:Room,furniture:readonly FurniturePlacement[]):Room{
 const nearby=furniture.filter(f=>pointInRoom(f.position,room))
 const clear=(p:Point)=>pointInRoom(p,room)&&!nearby.some(f=>containsFurniture(f,p,24))
 if(clear(room.label))return room
 const xs=room.points.map(p=>p.x),ys=room.points.map(p=>p.y),left=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-left,h=Math.max(...ys)-top
 for(const y of [.5,.35,.65,.78,.22])for(const x of [.5,.35,.65,.78,.22]){
  const p={x:left+w*x,y:top+h*y};if(clear(p))return {...room,label:p}
 }
 return room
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
