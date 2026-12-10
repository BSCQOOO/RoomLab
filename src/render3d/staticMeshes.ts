import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

/** Furniture never animates inside a render session. Group opaque parts by material,
 * attribute signature and spatial cell; keep glass independent for correct sorting. */
export function batchFurniture(root:T.Group){
 root.updateMatrixWorld(true)
 const inverse=root.matrixWorld.clone().invert(),groups=new Map<string,T.Mesh[]>()
 const local=new T.Matrix4()
 for(const group of root.children){
  if(group.userData.kind!=='furniture')continue
  const cell=Math.floor(group.position.x/5)+':'+Math.floor(group.position.z/5)
  group.traverse(o=>{
   if(!(o instanceof T.Mesh)||Array.isArray(o.material)||o.material.transparent||!o.visible||o.geometry.morphAttributes.position)return
   const g=o.geometry as T.BufferGeometry,attrs=Object.entries(g.attributes).map(([name,a])=>name+':'+a.itemSize+':'+a.array.constructor.name+':'+a.normalized).sort().join(',')
   const k=cell+'|'+o.material.id+'|'+Number(o.castShadow)+Number(o.receiveShadow)+'|'+attrs
   const bucket=groups.get(k);if(bucket)bucket.push(o);else groups.set(k,[o])
  })
 }
 let saved=0
 for(const meshes of groups.values()){
  if(meshes.length<3)continue
  const pieces=meshes.map(m=>{
   const part=m.geometry.clone().applyMatrix4(local.multiplyMatrices(inverse,m.matrixWorld))
   if(!part.index){const n=part.getAttribute('position').count;part.setIndex(new T.BufferAttribute(Uint32Array.from({length:n},(_,i)=>i),1))}
   return part
  })
  const geo=mergeGeometries(pieces);pieces.forEach(p=>p.dispose());if(!geo)continue
  geo.computeBoundingSphere()
  const first=meshes[0],batch=new T.Mesh(geo,first.material)
  batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.name='static-furniture-batch'
  // The builder owns each geometry. Do not free a geometry still in use by another mesh.
  const original=new Set(meshes.map(o=>o.geometry))
  for(const part of meshes)part.removeFromParent()
  root.add(batch)
  root.traverse(o=>{if(o instanceof T.Mesh)original.delete(o.geometry)})
  original.forEach(g=>g.dispose())
  saved+=meshes.length-1
 }
 return saved
}
