import * as T from 'three'
import * as clipping from 'polygon-clipping'
import type {Wall} from '../models/project'
type Pair=[number,number]
type Polygon=Pair[][]
type MultiPolygon=Polygon[]
export interface WallVolume {polygon:Polygon;bottom:number;top:number}
export function wallVolume(w:Wall,a:number,b:number,bottom:number,top:number):WallVolume{
 const dx=w.end.x-w.start.x,dz=w.end.y-w.start.y,len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,t=w.thickness/200
 const p=(s:number,sign:number):Pair=>[Math.round((w.start.x/100+ux*s-uz*t*sign)*1e7)/1e7,Math.round((w.start.y/100+uz*s+ux*t*sign)*1e7)/1e7]
 const start=p(a,1)
 return {polygon:[[start,p(b,1),p(b,-1),p(a,-1),start]],bottom,top}
}
export function wallLayers(volumes:WallVolume[]){
 const heights=[...new Set(volumes.flatMap(v=>[v.bottom,v.top]))].sort((a,b)=>a-b)
 return heights.slice(0,-1).map((bottom,i)=>{
  const top=heights[i+1],active=volumes.filter(v=>v.bottom<=bottom+1e-7&&v.top>=top-1e-7).map(v=>v.polygon)
  const area:MultiPolygon=active.length?clipping.union(active[0],...active.slice(1)):[]
  return {bottom,top,area}
 })
}
function shapes(area:MultiPolygon){
 return area.map(poly=>{const ring=(p:Pair[])=>p.slice(0,-1).map(([x,z])=>new T.Vector2(x,-z));const s=new T.Shape(ring(poly[0]));for(const hole of poly.slice(1))s.holes.push(new T.Path(ring(hole)));return s})
}
export function createWallMesh(volumes:WallVolume[],wallMaterial:T.Material,capMaterial:T.Material){
 const group=new T.Group();group.name='unified-wall-shell';const layers=wallLayers(volumes)
 for(const [i,l] of layers.entries()){
  if(!l.area.length)continue
  for(const shape of shapes(l.area)){
   const geo=new T.ExtrudeGeometry(shape,{depth:l.top-l.bottom,bevelEnabled:false});geo.rotateX(-Math.PI/2)
   // Retain side faces only; top faces are separately triangulated without overlaps.
   const sides=geo.groups.filter(g=>g.materialIndex===1);geo.clearGroups();for(const g of sides)geo.addGroup(g.start,g.count,0)
   const side=new T.Mesh(geo,[wallMaterial]);side.position.y=l.bottom;side.castShadow=true;side.receiveShadow=true;side.userData.kind='wall';group.add(side)
  }
  const next=layers[i+1]?.area??[],exposed=next.length?clipping.difference(l.area,next):l.area
  for(const shape of shapes(exposed)){
   const geo=new T.ShapeGeometry(shape);geo.rotateX(-Math.PI/2)
   const mesh=new T.Mesh(geo,capMaterial);mesh.position.y=l.top;mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.kind='wall-cap';group.add(mesh)
  }
 }
 return group
}
