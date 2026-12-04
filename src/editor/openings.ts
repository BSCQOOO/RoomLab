import {newId} from '../services/ids'
import type {Opening,OpeningKind,Point,Wall} from '../models/project'
import {distance,projectPoint} from './geometry'
export const openingCatalog: {kind:OpeningKind;name:string;width:number}[]=[
 {kind:'swing',name:'平开门',width:90},{kind:'double',name:'双开门',width:160},{kind:'sliding',name:'推拉门',width:160},{kind:'opening',name:'开放门洞',width:100},{kind:'window',name:'普通窗',width:120},{kind:'floorWindow',name:'落地窗',width:180},{kind:'bay',name:'飘窗',width:150}
]
export function openingCenter(w:Wall,o:Opening):Point{const l=distance(w.start,w.end);return {x:w.start.x+(w.end.x-w.start.x)*o.offset/l,y:w.start.y+(w.end.y-w.start.y)*o.offset/l}}
export function wallAngle(w:Wall){return Math.atan2(w.end.y-w.start.y,w.end.x-w.start.x)*180/Math.PI}
export function validOpening(o:Opening,walls:readonly Wall[],others:readonly Opening[]){
 const w=walls.find(w=>w.id===o.wallId);if(!w)throw new Error('门窗关联墙体不存在')
 if(!openingCatalog.some(x=>x.kind===o.kind)||!Number.isFinite(o.width)||o.width<20||o.width>1000||!Number.isFinite(o.offset)||!Number.isFinite(o.open)||o.open<0||o.open>1||![1,-1].includes(o.side))throw new Error('门窗参数无效')
 const l=distance(w.start,w.end)
 if(o.offset-o.width/2<1||o.offset+o.width/2>l-1)throw new Error('门窗超出墙体边界')
 if(others.some(x=>x.id!==o.id&&x.wallId===o.wallId&&Math.abs(x.offset-o.offset)<(x.width+o.width)/2+1))throw new Error('门窗位置重叠')
}
export function openingAt(p:Point,w:Wall,kind:OpeningKind,width:number):Opening{
 const l=distance(w.start,w.end)
 if(l<width+2)throw new Error('墙体长度不足')
 const offset=Math.max(width/2+1,Math.min(l-width/2-1,projectPoint(p,w.start,w.end).t*l))
 return {id:newId(),wallId:w.id,kind,width,offset,open:kind==='swing'||kind==='double'?1:0,side:1}
}
// 分割墙体后按门窗原世界坐标迁移；不能完整落在某一段时拒绝修改，避免丢失数据。
export function remapOpenings(old:readonly Wall[],next:readonly Wall[],openings:readonly Opening[]):Opening[]{
 const result:Opening[]=[]
 for(const o of openings){
  const w=old.find(w=>w.id===o.wallId)
  if(!w)throw new Error('门窗原墙体不存在')
  const p=openingCenter(w,o)
  const same=next.find(n=>n.id===w.id)
  const l=distance(w.start,w.end)
  const moved=same&&(distance(same.start,w.start)>.002||distance(same.end,w.end)>.002)
  const candidates=next.map(n=>({n,q:projectPoint(p,n.start,n.end)})).filter(({n,q})=>distance(p,q.point)<.01&&Math.abs(Math.sin((wallAngle(n)-wallAngle(w))*Math.PI/180))<.0001)
  let mapped:Opening|undefined
  for(const {n,q} of candidates){
   const angle=Math.cos((wallAngle(n)-wallAngle(w))*Math.PI/180)
   const v={...o,wallId:n.id,offset:q.t*distance(n.start,n.end),side:(angle<0?-o.side:o.side) as 1|-1}
   try{validOpening(v,next,result);mapped=v;break}catch{}
  }
  // 仅在整条原墙的端点编辑（非拆分）时保留相对位置。
  if(!mapped&&moved&&same&&next.length<=old.length){
   const v={...o,offset:o.offset/l*distance(same.start,same.end)}
   try{validOpening(v,next,result);mapped=v}catch{}
  }
  if(!mapped)throw new Error('该修改会切断或移除门窗，请先移动或删除相关门窗')
  result.push(mapped)
 }
 return result
}
