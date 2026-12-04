import type {Wall} from '../models/project'
import {detectRooms,pointInPolygon,type Room} from './geometry'
export type RoomNames=Record<string,string>
export function displayRoomName(room:Room,index:number,names?:Readonly<RoomNames>){return names?.[room.id]||'房间 '+(index+1)}
// Only preserve a changed room name when the match is one-to-one. Split/merge results remain unnamed.
export function remapRoomNames(oldWalls:readonly Wall[],newWalls:readonly Wall[],names:RoomNames):RoomNames{
 const old=detectRooms(oldWalls),next=detectRooms(newWalls),result:RoomNames={}
 const taken=new Set<string>()
 for(const room of next){if(Object.hasOwn(names,room.id)){result[room.id]=names[room.id];taken.add(room.id)}}
 for(const room of old){
  if(!names[room.id]||taken.has(room.id))continue
  const candidates=next.filter(n=>pointInPolygon(room.label,n.points)||pointInPolygon(n.label,room.points))
  if(candidates.length!==1)continue
  const n=candidates[0];if(taken.has(n.id))continue
  if(old.filter(o=>pointInPolygon(o.label,n.points)||pointInPolygon(n.label,o.points)).length!==1)continue
  result[n.id]=names[room.id];taken.add(n.id)
 }
 return result
}
