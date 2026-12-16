import * as T from 'three'
import type {Wall,Opening,FurniturePlacement} from '../models/project'

/** World-space contact map, sampled by the floor's indirect lighting only.
 * Rasterize narrow bands around surfaces instead of testing every wall at
 * every pixel. Door thresholds and suspended decor stay clear. */
export function floorOcclusion(walls:readonly Wall[],openings:readonly Opening[],grounded:readonly FurniturePlacement[]=[]){
 if(!walls.length)return
 const points=walls.flatMap(w=>[w.start,w.end])
 const x0=Math.min(...points.map(p=>p.x))/100-.25,z0=Math.min(...points.map(p=>p.y))/100-.25
 const width=Math.max(.5,Math.max(...points.map(p=>p.x))/100+.25-x0)
 const depth=Math.max(.5,Math.max(...points.map(p=>p.y))/100+.25-z0)
 const n=Math.max(192,Math.min(384,Math.ceil(Math.max(width,depth)*20)))
 const data=new Uint8Array(n*n*4);data.fill(255)
 const sx=width/n,sz=depth/n
 function shade(cx:number,cz:number,rx:number,rz:number,strength:number,falloff:number,distance:(x:number,z:number)=>number){
  // Beyond this distance the falloff is below half an 8-bit step.
  const pad=falloff*Math.log(510*strength)
  const xMin=Math.max(0,Math.floor((cx-rx-pad-x0)/sx)),xMax=Math.min(n,Math.ceil((cx+rx+pad-x0)/sx))
  const zMin=Math.max(0,Math.floor((cz-rz-pad-z0)/sz)),zMax=Math.min(n,Math.ceil((cz+rz+pad-z0)/sz))
  for(let j=zMin;j<zMax;j++)for(let i=xMin;i<xMax;i++){
   const d=distance(x0+(i+.5)*sx-cx,z0+(j+.5)*sz-cz)
   const v=Math.round(255*(1-strength*Math.exp(-Math.max(0,d)/falloff))),k=(j*n+i)*4
   if(v<data[k])data[k]=data[k+1]=data[k+2]=v
  }
 }
 for(const w of walls){
  const dx=(w.end.x-w.start.x)/100,dz=(w.end.y-w.start.y)/100,len=Math.hypot(dx,dz)
  if(len<.001)continue
  const ux=dx/len,uz=dz/len,x=w.start.x/100,z=w.start.y/100,half=w.thickness/200
  const cuts=openings.filter(o=>o.wallId===w.id&&!['window','bay'].includes(o.kind))
   .map(o=>[Math.max(0,(o.offset-o.width/2)/100),Math.min(len,(o.offset+o.width/2)/100)]).sort((a,b)=>a[0]-b[0])
  function segment(a:number,b:number){
   if(b-a<=.001)return
   const mid=(a+b)/2,r=(b-a)/2
   shade(x+ux*mid,z+uz*mid,Math.abs(ux*r)+half,Math.abs(uz*r)+half,.56,.115,(px,pz)=>{
    const u=Math.max(-r,Math.min(r,px*ux+pz*uz)),ex=px-u*ux,ez=pz-u*uz
    return Math.sqrt(ex*ex+ez*ez)-half
   })
  }
  let cursor=0
  for(const [a,b] of cuts){segment(cursor,a);cursor=Math.max(cursor,b)}
  segment(cursor,len)
 }
 const light=new Set(['chair','deskchair','table','dining','diningOval','desk','coffee','lamp','plant','console'])
 for(const item of grounded){
  const open=light.has(item.resource?.shape??''),inset=open?.78:.93
  const hw=item.width/200*inset,hd=item.depth/200*inset
  const angle=item.rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
  shade(item.position.x/100,item.position.y/100,Math.abs(c*hw)+Math.abs(s*hd),Math.abs(s*hw)+Math.abs(c*hd),
   open?.30:.71,open?.13:.088,(px,pz)=>{
    const dx=Math.max(0,Math.abs(px*c+pz*s)-hw),dz=Math.max(0,Math.abs(pz*c-px*s)-hd)
    return Math.sqrt(dx*dx+dz*dz)
   })
 }
 const map=new T.DataTexture(data,n,n,T.RGBAFormat)
 map.colorSpace=T.NoColorSpace;map.channel=1;map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true
 return {map,uv:(x:number,z:number)=>[(x-x0)/width,(z-z0)/depth]}
}
