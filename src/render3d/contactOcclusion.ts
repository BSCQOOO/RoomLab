import * as T from 'three'
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js'
import type {ModelCamera} from './camera'

/** World-scale horizon occlusion from the visible opaque geometry. The final
 * PBR pass samples this texture on indirect light, retaining direct highlights. */
export function contactOcclusion(renderer:T.WebGLRenderer, scene:T.Scene, camera:ModelCamera, bounds:T.Box3,software=false) {
 if (!renderer.extensions.has('EXT_color_buffer_float')) return
 const pass = new GTAOPass(scene,camera,1,1)
 pass.output = GTAOPass.OUTPUT.Off
 pass.updateGtaoMaterial({radius:.46,thickness:.60,scale:1.4,samples:software?10:16})
 pass.updatePdMaterial({radius:3,rings:2,samples:software?8:12})
 pass.setSceneClipBox(bounds)
 const transparent:T.Mesh[]=[]
 scene.traverse(object=>{
  if (!(object instanceof T.Mesh)) return
  if (object.userData.kind==='contact-shadow') object.visible=false
  else if (object.visible && object.material instanceof T.MeshPhysicalMaterial && object.material.transparent) transparent.push(object)
 })
 const resolution=new T.Vector2()
 function render(view:ModelCamera){
  renderer.getDrawingBufferSize(resolution)
  // Keep contact edges stable on Retina screens without allocating a full-size G-buffer.
  const scale=Math.min(software?.54:.8,(software?720:1050)/Math.max(resolution.x,resolution.y))
  const w=Math.max(1,Math.round(resolution.x*scale)),h=Math.max(1,Math.round(resolution.y*scale))
  pass.camera=view
  if(w!==pass.width || h!==pass.height)pass.setSize(w,h)
  const perspective=view instanceof T.PerspectiveCamera?1:0
  if(pass.gtaoMaterial.defines.PERSPECTIVE_CAMERA!==perspective){
   pass.gtaoMaterial.defines.PERSPECTIVE_CAMERA=perspective
   pass.gtaoMaterial.needsUpdate=true
  }
  for(const mesh of transparent)mesh.visible=false
  try{
   // Off mode computes only pass.gtaoMap and does not consume composer buffers.
   pass.render(renderer,pass.pdRenderTarget,pass.gtaoRenderTarget,0,false)
  }finally{
   scene.overrideMaterial=null
   for(const mesh of transparent)mesh.visible=true
   renderer.setRenderTarget(null)
  }
 }
 function dispose(){
  pass.dispose()
  // three r180 leaves these two shader materials to the caller.
  pass.gtaoMaterial.dispose();pass.blendMaterial.dispose()
 }
 return {map:pass.gtaoMap,resolution,render,dispose}
}
