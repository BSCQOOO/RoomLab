import * as T from 'three'
import {WebGLPathTracer} from 'three-gpu-pathtracer'
export {createDaylightSky as createStudioEnvironment} from './daylight'
export function supportsPhotographic(renderer:T.WebGLRenderer){
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 return !!gl.getExtension('EXT_color_buffer_float')&&!(debug&&/swiftshader|llvmpipe|software/i.test(String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))))
}
export function startPhotographic(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera){
 if(!supportsPhotographic(renderer))throw Error('当前图形设备不支持高质量光线追踪，请使用实时预览。')
 const hidden:T.Object3D[]=[],swaps:{mesh:T.Mesh;original:T.Material|T.Material[]}[]=[],clones=new Map<T.Material,T.Material>()
 scene.traverse(o=>{
  if(o.userData.kind==='contact-shadow'&&o.visible){o.visible=false;hidden.push(o);return}
  if(!(o instanceof T.Mesh))return
  const original=o.material,list=Array.isArray(original)?original:[original]
  const updated=list.map((mat:T.Material)=>{
   if(mat instanceof T.ShadowMaterial){
    let ground=clones.get(mat)
    if(!ground){ground=new T.MeshStandardMaterial({color:'#f5f3ef',roughness:.94});clones.set(mat,ground)}
    return ground
   }
   if(!(mat instanceof T.MeshPhysicalMaterial)||!mat.transparent||mat.opacity>.4)return mat
   let clone=clones.get(mat);if(!clone){const glass=mat.clone();glass.transparent=false;glass.opacity=1;glass.transmission=.94;glass.thickness=.012;glass.ior=1.46;glass.roughness=.075;glass.depthWrite=true;glass.attenuationColor.set('#e6f0ee');glass.attenuationDistance=1.5;clone=glass;clones.set(mat,clone)}
   return clone
  })
  if(updated.some((mat:T.Material,i:number)=>mat!==list[i])){swaps.push({mesh:o,original});o.material=Array.isArray(original)?updated:updated[0]}
 })
 let tracer:WebGLPathTracer|undefined
 function restore(){hidden.forEach(o=>o.visible=true);for(const {mesh,original} of swaps)mesh.material=original;for(const mat of clones.values())mat.dispose()}
 try{
  tracer=new WebGLPathTracer(renderer);tracer.bounces=6;tracer.transmissiveBounces=4;tracer.multipleImportanceSampling=true;tracer.renderScale=.75;tracer.textureSize.set(1024,1024);tracer.tiles.set(2,2);tracer.minSamples=1;tracer.fadeDuration=0;tracer.renderDelay=0;tracer.filterGlossyFactor=.25;tracer.setScene(scene,camera)
 }catch(e){tracer?.dispose();restore();throw e}
 const active=tracer
 return {sample:()=>active.renderSample(),reset:()=>active.updateCamera(),samples:()=>active.samples,dispose(){active.dispose();restore()}}
}
