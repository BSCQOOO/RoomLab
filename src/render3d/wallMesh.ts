import * as T from 'three'
import clipping from 'polygon-clipping'
import type {Wall} from '../models/project'
type Pair=[number,number]
type Polygon=Pair[][]
type MultiPolygon=Polygon[]
export interface WallVolume {polygon:Polygon;bottom:number;top:number}
export function wallVolume(w:Wall,a:number,b:number,bottom:number,top:number):WallVolume{
 const dx=w.end.x-w.start.x,dz=w.end.y-w.start.y,len=Math.hypot(dx,dz),ux=dx/Math.max(len,1e-9),uz=dz/Math.max(len,1e-9),t=w.thickness/200
 const p=(s:number,sign:number):Pair=>[Math.round((w.start.x/100+ux*s-uz*t*sign)*1e7)/1e7,Math.round((w.start.y/100+uz*s+ux*t*sign)*1e7)/1e7]
 const start=p(a,1)
 return {polygon:[[start,p(b,1),p(b,-1),p(a,-1),start]],bottom,top}
}
export function wallLayers(volumes:WallVolume[]){
 volumes=volumes.filter(v=>v.top-v.bottom>1e-7&&v.polygon[0].length>3&&Math.abs(v.polygon[0].slice(0,-1).reduce((sum,p,i)=>sum+p[0]*v.polygon[0][i+1][1]-v.polygon[0][i+1][0]*p[1],0))>1e-10)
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
// Build only real boundary faces, with outward normals and metre-based UVs.
// No discarded extrude faces or overlapping coplanar triangles.
export function boundaryGeometry(area:MultiPolygon,bottom:number,top:number){
 const positions:number[]=[],normals:number[]=[],uvs:number[]=[]
 for(const poly of area)for(const [index,ring] of poly.entries()){
  const signed=ring.slice(0,-1).reduce((a,p,i)=>a+p[0]*ring[i+1][1]-ring[i+1][0]*p[1],0)
  const reverse=(signed>0)!==(index===0)
  for(let i=0;i<ring.length-1;i++){
   const a=ring[i],b=ring[i+1],p=reverse?b:a,q=reverse?a:b,dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz)
   if(len<1e-8)continue
   const v=(x:number,y:number,z:number)=>{positions.push(x,y,z);normals.push(dz/len,0,-dx/len);uvs.push((x*dx+z*dz)/len,y)}
   v(p[0],bottom,p[1]);v(p[0],top,p[1]);v(q[0],top,q[1])
   v(p[0],bottom,p[1]);v(q[0],top,q[1]);v(q[0],bottom,q[1])
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.computeBoundingSphere();return geo
}
export function createWallMesh(volumes:WallVolume[],wallMaterial:T.Material,capMaterial:T.Material,skirtingMaterial:T.Material=wallMaterial){
 const group=new T.Group();group.name='unified-wall-shell';const layers=wallLayers(volumes)
 function side(area:MultiPolygon,bottom:number,top:number,material:T.Material,kind:string){
  if(top-bottom<1e-7)return
  const o=new T.Mesh(boundaryGeometry(area,bottom,top),material);o.castShadow=true;o.receiveShadow=true;o.userData.kind=kind;group.add(o)
 }
 function horizontal(area:MultiPolygon,height:number,material:T.Material,kind:string,down=false){
  for(const shape of shapes(area)){
   const geo=new T.ShapeGeometry(shape);geo.rotateX(-Math.PI/2)
   const pos=geo.getAttribute('position'),uv=geo.getAttribute('uv'),normal=geo.getAttribute('normal'),ix=geo.index
   for(let j=0;j<pos.count;j++){uv.setXY(j,pos.getX(j),pos.getZ(j));normal.setXYZ(j,0,down?-1:1,0)}
   // Reverse only triangle order for underside; never reflect vertex positions.
   if(down&&ix)for(let j=0;j<ix.count;j+=3){const a=ix.getX(j+1);ix.setX(j+1,ix.getX(j+2));ix.setX(j+2,a)}
   geo.computeBoundingBox();geo.computeBoundingSphere()
   const o=new T.Mesh(geo,material);o.position.y=height;o.castShadow=true;o.receiveShadow=true;o.userData.kind=kind;group.add(o)
  }
 }
 for(const [i,l] of layers.entries()){
  if(!l.area.length)continue
  const skirtEnd=Math.min(l.top,.085)
  if(l.bottom<skirtEnd)side(l.area,l.bottom,skirtEnd,skirtingMaterial,'baseboard')
  side(l.area,Math.max(l.bottom,skirtEnd),l.top,wallMaterial,'wall')
  const next=layers[i+1]?.area??[],prev=layers[i-1]?.area??[]
  horizontal(next.length?clipping.difference(l.area,next):l.area,l.top,i===layers.length-1?capMaterial:skirtingMaterial,'wall-cap')
  horizontal(prev.length?clipping.difference(l.area,prev):l.area,l.bottom,wallMaterial,'wall-bottom',true)
 }
 return group
}
