import type {FurniturePlacement,Point,Wall,Opening} from '../models/project'
import {detectRooms,distance,pointInRoom} from './geometry'
type Box={position:Point;width:number;depth:number;rotation:number}
export function corners(b:Box):Point[]{
 const a=b.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>({x:b.position.x+x*b.width/2*c-y*b.depth/2*s,y:b.position.y+x*b.width/2*s+y*b.depth/2*c}))
}
interface PreparedBox extends Box {c:number;s:number;hx:number;hy:number;minX:number;maxX:number;minY:number;maxY:number}
function prepare(b:Box):PreparedBox{
 const angle=b.rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),hx=b.width/2,hy=b.depth/2
 const ex=Math.abs(c)*hx+Math.abs(s)*hy,ey=Math.abs(s)*hx+Math.abs(c)*hy
 return {...b,c,s,hx,hy,minX:b.position.x-ex,maxX:b.position.x+ex,minY:b.position.y-ey,maxY:b.position.y+ey}
}
function boundsOverlap(a:PreparedBox,b:PreparedBox){return a.minX<b.maxX&&a.maxX>b.minX&&a.minY<b.maxY&&a.maxY>b.minY}
function overlapsPrepared(a:PreparedBox,b:PreparedBox){
 if(!boundsOverlap(a,b))return false
 const dx=b.position.x-a.position.x,dy=b.position.y-a.position.y
 for(const [x,y] of [[a.c,a.s],[-a.s,a.c],[b.c,b.s],[-b.s,b.c]]){
  const ra=a.hx*Math.abs(x*a.c+y*a.s)+a.hy*Math.abs(-x*a.s+y*a.c)
  const rb=b.hx*Math.abs(x*b.c+y*b.s)+b.hy*Math.abs(-x*b.s+y*b.c)
  if(Math.min(ra+rb-Math.abs(dx*x+dy*y),2*ra,2*rb)<=.01)return false
 }
 return true
}
export function overlaps(a:Box,b:Box){return overlapsPrepared(prepare(a),prepare(b))}
function containsPrepared(b:PreparedBox,p:Point){
 const dx=p.x-b.position.x,dy=p.y-b.position.y
 return p.x>=b.minX&&p.x<=b.maxX&&p.y>=b.minY&&p.y<=b.maxY&&Math.abs(dx*b.c+dy*b.s)<=b.hx&&Math.abs(-dx*b.s+dy*b.c)<=b.hy
}
function wallBoxes(walls:readonly Wall[],openings:readonly Opening[]):Box[]{
 const result:Box[]=[]
 for(const w of walls){
  const l=distance(w.start,w.end);if(l<=0)continue
  const ux=(w.end.x-w.start.x)/l,uy=(w.end.y-w.start.y)/l
  const gaps=openings.filter(o=>o.wallId===w.id&&['swing','double','sliding','opening'].includes(o.kind)).map(o=>[o.offset-o.width/2,o.offset+o.width/2]).sort((a,b)=>a[0]-b[0])
  let start=0
  function add(end:number){if(end-start>.01){const center=(end+start)/2;result.push({position:{x:w.start.x+ux*center,y:w.start.y+uy*center},width:end-start,depth:w.thickness,rotation:Math.atan2(uy,ux)*180/Math.PI})}}
  for(const [a,b] of gaps){add(a);start=Math.max(start,b)}add(l)
 }
 return result
}
export interface Collision {id:string;kind:'furniture'|'wall';otherId?:string}
// Dragging furniture changes neither wall cuts nor their oriented envelopes.
// Rebuild this index only when geometry or the openings change.
export function prepareCollisionCheck(walls:readonly Wall[],openings:readonly Opening[]){
 const segments=wallBoxes(walls,openings).map(prepare).sort((a,b)=>a.minX-b.minX)
 return (furniture:readonly FurniturePlacement[]):Collision[]=>{
  const sorted=furniture.filter(f=>!['rug','roundrug','mat'].includes(f.resource?.shape??''))
   .map(f=>({...prepare(f),id:f.id})).sort((a,b)=>a.minX-b.minX)
  const out:Collision[]=[]
  for(let i=0;i<sorted.length;i++){
   const a=sorted[i]
   for(const w of segments){
    if(w.minX>=a.maxX)break
    if(w.maxX>a.minX&&overlapsPrepared(a,w)){out.push({id:a.id,kind:'wall'});break}
   }
   for(let j=i+1;j<sorted.length;j++){
    const b=sorted[j]
    if(b.minX>=a.maxX)break
    if(overlapsPrepared(a,b))out.push({id:a.id,otherId:b.id,kind:'furniture'})
   }
  }
  return out
 }
}
export function findCollisions(walls:readonly Wall[],openings:readonly Opening[],furniture:readonly FurniturePlacement[]):Collision[]{
 return prepareCollisionCheck(walls,openings)(furniture)
}
export function analyzeSpace(walls:readonly Wall[],openings:readonly Opening[],furniture:readonly FurniturePlacement[]){
 const rooms=detectRooms(walls),solid=furniture.filter(f=>!['rug','roundrug','mat'].includes(f.resource?.shape??'')),collisions=findCollisions(walls,openings,furniture)
 const prepared=solid.map(prepare)
 const entries=rooms.map((r,i)=>{
  const xs=r.points.map(p=>p.x),ys=r.points.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
  const step=Math.max(5,Math.sqrt((x1-x0)*(y1-y0)/40000))
  const candidates=prepared.filter(f=>f.maxX>=x0&&f.minX<=x1&&f.maxY>=y0&&f.minY<=y1)
  let inside=0,occupied=0
  for(let y=y0+step/2;y<y1;y+=step)for(let x=x0+step/2;x<x1;x+=step){
   const p={x,y};if(!pointInRoom(p,r))continue;inside++;if(candidates.some(f=>containsPrepared(f,p)))occupied++
  }
  const ratio=inside?occupied/inside:0
  const perimeter=[r.points,...r.holes].reduce((s,ring)=>s+ring.reduce((n,p,i)=>n+distance(p,ring[(i+1)%ring.length]),0),0)/100
  const furnitureCount=furniture.filter(f=>pointInRoom(f.position,r)).length
  return {...r,index:i+1,perimeter,furnitureCount,occupied:r.area*ratio,free:r.area*(1-ratio),ratio,step}
 })
 const area=entries.reduce((s,r)=>s+r.area,0),occupied=entries.reduce((s,r)=>s+r.occupied,0)
 const doors=openings.filter(o=>['swing','double','sliding','opening'].includes(o.kind)),windows=openings.filter(o=>!doors.includes(o)),categories=Object.entries(furniture.reduce<Record<string,number>>((a,f)=>{const k=f.resource?.category||'其他';a[k]=(a[k]||0)+1;return a},{})).sort((a,b)=>b[1]-a[1]).map(([name,count])=>({name,count}))
 const storageFootprint=furniture.filter(f=>f.resource&&['cabinet','wardrobe','bookshelf','tv'].includes(f.resource.shape)).reduce((s,f)=>s+f.width*f.depth/10000,0)
 const doorWidth=doors.reduce((s,o)=>s+o.width,0)/100,windowWidth=windows.reduce((s,o)=>s+o.width,0)/100
 return {doors:doors.length,windows:windows.length,doorWidth,windowWidth,categories,storageFootprint,wallCount:walls.length,rooms:entries,area,occupied,free:area-occupied,ratio:area?occupied/area:0,wallLength:walls.reduce((s,w)=>s+distance(w.start,w.end),0)/100,collisions,outside:solid.filter(f=>!rooms.some(r=>pointInRoom(f.position,r))).length}
}
