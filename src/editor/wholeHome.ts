import type {Furniture,Wall,Point,Opening,FurniturePlacement} from '../models/project'
import {canonical,detectRooms,normalizeWalls,pointInRoom,projectPoint,distance} from './geometry'
import {openingAt,validOpening} from './openings'
import {newPlacement} from './furniture'
import {newId} from '../services/ids'
import {exampleTemplate,homeArea,homeTemplates,type HomeTemplate,type RoomSpec} from './wholeHomeTemplates'
import {isPassage,makeRoomAccess,normal,type RoomPort,type RoomSide} from './wholeHomeAccess'

export {homeArea,homeTemplates,type HomeTemplate} from './wholeHomeTemplates'
/** The homepage displays just the two-bedroom example, not the whole catalogue. */
export function generateHomeExample(resources:readonly Furniture[]) {
 return generateWholeHome(exampleTemplate.id,homeArea(exampleTemplate),resources,resources.length>0)
}
export function generateWholeHome(id:string,targetArea:number,resources:readonly Furniture[],furnished=true){
 const template=homeTemplates.find(t=>t.id===id);if(!template)throw new Error('未知户型')
 const base=homeArea(template)
 if(!Number.isFinite(targetArea)||targetArea<base*.9-1e-8||targetArea>base*1.5+1e-8)throw new Error('目标面积须在模板面积的 90%–150% 内')
 return assembleWholeHome(template,targetArea,resources,furnished)
}
type RoomFurnisher=(spec:RoomSpec,access:ReturnType<typeof makeRoomAccess>,resources:ReadonlyMap<string,Furniture>)=>{items:FurniturePlacement[];skipped:string[]}
export function assembleWholeHome(template:HomeTemplate,targetArea:number,resources:readonly Furniture[],furnished=true,placeRoom?:RoomFurnisher){
 const base=homeArea(template)
 const factor=Math.sqrt(targetArea/base),scale=(p:Point)=>canonical({x:p.x*factor,y:p.y*factor})
 const walls=normalizeWalls(template.rooms.flatMap(r=>r.polygon.map((p,i):Wall=>({id:newId(),start:scale(p),end:scale(r.polygon[(i+1)%r.polygon.length]),thickness:12}))))
 const rooms=detectRooms(walls),roomNames:Record<string,string>={}
 if(rooms.length!==template.rooms.length)throw new Error('户型房间拓扑校验失败')
 const specByName=new Map<string,RoomSpec>()
 for(const spec of template.rooms){
  const r=rooms.find(r=>pointInRoom(scale(spec.inside),r));if(!r||roomNames[r.id])throw new Error('房间匹配失败')
  roomNames[r.id]=spec.name;specByName.set(spec.name,spec)
 }
 const sides=(p:Point,n:Point)=>[1,-1].map(side=>{
  const r=rooms.find(r=>pointInRoom({x:p.x+n.x*side,y:p.y+n.y*side},r))
  return r?roomNames[r.id]:null
 })
 const hosts=walls.map(w=>{
  const n=normal(w),[positive,negative]=sides({x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2},n)
  if(positive===negative)throw new Error('墙段未分隔有效空间')
  w.thickness=positive&&negative?12:22
  return {w,positive,negative}
 })
 const roomSides=new Map<string,RoomSide[]>(),roomPorts=new Map<string,RoomPort[]>(),glazing=new Map<string,RoomPort[]>()
 for(const s of template.rooms){roomSides.set(s.name,[]);roomPorts.set(s.name,[]);glazing.set(s.name,[])}
 for(const h of hosts){
  if(h.positive)roomSides.get(h.positive)!.push({wall:h.w,side:1})
  if(h.negative)roomSides.get(h.negative)!.push({wall:h.w,side:-1})
 }
 const openings:Opening[]=[],graph=new Map<string,Set<string>>(),entries:string[]=[]
 for(const s of template.openings){
  const p=scale(s)
  const host=hosts.find(({w,positive,negative})=>{
   if(!((positive===s.to&&negative===s.from)||(negative===s.to&&positive===s.from)))return false
   const q=projectPoint(p,w.start,w.end),length=distance(w.start,w.end)
   return distance(p,q.point)<.01&&Math.min(q.t,1-q.t)*length>=s.width/2+8
  })
  if(!host)throw new Error('门窗的相邻空间或墙端余量不符：'+s.to)
  const o=openingAt(p,host.w,s.kind,s.width);o.side=host.positive===s.to?1:-1
  validOpening(o,walls,openings);openings.push(o)
  if(!isPassage(o.kind)){if(s.from!==null)throw new Error('外窗不能连接两个室内空间');glazing.get(s.to)!.push({opening:o,wall:host.w,side:o.side});continue}
  roomPorts.get(s.to)!.push({opening:o,wall:host.w,side:o.side})
  if(s.from===null){entries.push(s.to);continue}
  roomPorts.get(s.from)!.push({opening:o,wall:host.w,side:o.side===1?-1:1})
  for(const [a,b] of [[s.from,s.to],[s.to,s.from]]){if(!graph.has(a))graph.set(a,new Set());graph.get(a)!.add(b)}
 }
 if(entries.length!==1||specByName.get(entries[0])?.use!=='circulation')throw new Error('户型须设一个独立入户玄关')
 const seen=new Set(entries),queue=[...entries]
 for(let i=0;i<queue.length;i++)for(const next of graph.get(queue[i])??[]){
  if(seen.has(next))continue;seen.add(next)
  if(['circulation','living'].includes(specByName.get(next)!.use))queue.push(next)
 }
 // A private accessory is a leaf of a public-reachable bedroom. Never
 // traverse bedrooms to reach other bedrooms, the kitchen or a public bath.
 for(const room of template.rooms){
  if(!room.privateTo)continue
  const owner=specByName.get(room.privateTo),neighbours=graph.get(room.name)
  if(!['bathroom','closet'].includes(room.use)||owner?.use!=='bedroom'||!seen.has(owner.name)||
    neighbours?.size!==1||!neighbours.has(owner.name))throw new Error('套内空间必须由所属卧室独立进入')
  seen.add(room.name)
 }
 if(seen.size!==rooms.length)throw new Error('存在无法由公共动线到达的房间')
 const furniture:FurniturePlacement[]=[],skipped:string[]=[],catalog=new Map(resources.map(item=>[item.id,item]))
 if(furnished||placeRoom)for(const room of rooms){
  const name=roomNames[room.id],local:FurniturePlacement[]=[]
  const access=makeRoomAccess(room,roomSides.get(name)!,roomPorts.get(name)!,placeRoom?glazing.get(name):undefined)
  if(placeRoom){
   if(!access.accessible([]))throw new Error(name+'的门之间没有连续的通行空间')
   if(!furnished)continue
   const result=placeRoom(specByName.get(name)!,access,catalog)
   furniture.push(...result.items);skipped.push(...result.skipped);continue
  }
  for(const p of template.pieces.filter(p=>p.room===name)){
   const resource=catalog.get(p.resource)
   if(!resource){skipped.push(name+'：'+p.resource);continue}
   const r=newPlacement(resource,scale(p)),turned=Math.abs(p.rotation%180)===90
   r.rotation=p.rotation
   r.position.x+=p.ax*((turned?r.depth:r.width)/2+13)
   r.position.y+=p.ay*((turned?r.width:r.depth)/2+13)
   const start={...r.position}
   // Search locally only; do not move a refrigerator across the kitchen to fill a quota.
   const shifts=[0,-10,10,-25,25,-45,45],candidates=shifts.flatMap(dx=>shifts.map(dy=>({dx,dy})))
    .filter(({dx,dy})=>(!p.ax||dx===0)&&(!p.ay||dy===0)).sort((a,b)=>Math.hypot(a.dx,a.dy)-Math.hypot(b.dx,b.dy))
   const placed=candidates.some(({dx,dy})=>{
    r.position=canonical({x:start.x+dx,y:start.y+dy})
    return access.fits(r,local)&&access.accessible([...local,r])
   })
   if(placed)local.push(r);else skipped.push(name+'：'+resource.name)
  }
  furniture.push(...local)
 }
 return {walls,openings,furniture,roomNames,skipped}
}

