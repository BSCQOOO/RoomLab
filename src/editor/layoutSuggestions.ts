import {newId} from '../services/ids'
import type {Furniture,FurniturePlacement,Wall,Opening,Point} from '../models/project'
import {detectRooms,pointInRoom,projectPoint,distance,type Room} from './geometry'
import {corners,overlaps} from './spatialAnalysis'
import {newPlacement} from './furniture'
export const presets=[{id:'living',name:'客厅',items:['sofa-linen','chair-green','table-small','cabinet-oak']},{id:'bedroom',name:'卧室',items:['bed-oak','cabinet-tall','table-small']},{id:'study',name:'书房',items:['desk-work','chair-oak','cabinet-oak']},{id:'bathroom',name:'卫浴',items:['bath-white','toilet-white','sink-oak']},{id:'kitchen',name:'厨房',items:['counter-sink','fridge-steel','stove-gas']}]
export interface Suggestion{items:FurniturePlacement[];skipped:string[]}
function clearOfWalls(f:FurniturePlacement,walls:readonly Wall[]){
 return walls.every(w=>{const l=distance(w.start,w.end);return l<=0||!overlaps(f,{position:{x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2},width:l+20,depth:w.thickness+20,rotation:Math.atan2(w.end.y-w.start.y,w.end.x-w.start.x)*180/Math.PI})})
}
// 有限候选搜索，先摆大型家具；保留 10cm 墙边余量和约 10cm 家具间隔。
export function suggestLayout(room:Room,walls:readonly Wall[],openings:readonly Opening[],existing:readonly FurniturePlacement[],resources:readonly Furniture[],presetId:string):Suggestion{
 const preset=presets.find(p=>p.id===presetId);if(!preset)throw new Error('未知布局类型')
 const items:FurniturePlacement[]=[],skipped:string[]=[]
 const xs=room.points.map(p=>p.x),ys=room.points.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
 const step=Math.max(15,(x1-x0)/40,(y1-y0)/40)
 const solids=existing.filter(f=>f.resource?.shape!=='rug')
 const doorZones=openings.filter(o=>['swing','double','sliding','opening'].includes(o.kind)).flatMap(o=>{const w=walls.find(w=>w.id===o.wallId);if(!w)return [];const l=distance(w.start,w.end);if(l<=0)return [];return [{position:{x:w.start.x+(w.end.x-w.start.x)*o.offset/l,y:w.start.y+(w.end.y-w.start.y)*o.offset/l},width:o.width+20,depth:180,rotation:Math.atan2(w.end.y-w.start.y,w.end.x-w.start.x)*180/Math.PI}]})
 for(const rid of preset.items){
  const resource=resources.find(r=>r.id===rid);if(!resource){skipped.push(rid);continue}
  let best:FurniturePlacement|undefined,bestScore=Infinity
  const seed=newPlacement(resource,{x:0,y:0})
  for(const rotation of [0,90])for(let y=y0+step/2;y<y1;y+=step)for(let x=x0+step/2;x<x1;x+=step){
   const f={...seed,position:{x,y},rotation}
   const pts=corners(f)
   if(!pointInRoom(f.position,room)||!pts.every(p=>pointInRoom(p,room))||!clearOfWalls(f,walls)||doorZones.some(z=>overlaps(f,z)))continue
   const expanded={...f,width:f.width+10,depth:f.depth+10}
   if([...solids,...items].some(other=>overlaps(expanded,other)))continue
   const near=Math.min(...walls.map(w=>distance(f.position,projectPoint(f.position,w.start,w.end).point)))
   // 靠墙布置，同时轻微偏向左上，保证相同输入得到稳定布局。
   const score=near+.001*(x-x0+y-y0)
   if(score<bestScore){best=f;bestScore=score}
  }
  if(best)items.push(best);else skipped.push(resource.name)
 }
 return {items,skipped}
}
export function quickRoom(width:number,depth:number,resources:readonly Furniture[],preset:string){
 if(!Number.isFinite(width)||!Number.isFinite(depth)||width<200||depth<200||width>1200||depth>1200)throw new Error('房间长宽须在 200–1200 cm 内')
 const p:Point[]=[{x:0,y:0},{x:width,y:0},{x:width,y:depth},{x:0,y:depth}]
 const walls:Wall[]=p.map((start,i)=>({id:newId(),start,end:p[(i+1)%4],thickness:12}))
 const openings:Opening[]=[{id:newId(),wallId:walls[2].id,kind:'swing',offset:55,width:90,open:1,side:1}]
 const room=detectRooms(walls)[0]
 const suggestion=suggestLayout(room,walls,openings,[],resources,preset)
 return {walls,openings,furniture:suggestion.items,skipped:suggestion.skipped}
}
