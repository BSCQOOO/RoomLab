import type {Wall,Point} from '../models/project'
import {distance,pointInRoom,detectRooms} from './geometry'
export function wallDimensions(walls:readonly Wall[],offset=48){
 const rooms=detectRooms(walls)
 return walls.flatMap(w=>{const l=distance(w.start,w.end);if(l<.01)return []
 const ux=(w.end.x-w.start.x)/l,uy=(w.end.y-w.start.y)/l,nx=-uy,ny=ux,mid={x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2},probe=w.thickness/2+2
 const left=rooms.some(r=>pointInRoom({x:mid.x+nx*probe,y:mid.y+ny*probe},r)),right=rooms.some(r=>pointInRoom({x:mid.x-nx*probe,y:mid.y-ny*probe},r))
 const side=left&&!right?-1:1,outer=left!==right,d=(outer?offset:offset*.72)+w.thickness/2
 const shift=(p:Point,k:number)=>({x:p.x+nx*k*side,y:p.y+ny*k*side})
 const a=shift(w.start,d),b=shift(w.end,d),text=shift(mid,d+offset*.22)
 let angle=Math.atan2(uy,ux)*180/Math.PI;if(angle>90)angle-=180;if(angle<-90)angle+=180
 return [{id:w.id,a,b,from:w.start,to:w.end,text,angle,outer,length:l}]
 })
}
