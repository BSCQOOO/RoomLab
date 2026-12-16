import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import type {contactOcclusion} from './contactOcclusion'
import {softDaylight} from './softDaylight'
import {afternoonLight,createDaylightSky,daylightSource,fitDaylightShadow} from './daylight'
import type {PreviewPlan} from '../editor/planBounds'
import {buildModel,type Detail} from './scene'
import {prepareTextures} from './textureAssets'
import {batchStaticMeshes} from './staticMeshes'
import {setFrustum,positionCamera,orbitLimits,topPolar,fitPerspective,resizePerspective,perspectiveFov,type ViewAngle,type ModelCamera} from './camera'
export type {ViewAngle} from './camera'
export class RenderInitError extends Error {
 constructor(readonly stage:'webgl'|'scene'|'draw',cause:unknown){super(cause instanceof Error?cause.message:String(cause),{cause});this.name='RenderInitError'}
}
export function createRenderer(canvas?:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=afternoonLight.exposure
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 renderer.setPixelRatio(1)
 return renderer
}
const softwareMode=new WeakMap<T.WebGLRenderer,boolean>()
function isSoftware(renderer:T.WebGLRenderer){
 const cached=softwareMode.get(renderer);if(cached!==undefined)return cached
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 const software=!!debug&&/swiftshader|llvmpipe|software/i.test(String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)))
 softwareMode.set(renderer,software);return software
}
export function setupScene(renderer:T.WebGLRenderer,plan:PreviewPlan,detail:Detail='high',wallHeight=1.35,createContact?:typeof contactOcclusion){
 const software=isSoftware(renderer)
 const built=buildModel(plan,detail,true,wallHeight,software?1:8),scene=new T.Scene(),span=Math.max(3,built.size.x,built.size.z),center=built.center.clone()
 scene.background=new T.Color(afternoonLight.background);scene.add(built.model)
 const direction=daylightSource(plan.walls,plan.openings,built.rooms)
 const sky=createDaylightSky(direction)
 // Three derives and caches the prefiltered sky reflection.
 scene.environment=sky;scene.environmentIntensity=afternoonLight.skyIntensity
 scene.add(new T.HemisphereLight(afternoonLight.fillSky,afternoonLight.fillGround,afternoonLight.fillIntensity))
 const sun=new T.DirectionalLight(afternoonLight.sunColor,afternoonLight.sunIntensity);sun.position.copy(center).addScaledVector(direction,span*2.2);sun.target.position.copy(center);sun.castShadow=true;scene.add(sun,sun.target)
 const batchedParts=batchStaticMeshes(built.model)
 const mapSize=Math.min(renderer.capabilities.maxTextureSize,detail==='high'&&!software?4096:1024)
 sun.shadow.mapSize.set(mapSize,mapSize);fitDaylightShadow(sun,built.bounds,mapSize)
 const base=new T.Mesh(new T.PlaneGeometry(span*12,span*12),new T.ShadowMaterial({color:afternoonLight.groundShadow,opacity:.225}));base.rotation.x=-Math.PI/2;base.position.set(center.x,-.145,center.z);base.name='studio-ground';base.receiveShadow=true;scene.add(base)
 const topCamera=new T.OrthographicCamera(-1,1,1,-1,.05,span*20),freeCamera=new T.PerspectiveCamera(perspectiveFov,1,.05,span*30)
 // The CPU path already has the world-space floor contact and sun shadows.
 // Avoid a second model pass and full-screen GTAO/denoising under software GL.
 const occlusion=createContact?.(renderer,scene,topCamera,built.bounds)
 if (detail === 'high') softDaylight(scene, sun.shadow.camera,occlusion,software)
 let camera:ModelCamera=freeCamera
 const target=built.bounds.getCenter(new T.Vector3())
 let aspect=1
 function fit(view:ViewAngle){
  if(view!=='iso'){camera=topCamera;topCamera.zoom=1;positionCamera(topCamera,target,span);setFrustum(topCamera,built.bounds,aspect)}
  else {camera=freeCamera;fitPerspective(freeCamera,built.bounds,aspect)}
 }
 function resize(w:number,h:number,pixelRatio=1,pivot=target){
  renderer.setDrawingBufferSize(Math.max(1,w),Math.max(1,h),pixelRatio)
  aspect=w/Math.max(1,h)
  if(camera instanceof T.OrthographicCamera)setFrustum(camera,built.bounds,aspect)
  else resizePerspective(camera,built.bounds,aspect,pivot)
 }
 let shadowDirty=true
 function render(){occlusion?.render(camera);if(shadowDirty){renderer.shadowMap.needsUpdate=true;shadowDirty=false}renderer.setRenderTarget(null);renderer.render(scene,camera)}
 function dispose(){occlusion?.dispose();built.dispose();base.geometry.dispose();base.material.dispose();sun.shadow.dispose();sky.dispose();scene.clear()}
 return {scene,get camera(){return camera},target,built,batchedParts,resize,fit,render,dispose}
}
export async function attachViewer(canvas:HTMLCanvasElement,plan:PreviewPlan,detail:Detail='high',initialView:ViewAngle='iso',signal?:AbortSignal){
 signal?.throwIfAborted()
 await prepareTextures()
 signal?.throwIfAborted()
 let renderer:T.WebGLRenderer
 try{renderer=createRenderer(canvas)}catch(e){throw new RenderInitError('webgl',e)}
 let s:ReturnType<typeof setupScene>
 try{
  // Thumbnails and software previews never need the extra GTAO shader passes.
  const contact=detail==='high'&&!isSoftware(renderer)&&renderer.extensions.has('EXT_color_buffer_float')
   ? await import('./contactOcclusion').then(m=>m.contactOcclusion).catch(()=>undefined)
   : undefined
  signal?.throwIfAborted()
  s=setupScene(renderer,plan,detail,1.35,contact)
 }catch(e){renderer.dispose();renderer.forceContextLoss();signal?.throwIfAborted();throw new RenderInitError('scene',e)}
 const software=isSoftware(renderer)
 let controls:OrbitControls
 function bindControls(angle:ViewAngle){
  controls?.dispose();controls=new OrbitControls(s.camera,canvas)
  controls.target.copy(s.target);controls.enableDamping=false;controls.minZoom=.4;controls.maxZoom=5
  controls.enableRotate=angle==='iso';controls.minPolarAngle=controls.enableRotate?orbitLimits.min:topPolar;controls.maxPolarAngle=controls.enableRotate?orbitLimits.max:topPolar
  const radius=Math.max(.25,s.built.bounds.getBoundingSphere(new T.Sphere()).radius)
  controls.minDistance=radius*1.6;controls.maxDistance=Math.max(radius*14,s.camera.position.distanceTo(s.target)*4);controls.enablePan=true
  controls.update()
  controls.addEventListener('start',()=>{dragging=true})
  controls.addEventListener('change',draw)
  controls.addEventListener('end',()=>{dragging=false;if(draft)draw()})
 }
 let disposed=false,frame=0,first=true,width=0,height=0,ratio=0
 // While orbiting, change only the backing buffer, never the lens or target.
 // A stationary frame and a synchronous export always use full resolution.
 let dragging=false,draft=false
 function paint(moving:boolean){
  const reduced=moving && (software||ratio>1) && width*height*ratio*ratio>300000
  if(reduced!==draft){
   draft=reduced
   renderer.setDrawingBufferSize(width,height,draft?(software?.58:1):ratio)
  }
  s.render()
 }
 function draw(){
  if(disposed||frame)return
  frame=requestAnimationFrame(()=>{frame=0;if(!disposed)paint(dragging)})
 }
 function resize(w:number,h:number){
  const dpr=Math.min(window.devicePixelRatio||1,software?1:detail==='high'?1.5:1.25)
  if(w===width&&h===height&&dpr===ratio)return
  width=w;height=h;ratio=dpr;draft=false
  s.resize(w,h,dpr,controls?.target)
  if(first){
   first=false;s.fit(initialView);bindControls(initialView)
   try{s.render()}catch(e){throw new RenderInitError('draw',e)}
  }else{
   controls.maxDistance=Math.max(controls.maxDistance,s.camera.position.distanceTo(controls.target)*4)
   draw()
  }
 }
 function view(angle:ViewAngle){
  dragging=false;s.fit(angle);bindControls(angle);draw()
 }
 function capture(){
  if(frame||draft){cancelAnimationFrame(frame);frame=0;paint(false)}
  return canvas.toDataURL('image/png')
 }
 function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);controls?.dispose();s.dispose();renderer.dispose();renderer.forceContextLoss()}
 return {resize,view,capture,dispose,get counts(){return {meshes:renderer.info.render.calls,rooms:s.built.roomLabels.length,batchedParts:s.batchedParts}}}
}
export type Viewer=Awaited<ReturnType<typeof attachViewer>>
// One queued offscreen renderer for all card thumbnails, so cards never exhaust WebGL contexts.
const thumbnails=new Map<string,string>();let queue=Promise.resolve(),thumbRenderer:T.WebGLRenderer|undefined,timer=0
export function thumbnail(plan:PreviewPlan,signal?:AbortSignal):Promise<string>{
 const key=JSON.stringify([plan.walls,plan.openings,plan.furniture,plan.roomNames]);const cached=thumbnails.get(key);if(cached)return Promise.resolve(cached)
 const result=queue.then(async()=>{
  signal?.throwIfAborted()
  await prepareTextures()
  signal?.throwIfAborted()
  const hit=thumbnails.get(key);if(hit)return hit
  window.clearTimeout(timer)
  const renderer=thumbRenderer??(thumbRenderer=createRenderer())
  let scene:ReturnType<typeof setupScene>|undefined
  try{
   scene=setupScene(renderer,plan,'preview')
   scene.resize(720,480);scene.fit('top');scene.render()
   const image=renderer.domElement.toDataURL('image/png')
   thumbnails.set(key,image)
   if(thumbnails.size>16)thumbnails.delete(thumbnails.keys().next().value!)
   return image
  }finally{
   scene?.dispose()
   timer=window.setTimeout(()=>{thumbRenderer?.dispose();thumbRenderer?.forceContextLoss();thumbRenderer=undefined},15000)
  }
 })
 queue=result.then(()=>{},()=>{});return result
}
