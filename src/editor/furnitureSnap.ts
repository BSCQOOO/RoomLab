import type {Point,Wall,FurniturePlacement} from '../models/project'
import {canonical,distance} from './geometry'
import {corners} from './spatialAnalysis'
export interface SnapResult{position:Point;guide?:{a:Point;b:Point};kind?:'wall'|'furniture'}
export function snapFurniture(item:FurniturePlacement,walls:readonly Wall[],others:readonly FurniturePlacement[],tolerance:number):SnapResult{
 const p=item.position,pts=corners(item);let best=tolerance+.001,result:SnapResult={position:canonical({x:Math.round(p.x/5)*5,y:Math.round(p.y/5)*5})}
 const dot=(p:Point,x:number,y:number)=>p.x*x+p.y*y
 function offer(dx:number,dy:number,a:Point,b:Point,kind:'wall'|'furniture'){const d=Math.hypot(dx,dy);if(d>.001&&d<best){best=d;result={position:canonical({x:p.x+dx,y:p.y+dy}),guide:{a,b},kind}}}
 for(const w of walls){const l=distance(w.start,w.end);if(!l)continue;const ux=(w.end.x-w.start.x)/l,uy=(w.end.y-w.start.y)/l,nx=-uy,ny=ux
 const along=pts.map(q=>dot({x:q.x-w.start.x,y:q.y-w.start.y},ux,uy));if(Math.max(...along)<0||Math.min(...along)>l)continue
 const normal=pts.map(q=>dot({x:q.x-w.start.x,y:q.y-w.start.y},nx,ny)),center=dot({x:p.x-w.start.x,y:p.y-w.start.y},nx,ny)
 const side=center>=0?1:-1,delta=side*w.thickness/2-(side===1?Math.min(...normal):Math.max(...normal))
 offer(nx*delta,ny*delta,{x:w.start.x+nx*side*w.thickness/2,y:w.start.y+ny*side*w.thickness/2},{x:w.end.x+nx*side*w.thickness/2,y:w.end.y+ny*side*w.thickness/2},'wall')
 }
 if(!['rug','roundrug','mat'].includes(item.resource?.shape??''))for(const other of others){if(other.id===item.id||['rug','roundrug','mat'].includes(other.resource?.shape??''))continue;if(distance(p,other.position)>(Math.hypot(item.width,item.depth)+Math.hypot(other.width,other.depth))/2+tolerance*2)continue
 const q=corners(other),angle=other.rotation*Math.PI/180
 for(const [nx,ny] of [[Math.cos(angle),Math.sin(angle)],[-Math.sin(angle),Math.cos(angle)]]){
 const ax=-ny,ay=nx,pa=pts.map(v=>dot(v,ax,ay)),qa=q.map(v=>dot(v,ax,ay));if(Math.max(...pa)+tolerance<Math.min(...qa)||Math.max(...qa)+tolerance<Math.min(...pa))continue
 const pn=pts.map(v=>dot(v,nx,ny)),qn=q.map(v=>dot(v,nx,ny))
 const low=Math.min(...qn),high=Math.max(...qn)
 for(const [delta,line] of [[low-Math.max(...pn),low],[high-Math.min(...pn),high],[(low+high)/2-dot(p,nx,ny),(low+high)/2]]){
 const a=Math.min(...pa,...qa)-10,b=Math.max(...pa,...qa)+10;offer(nx*delta,ny*delta,{x:nx*line+ax*a,y:ny*line+ay*a},{x:nx*line+ax*b,y:ny*line+ay*b},'furniture')
 }
 }}
 return result
}
