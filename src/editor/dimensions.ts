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
 return [{id:w.id,a,b,from:w.start,to:w.end,text,angle,outer,length:l,thickness:w.thickness}]
 })
}

// Detached I-shaped dimension: perpendicular end caps, no extension into the wall.
export function dimensionPath(d:ReturnType<typeof wallDimensions>[number],halfTick=6){
 const dx=d.b.x-d.a.x,dy=d.b.y-d.a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len*halfTick,ny=dx/len*halfTick
 return `M${d.a.x} ${d.a.y}L${d.b.x} ${d.b.y}M${d.a.x-nx} ${d.a.y-ny}L${d.a.x+nx} ${d.a.y+ny}M${d.b.x-nx} ${d.b.y-ny}L${d.b.x+nx} ${d.b.y+ny}`
}

// A detached transverse gauge shows the actual wall thickness, not its centerline length.
// Put it just beyond the wall's end, parallel to the wall normal.
export function wallThicknessDimension(w:Wall,gap=8){
 const length=distance(w.start,w.end);if(length<.01)return
 const ux=(w.end.x-w.start.x)/length,uy=(w.end.y-w.start.y)/length,nx=-uy,ny=ux
 const center={x:w.end.x+ux*(w.thickness/2+gap),y:w.end.y+uy*(w.thickness/2+gap)}
 const half=w.thickness/2,a={x:center.x-nx*half,y:center.y-ny*half},b={x:center.x+nx*half,y:center.y+ny*half}
 const text={x:center.x+ux*(gap+9),y:center.y+uy*(gap+9)}
 let angle=Math.atan2(ny,nx)*180/Math.PI;if(angle>90)angle-=180;if(angle<-90)angle+=180
 return {id:w.id,a,b,from:a,to:b,text,angle,outer:false,length:w.thickness}
}
