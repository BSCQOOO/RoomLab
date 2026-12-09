import * as T from 'three'

/** Preserve bevel unwraps, but make each box face cover the real dimensions of
 * the panel, not one entire scan per face. Others keep their specialist UVs. */
export function applyBoxTexelDensity(root:T.Object3D) {
 const done=new Set<T.BufferGeometry>()
 root.traverse(o=>{
  if(!(o instanceof T.Mesh) || !(o.geometry instanceof T.BoxGeometry) || Array.isArray(o.material))return
  const repeat=o.material.userData.textureMetres
  if(!(repeat>0)||done.has(o.geometry))return
  const geo=o.geometry, uv=geo.getAttribute('uv'),index=geo.index
  const {width,height,depth}=geo.parameters
  const w=width*Math.abs(o.scale.x),h=height*Math.abs(o.scale.y),d=depth*Math.abs(o.scale.z)
  const scales=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]]
  const visited=index?new Uint8Array(uv.count):null
  for(const [face,g] of geo.groups.entries()){
   const scale=scales[face]
   if(!scale)continue
   for(let i=g.start;i<g.start+g.count;i++){
    const j=index?index.getX(i):i
    if(visited?.[j])continue
    if(visited)visited[j]=1
    uv.setXY(j,uv.getX(j)*scale[0]/repeat,uv.getY(j)*scale[1]/repeat)
   }
  }
  uv.needsUpdate=true;done.add(geo)
 })
}

/** Work in the same local frame as a rotated placement, then lay the XY decal flat. */
export function alignGroundShadow(shadow:T.Object3D,placement:T.Object3D) {
 shadow.quaternion.copy(placement.quaternion);shadow.rotateX(-Math.PI/2)
}
