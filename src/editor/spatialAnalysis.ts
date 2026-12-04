import type {FurniturePlacement,Point,Wall,Opening} from '../models/project'
import {detectRooms,distance,pointInPolygon} from './geometry'
import {containsFurniture} from './furniture'
type Box={position:Point;width:number;depth:number;rotation:number}
export function corners(b:Box):Point[]{
 const a=b.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>({x:b.position.x+x*b.width/2*c-y*b.depth/2*s,y:b.position.y+x*b.width/2*s+y*b.depth/2*c}))
}
export function overlaps(a:Box,b:Box){
 const p=corners(a),q=corners(b)
 for(const r of [p,q])for(let i=0;i<2;i++){
  const v={x:r[i+1].x-r[i].x,y:r[i+1].y-r[i].y},l=Math.hypot(v.x,v.y)
  const dot=(x:Point)=>(x.x*v.x+x.y*v.y)/l
  const x=p.map(dot),y=q.map(dot)
  if(Math.min(Math.max(...x),Math.max(...y))-Math.max(Math.min(...x),Math.min(...y))<=.01)return false
 }
 return true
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
export function findCollisions(walls:readonly Wall[],openings:readonly Opening[],furniture:readonly FurniturePlacement[]):Collision[]{
 const solid=furniture.filter(f=>f.resource?.shape!=='rug'),segments=wallBoxes(walls,openings),out:Collision[]=[]
 for(let i=0;i<solid.length;i++){
  const a=solid[i]
  if(segments.some(w=>overlaps(a,w)))out.push({id:a.id,kind:'wall'})
  for(let j=i+1;j<solid.length;j++){const b=solid[j];if(overlaps(a,b))out.push({id:a.id,otherId:b.id,kind:'furniture'})}
 }
 return out
}
export function analyzeSpace(walls:readonly Wall[],openings:readonly Opening[],furniture:readonly FurniturePlacement[]){
 const rooms=detectRooms(walls),solid=furniture.filter(f=>f.resource?.shape!=='rug'),collisions=findCollisions(walls,openings,furniture)
 const entries=rooms.map((r,i)=>{
  const xs=r.points.map(p=>p.x),ys=r.points.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
  const step=Math.max(5,Math.sqrt((x1-x0)*(y1-y0)/40000))
  const candidates=solid.filter(f=>{const c=corners(f);return Math.max(...c.map(p=>p.x))>=x0&&Math.min(...c.map(p=>p.x))<=x1&&Math.max(...c.map(p=>p.y))>=y0&&Math.min(...c.map(p=>p.y))<=y1})
  let inside=0,occupied=0
  for(let y=y0+step/2;y<y1;y+=step)for(let x=x0+step/2;x<x1;x+=step){
   const p={x,y};if(!pointInPolygon(p,r.points))continue;inside++;if(candidates.some(f=>containsFurniture(f,p)))occupied++
  }
  const ratio=inside?occupied/inside:0
  return {...r,index:i+1,occupied:r.area*ratio,free:r.area*(1-ratio),ratio,step}
 })
 const area=entries.reduce((s,r)=>s+r.area,0),occupied=entries.reduce((s,r)=>s+r.occupied,0)
 return {rooms:entries,area,occupied,free:area-occupied,ratio:area?occupied/area:0,wallLength:walls.reduce((s,w)=>s+distance(w.start,w.end),0)/100,collisions,outside:solid.filter(f=>!rooms.some(r=>pointInPolygon(f.position,r.points))).length}
}
