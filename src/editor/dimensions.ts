import type {Wall,Point} from '../models/project'
import {distance,pointInRoom,detectRooms,type Room} from './geometry'
export function wallDimensions(walls:readonly Wall[],offset=48,rooms:readonly Room[]=detectRooms(walls)){
 return walls.flatMap(w=>{const l=distance(w.start,w.end);if(l<.01)return []
 const ux=(w.end.x-w.start.x)/l,uy=(w.end.y-w.start.y)/l,nx=-uy,ny=ux,mid={x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2},probe=w.thickness/2+2
 const left=rooms.some(r=>pointInRoom({x:mid.x+nx*probe,y:mid.y+ny*probe},r)),right=rooms.some(r=>pointInRoom({x:mid.x-nx*probe,y:mid.y-ny*probe},r))
 const side=left&&!right?-1:1,outer=left!==right,d=(outer?offset:offset*.72)+w.thickness/2
 const shift=(p:Point,k:number)=>({x:p.x+nx*k*side,y:p.y+ny*k*side})
 const a=shift(w.start,d),b=shift(w.end,d),text=shift(mid,d+offset*.22)
 let angle=Math.atan2(uy,ux)*180/Math.PI;if(angle>90)angle-=180;if(angle<-90)angle+=180
 return [{id:w.id,a,b,from:w.start,to:w.end,text,angle,outer,length:l,thickness:w.thickness}]
 })
}

// Detached I-shaped dimension: perpendicular end caps, no extension into the wall.
export function dimensionPath(d:ReturnType<typeof wallDimensions>[number],halfTick=6){
 const dx=d.b.x-d.a.x,dy=d.b.y-d.a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len*halfTick,ny=dx/len*halfTick
 return `M${d.a.x} ${d.a.y}L${d.b.x} ${d.b.y}M${d.a.x-nx} ${d.a.y-ny}L${d.a.x+nx} ${d.a.y+ny}M${d.b.x-nx} ${d.b.y-ny}L${d.b.x+nx} ${d.b.y+ny}`
}

export interface DimensionSegment {id:string;a:Point;b:Point;text:Point;angle:number;length:number;thickness:boolean;total:boolean;leader?:Point}
export interface DimensionChain {id:string;segments:DimensionSegment[];extensions:{a:Point;b:Point}[]}
// Some recesses produce three very short adjacent labels. Move only the
// text (never a measurement end point) by the minimum total squared distance.
// After subtracting the required label widths this is isotonic regression.
function spaceLabels(segments:DimensionSegment[],axis:'x'|'y',font:number){
 const blocks:{start:number;end:number;mean:number}[]=[],offsets:number[]=[]
 let position=0
 for(const [i,s] of segments.entries()){
  const half=font*(String(Math.round(s.length*10)).length*.315+.20)
  position+=half;offsets.push(position);position+=half
  const block={start:i,end:i+1,mean:s.text[axis]-offsets[i]}
  while(blocks.length&&blocks[blocks.length-1].mean>block.mean){
   const prev=blocks.pop()!
   block.mean=((block.end-block.start)*block.mean+(prev.end-prev.start)*prev.mean)/(block.end-prev.start)
   block.start=prev.start
  }
  blocks.push(block)
 }
 for(const {start,end,mean} of blocks)for(let i=start;i<end;i++){
  const s=segments[i],delta=mean+offsets[i]-s.text[axis]
  if(Math.abs(delta)<.001)continue
  s.leader={x:(s.a.x+s.b.x)/2,y:(s.a.y+s.b.y)/2}
  s.text[axis]+=delta
 }
}
// Exterior orthogonal dimension chains. Break at the two faces of each
// perpendicular partition that joins an exterior wall. The outer chain is the
// sum of the inner segments, using the same exterior face coordinates.
export function dimensionChains(walls:readonly Wall[],gap=48,rooms:readonly Room[]=detectRooms(walls),font=13.75):DimensionChain[]{
 if(!rooms.length||!walls.length)return []
 const solids=walls.flatMap(w=>{const l=distance(w.start,w.end);if(l<.01)return [];const ux=(w.end.x-w.start.x)/l,uy=(w.end.y-w.start.y)/l,t=w.thickness/2;return [w.start,w.end].flatMap((p,i)=>[-1,1].map(sign=>({x:p.x+ux*t*(i?1:-1)-uy*t*sign,y:p.y+uy*t*(i?1:-1)+ux*t*sign})))})
 if(!solids.length)return []
 const minX=Math.min(...solids.map(p=>p.x)),maxX=Math.max(...solids.map(p=>p.x)),minY=Math.min(...solids.map(p=>p.y)),maxY=Math.max(...solids.map(p=>p.y))
 const exterior=wallDimensions(walls,gap,rooms).filter(d=>d.outer)
 const out:DimensionChain[]=[]
 for(const [side,axis,sign] of [['top','x',-1],['bottom','x',1],['left','y',-1],['right','y',1]] as const){
  const cross=axis==='x'?'y':'x',lo=axis==='x'?minX:minY,hi=axis==='x'?maxX:maxY,edge=axis==='x'?(sign<0?minY:maxY):(sign<0?minX:maxX)
  const relevant=exterior.filter(d=>Math.abs(d.to[axis]-d.from[axis])>Math.abs(d.to[cross]-d.from[cross])&&Math.sign(d.a[cross]-d.from[cross])===sign)
  if(!relevant.length)continue
  const breaks=[lo,hi],thicknesses:{lo:number;hi:number}[]=[]
  for(const d of relevant)for(const p of [d.from,d.to]){
   const perpendicular=walls.filter(w=>Math.abs(w.end[cross]-w.start[cross])>Math.abs(w.end[axis]-w.start[axis])&&(distance(w.start,p)<.01||distance(w.end,p)<.01))
   if(perpendicular.length){const t=Math.max(...perpendicular.map(w=>w.thickness))/2,a=Math.max(lo,p[axis]-t),b=Math.min(hi,p[axis]+t);breaks.push(a,b);thicknesses.push({lo:a,hi:b})}
   else breaks.push(p[axis])
  }
  const ordered=[...new Set(breaks.map(v=>Math.round(v*1000)/1000))].sort((a,b)=>a-b).filter((v,i,arr)=>!i||v-arr[i-1]>.005)
  const at=(v:number,offset:number):Point=>axis==='x'?{x:v,y:edge+sign*offset}:{x:edge+sign*offset,y:v}
  const segments:DimensionSegment[]=[]
  const add=(a:number,b:number,total:boolean)=>{
   const off=gap+(total?gap*.72:0)
   segments.push({
    id:side+'-'+segments.length,a:at(a,off),b:at(b,off),text:at((a+b)/2,off+font*.82),
    angle:axis==='x'?0:-90,length:b-a,total,
    thickness:!total&&thicknesses.some(t=>Math.abs(t.lo-a)<.01&&Math.abs(t.hi-b)<.01)
   })
  }
  for(let i=1;i<ordered.length;i++)add(ordered[i-1],ordered[i],false)
  spaceLabels(segments,axis,font)
  add(ordered[0],ordered[ordered.length-1],true)
  const extensions=ordered.map((v,i)=>({a:at(v,gap*.24),b:at(v,gap+(i===0||i===ordered.length-1?gap*.72:0)+5)}))
  out.push({id:side,segments,extensions})
 }
 return out
}
