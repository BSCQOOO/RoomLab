import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

/** The assembled preview never edits its meshes in place. Bake fixed opaque
 * furniture and joinery together after grounding; keep glass independently
 * sorted, and skip partial, reflected or animated geometry. */
export function batchStaticMeshes(root:T.Group){
 root.updateMatrixWorld(true)
 const inverse=root.matrixWorld.clone().invert(),groups=new Map<string,T.Mesh[]>()
 const local=new T.Matrix4(),retired=new Set<T.BufferGeometry>()
 const signatures=new Map<T.BufferGeometry,string>()
 root.traverseVisible(o=>{
  if(!(o instanceof T.Mesh)||Array.isArray(o.material)||o.material.transparent||
   o instanceof T.SkinnedMesh||o instanceof T.InstancedMesh||o.children.length||
   o.geometry.morphAttributes.position||o.geometry.drawRange.count!==Infinity||
   o.matrixWorld.determinant()<=0)return
  const g=o.geometry as T.BufferGeometry
  let signature=signatures.get(g)
  if(!signature){
   signature=Object.entries(g.attributes).map(([name,a])=>name+':'+a.itemSize+':'+a.array.constructor.name+':'+a.normalized).sort().join(',')
   signatures.set(g,signature)
  }
  const key=[o.material.id,o.castShadow,o.receiveShadow,o.renderOrder,o.layers.mask,signature].join('|')
  const bucket=groups.get(key)
  if(bucket)bucket.push(o);else groups.set(key,[o])
 })
 let saved=0
 for(const meshes of groups.values()){
  if(meshes.length<2)continue
  const pieces=meshes.map(m=>{
   const part=m.geometry.clone().applyMatrix4(local.multiplyMatrices(inverse,m.matrixWorld))
   if(!part.index){
    const n=part.getAttribute('position').count,index=n<=65535?new Uint16Array(n):new Uint32Array(n)
    for(let i=0;i<n;i++)index[i]=i
    part.setIndex(new T.BufferAttribute(index,1))
   }
   return part
  })
  const geo=mergeGeometries(pieces)
  pieces.forEach(p=>p.dispose())
  if(!geo)continue
  geo.computeBoundingSphere()
  const first=meshes[0],batch=new T.Mesh(geo,first.material)
  batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow
  batch.layers.mask=first.layers.mask;batch.renderOrder=first.renderOrder;batch.name='static-model-batch'
  for(const part of meshes){retired.add(part.geometry);part.removeFromParent()}
  root.add(batch)
  saved+=meshes.length-1
 }
 // A source geometry may also belong to a transparent or hidden mesh.
 // Check all shared references once, not after every individual batch.
 root.traverse(o=>{if(o instanceof T.Mesh)retired.delete(o.geometry)})
 retired.forEach(g=>g.dispose())
 return saved
}
