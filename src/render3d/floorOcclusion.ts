import * as T from 'three'
import type {Wall,Opening} from '../models/project'
export function floorOcclusion(walls:readonly Wall[],openings:readonly Opening[]){
 if(!walls.length)return
 const points=walls.flatMap(w=>[w.start,w.end]),x0=Math.min(...points.map(p=>p.x))/100-.25,z0=Math.min(...points.map(p=>p.y))/100-.25,x1=Math.max(...points.map(p=>p.x))/100+.25,z1=Math.max(...points.map(p=>p.y))/100+.25
 const width=Math.max(.5,x1-x0),depth=Math.max(.5,z1-z0),segments:{ax:number;az:number;dx:number;dz:number;half:number}[]=[]
 for(const w of walls){
  const dx=(w.end.x-w.start.x)/100,dz=(w.end.y-w.start.y)/100,len=Math.hypot(dx,dz);if(len<.001)continue
  const ux=dx/len,uz=dz/len,x=w.start.x/100,z=w.start.y/100
  const cuts=openings.filter(o=>o.wallId===w.id&&!['window','bay'].includes(o.kind)).map(o=>[Math.max(0,(o.offset-o.width/2)/100),Math.min(len,(o.offset+o.width/2)/100)]).sort((a,b)=>a[0]-b[0])
  const add=(a:number,b:number)=>{if(b-a>.001)segments.push({ax:x+ux*a,az:z+uz*a,dx:ux*(b-a),dz:uz*(b-a),half:w.thickness/200})}
  let cursor=0;for(const [a,b] of cuts){add(cursor,a);cursor=Math.max(cursor,b)}add(cursor,len)
 }
 const n=192,data=new Uint8Array(n*n*4);data.fill(255)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=x0+(i+.5)/n*width,z=z0+(j+.5)/n*depth;let nearest=1
  for(const s of segments){const a=x-s.ax,b=z-s.az,t=Math.max(0,Math.min(1,(a*s.dx+b*s.dz)/(s.dx*s.dx+s.dz*s.dz)));nearest=Math.min(nearest,Math.max(0,Math.hypot(a-t*s.dx,b-t*s.dz)-s.half))}
  const v=Math.round(255*(1-.56*Math.exp(-nearest/.115))),k=(j*n+i)*4;data[k]=data[k+1]=data[k+2]=v
 }
 const map=new T.DataTexture(data,n,n,T.RGBAFormat);map.colorSpace=T.NoColorSpace;map.channel=1;map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true
 return {map,uv:(x:number,z:number)=>[(x-x0)/width,(z-z0)/depth]}
}
