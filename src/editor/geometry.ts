import {newId} from '../services/ids'
import type {Point, Wall} from '../models/project'

const EPS = 1e-7
// 世界坐标以厘米为单位，统一精度避免交点浮点误差破坏拓扑。
export const canonical = (p:Point):Point => ({x:Math.round(p.x*1000)/1000,y:Math.round(p.y*1000)/1000})
export const key = (p:Point) => {const q=canonical(p);return q.x+','+q.y}
export const distance = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y)
const sub = (a:Point,b:Point):Point => ({x:a.x-b.x,y:a.y-b.y})
const cross = (a:Point,b:Point) => a.x*b.y-a.y*b.x
const dot = (a:Point,b:Point) => a.x*b.x+a.y*b.y
const at = (a:Point,b:Point,t:number):Point => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
const clamp = (n:number) => Math.max(0,Math.min(1,n))
const inRange=(n:number)=>n>=-EPS&&n<=1+EPS
export function projectPoint(p:Point,a:Point,b:Point) {
 const d=sub(b,a),l=dot(d,d),t=l?clamp(dot(sub(p,a),d)/l):0
 return {point:at(a,b,t),t}
}
export function signedArea(points:readonly Point[]) {
 return points.reduce((s,p,i)=>s+cross(p,points[(i+1)%points.length]),0)/2
}
export function pointInPolygon(p:Point,polygon:readonly Point[]) {
 let inside=false
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[i],b=polygon[j]
  if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) inside=!inside
 }
 return inside
}
export function nearestWall(p:Point,walls:readonly Wall[],tolerance:number){
 let result:Wall|undefined,best=tolerance
 for(const w of walls){const d=distance(p,projectPoint(p,w.start,w.end).point);if(d<=best){best=d;result=w}}
 return result
}
export type Snap = {point:Point;kind:'endpoint'|'edge'|'alignment'|'grid'|'free';guideX?:number;guideY?:number}
export function snapPoint(p:Point,walls:readonly Wall[],tolerance:number,grid=10,enabled=true,anchor?:Point):Snap{
 if(!enabled)return {point:canonical(p),kind:'free'}
 const endpoints=walls.flatMap(w=>[w.start,w.end])
 if(anchor)endpoints.push(anchor)
 let nearest:Point|undefined,best=tolerance
 for(const q of endpoints){const d=distance(p,q);if(d<=best){nearest=q;best=d}}
 if(nearest)return {point:canonical(nearest),kind:'endpoint'}
 best=tolerance
 for(const w of walls){const q=projectPoint(p,w.start,w.end).point,d=distance(p,q);if(d<=best){nearest=q;best=d}}
 if(nearest)return {point:canonical(nearest),kind:'edge'}
 let gx:number|undefined,gy:number|undefined,dx=tolerance,dy=tolerance
 for(const q of endpoints){if(Math.abs(q.x-p.x)<dx){dx=Math.abs(q.x-p.x);gx=q.x}if(Math.abs(q.y-p.y)<dy){dy=Math.abs(q.y-p.y);gy=q.y}}
 const gridAxis=(v:number)=>{const n=Math.round(v/grid)*grid;return Math.abs(n-v)<=tolerance?n:v}
 if(gx!==undefined||gy!==undefined)return {point:canonical({x:gx??gridAxis(p.x),y:gy??gridAxis(p.y)}),kind:'alignment',guideX:gx,guideY:gy}
 const q={x:Math.round(p.x/grid)*grid,y:Math.round(p.y/grid)*grid}
 return distance(p,q)<=tolerance?{point:canonical(q),kind:'grid'}:{point:canonical(p),kind:'free'}
}
// 为每条线段收集交点参数：同时处理交叉、T 形连接和共线重叠。
function splitPair(a:Wall,b:Wall,ta:number[],tb:number[]){
 const r=sub(a.end,a.start),s=sub(b.end,b.start),v=sub(b.start,a.start),d=cross(r,s)
 if(Math.abs(d)>EPS){
  const t=cross(v,s)/d,u=cross(v,r)/d
  if(inRange(t)&&inRange(u)){ta.push(clamp(t));tb.push(clamp(u))}
 }else if(Math.abs(cross(v,r))<EPS){
  const rr=dot(r,r),ss=dot(s,s)
  if(rr<EPS||ss<EPS)return
  for(const p of [b.start,b.end]){const t=dot(sub(p,a.start),r)/rr;if(inRange(t))ta.push(clamp(t))}
  for(const p of [a.start,a.end]){const t=dot(sub(p,b.start),s)/ss;if(inRange(t))tb.push(clamp(t))}
 }
}
export function normalizeWalls(input:readonly Wall[]):Wall[]{
 const walls=input.map(w=>({...w,start:canonical(w.start),end:canonical(w.end)})).filter(w=>distance(w.start,w.end)>.001)
 const cuts=walls.map(()=>[0,1])
 for(let i=0;i<walls.length;i++)for(let j=i+1;j<walls.length;j++)splitPair(walls[i],walls[j],cuts[i],cuts[j])
 const result:Wall[]=[],seen=new Set<string>()
 for(let i=0;i<walls.length;i++){
  const w=walls[i],ts=cuts[i].sort((a,b)=>a-b).filter((v,j,a)=>j===0||v-a[j-1]>EPS)
  for(let j=0;j<ts.length-1;j++){
   const start=canonical(at(w.start,w.end,ts[j])),end=canonical(at(w.start,w.end,ts[j+1]))
   if(distance(start,end)<=.001)continue
   const k=[key(start),key(end)].sort().join('|')
   if(seen.has(k))continue
   seen.add(k);result.push({id:j===0?w.id:newId(),start,end,thickness:w.thickness})
  }
 }
 return result
}
export interface Room {id:string;points:Point[];holes:Point[][];area:number;label:Point}
export function pointInRoom(p:Point,room:Room){return pointInPolygon(p,room.points)&&!room.holes.some(h=>pointInPolygon(p,h))}
export function roomPath(room:Room){return [room.points,...room.holes].map(r=>'M'+r.map(p=>p.x+' '+p.y).join('L')+'Z').join(' ')}
// Find the midpoint of an interior horizontal interval, accounting for every inner boundary.
function labelForRoom(room:Room):Point{
 if(pointInRoom(room.label,room))return room.label
 const rings=[room.points,...room.holes],ys=[...new Set(rings.flatMap(r=>r.map(p=>p.y)))].sort((a,b)=>a-b)
 let best=room.label,width=-1
 for(let i=1;i<ys.length;i++){
  const y=(ys[i]+ys[i-1])/2,xs:number[]=[]
  for(const ring of rings)for(let j=0;j<ring.length;j++){const a=ring[j],b=ring[(j+1)%ring.length];if((a.y>y)!==(b.y>y))xs.push(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y))}
  xs.sort((a,b)=>a-b)
  for(let j=1;j<xs.length;j++){const p={x:(xs[j]+xs[j-1])/2,y},w=xs[j]-xs[j-1];if(w>width&&pointInRoom(p,room)){width=w;best=p}}
 }
 return best
}
function assignInnerBoundaries(rooms:Room[]){
 // Only strictly contained, disconnected bounded faces may be holes of another face.
 // Direct parent only; grandchildren remain part of their own nested face.
 const gross=rooms.map(r=>r.area)
 for(let i=0;i<rooms.length;i++){
  const r=rooms[i]
  let parent=-1
  for(let j=0;j<rooms.length;j++){
   if(i===j||gross[j]<=gross[i]+EPS||(parent>=0&&gross[j]>=gross[parent]))continue
   const outer=rooms[j].points
   if(r.points.every(p=>pointInPolygon(p,outer)&&outer.every((a,k)=>distance(p,projectPoint(p,a,outer[(k+1)%outer.length]).point)>.001)))parent=j
  }
  if(parent>=0){rooms[parent].holes.push(r.points);rooms[parent].area-=gross[i]}
 }
 for(const r of rooms){r.area=Math.max(0,r.area);if(r.holes.length)r.label=labelForRoom(r)}
 return rooms
}
// 使用耳切思想找出多边形内的三角形中心，避免凹房间标签落到外部。
function interiorPoint(points:Point[]):Point{
 const n=points.length
 for(let i=0;i<n;i++){
  const a=points[(i+n-1)%n],b=points[i],c=points[(i+1)%n]
  if(cross(sub(b,a),sub(c,b))<=EPS)continue
  const p={x:(a.x+b.x+c.x)/3,y:(a.y+b.y+c.y)/3}
  if(pointInPolygon(p,points))return p
 }
 return points[0]
}
// 平面图半边遍历：先剔除桥边，再按出射角寻找每个有界面。
export function detectRooms(walls:readonly Wall[]):Room[]{
 const points=new Map<string,Point>(),adj=new Map<string,Set<string>>()
 function add(a:Point,b:Point){const u=key(a),v=key(b);if(u===v)return;points.set(u,a);points.set(v,b);if(!adj.has(u))adj.set(u,new Set());adj.get(u)!.add(v)}
 for(const w of walls){add(w.start,w.end);add(w.end,w.start)}
 const disc=new Map<string,number>(),low=new Map<string,number>(),bridges=new Set<string>();let clock=0
 const edgeKey=(a:string,b:string)=>[a,b].sort().join('|')
 function dfs(u:string,parent?:string){disc.set(u,++clock);low.set(u,clock);for(const v of adj.get(u)??[]){if(v===parent)continue;if(!disc.has(v)){dfs(v,u);low.set(u,Math.min(low.get(u)!,low.get(v)!));if(low.get(v)!>disc.get(u)!)bridges.add(edgeKey(u,v))}else low.set(u,Math.min(low.get(u)!,disc.get(v)!))}}
 for(const u of adj.keys())if(!disc.has(u))dfs(u)
 const neighbors=new Map<string,string[]>()
 for(const [u,list] of adj){const p=points.get(u)!;neighbors.set(u,[...list].filter(v=>!bridges.has(edgeKey(u,v))).sort((a,b)=>{const x=points.get(a)!,y=points.get(b)!;return Math.atan2(x.y-p.y,x.x-p.x)-Math.atan2(y.y-p.y,y.x-p.x)}))}
 const visited=new Set<string>(),rooms:Room[]=[]
 for(const [a,list] of neighbors)for(const b of list){
  let u=a,v=b;const cycle:string[]=[];let closed=false
  for(let step=0;step<=walls.length*2;step++){
   const k=u+'>'+v;if(visited.has(k)){closed=u===a&&v===b;break}
   visited.add(k);cycle.push(u)
   const next=neighbors.get(v)??[],index=next.indexOf(u)
   if(index<0||!next.length)break
   const w=next[(index-1+next.length)%next.length];u=v;v=w
  }
  if(!closed||cycle.length<3||new Set(cycle).size!==cycle.length)continue
  const polygon=cycle.map(k=>points.get(k)!),area=signedArea(polygon)
  if(area>1)rooms.push({id:[...cycle].sort().join('|'),points:polygon,holes:[],area:area/10000,label:interiorPoint(polygon)})
 }
 return assignInnerBoundaries(rooms)
}
