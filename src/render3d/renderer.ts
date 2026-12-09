import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {contactOcclusion} from './contactOcclusion'
import {softDaylight} from './softDaylight'
import {createDaylightSky,daylightSource,fitDaylightShadow} from './daylight'
import type {PreviewPlan} from '../editor/planBounds'
import {buildModel,type Detail} from './scene'
import {prepareTextures} from './textureAssets'
import {setFrustum,positionCamera,orbitLimits,topPolar,sectionPolar,fitPerspective,perspectiveDistance,perspectiveFov,type ViewAngle,type ModelCamera} from './camera'
export type {ViewAngle} from './camera'
export class RenderInitError extends Error {
 constructor(readonly stage:'webgl'|'scene'|'draw',cause:unknown){super(cause instanceof Error?cause.message:String(cause),{cause});this.name='RenderInitError'}
}
export function createRenderer(canvas?:HTMLCanvasElement,detail:Detail='high'){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.76
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 renderer.setPixelRatio(1)
 return renderer
}
export function setupScene(renderer:T.WebGLRenderer,plan:PreviewPlan,detail:Detail='high',wallHeight=1.35){
 const built=buildModel(plan,detail,true,wallHeight),scene=new T.Scene(),span=Math.max(3,built.size.x,built.size.z),center=built.center.clone()
 scene.background=new T.Color('#f5f3ef');scene.add(built.model)
 const direction=daylightSource(plan.walls,plan.openings,built.rooms)
 const sky=createDaylightSky(direction)
 // Three derives and caches the PMREM from this source; the path tracer uses the original HDR.
 scene.environment=sky;scene.environmentIntensity=.64
 const sun=new T.DirectionalLight('#fff3df',2.32);sun.position.copy(center).addScaledVector(direction,span*2.2);sun.target.position.copy(center);sun.castShadow=true;scene.add(sun,sun.target)
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),software=debug?/swiftshader|llvmpipe|software/i.test(String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))):false
 const mapSize=Math.min(renderer.capabilities.maxTextureSize,detail==='high'&&!software?4096:1024)
 sun.shadow.mapSize.set(mapSize,mapSize);fitDaylightShadow(sun,built.bounds,mapSize)
 const base=new T.Mesh(new T.PlaneGeometry(span*12,span*12),new T.ShadowMaterial({color:'#575657',opacity:.23}));base.rotation.x=-Math.PI/2;base.position.set(center.x,-.145,center.z);base.name='studio-ground';base.receiveShadow=true;scene.add(base)
 const topCamera=new T.OrthographicCamera(-1,1,1,-1,.05,span*20),freeCamera=new T.PerspectiveCamera(perspectiveFov,1,.05,span*30)
 const occlusion=detail==='high'?contactOcclusion(renderer,scene,topCamera,built.bounds):undefined
 if (detail === 'high') softDaylight(scene, sun.shadow.camera, occlusion)
 let camera:ModelCamera=freeCamera
 const target=built.bounds.getCenter(new T.Vector3())
 let aspect=1,angle:ViewAngle='iso'
 function fit(view:ViewAngle=angle){
  angle=view
  if(view!=='iso'){camera=topCamera;topCamera.zoom=1;positionCamera(topCamera,target,span,view);setFrustum(topCamera,built.bounds,aspect,view)}
  else {camera=freeCamera;fitPerspective(freeCamera,built.bounds,aspect)}
 }
 function resize(w:number,h:number){
  renderer.setSize(Math.max(1,w),Math.max(1,h),false)
  const pixels=renderer.getDrawingBufferSize(new T.Vector2());aspect=pixels.x/Math.max(1,pixels.y)
  if(camera instanceof T.OrthographicCamera)setFrustum(camera,built.bounds,aspect,angle)
  else {const oldAspect=camera.aspect;camera.aspect=aspect;if(aspect<oldAspect){const distance=perspectiveDistance(built.bounds,aspect);const offset=camera.position.clone().sub(target);if(offset.length()<distance)camera.position.copy(target).add(offset.setLength(distance))}camera.updateProjectionMatrix()}
 }
 let shadowDirty=true
 function render(){occlusion?.render(camera);if(shadowDirty){renderer.shadowMap.needsUpdate=true;shadowDirty=false}renderer.setRenderTarget(null);renderer.render(scene,camera)}
 function dispose(){occlusion?.dispose();built.dispose();base.geometry.dispose();base.material.dispose();sun.shadow.dispose();sky.dispose();scene.clear()}
 return {scene,get camera(){return camera},target,built,resize,fit,render,dispose}
}
export async function attachViewer(canvas:HTMLCanvasElement,plan:PreviewPlan,detail:Detail='high',initialView:ViewAngle='section'){
 await prepareTextures()
 let renderer:T.WebGLRenderer
 try{renderer=createRenderer(canvas,detail)}catch(e){throw new RenderInitError('webgl',e)}
 let s:ReturnType<typeof setupScene>
 try{s=setupScene(renderer,plan,detail)}catch(e){renderer.dispose();renderer.forceContextLoss();throw new RenderInitError('scene',e)}
 let controls:OrbitControls
 function bindControls(angle:ViewAngle){
  controls?.dispose();controls=new OrbitControls(s.camera,canvas)
  controls.target.copy(s.target);controls.enableDamping=false;controls.minZoom=.4;controls.maxZoom=5
  const polar=angle==='section'?sectionPolar:topPolar
  controls.enableRotate=angle==='iso';controls.minPolarAngle=controls.enableRotate?orbitLimits.min:polar;controls.maxPolarAngle=controls.enableRotate?orbitLimits.max:polar
  const radius=Math.max(.25,s.built.bounds.getBoundingSphere(new T.Sphere()).radius)
  controls.minDistance=radius*1.6;controls.maxDistance=Math.max(radius*14,s.camera.position.distanceTo(s.target)*4);controls.enablePan=true
  controls.update();controls.addEventListener('change',draw)
 }
 let disposed=false,frame=0,first=true,photoToken=0,photoFrame=0,photo:ReturnType<typeof import('./photographic').startPhotographic>|undefined
 let photoStatus:(message:string)=>void=()=>{},photoStart=0
 function stopPhoto(){photoToken++;cancelAnimationFrame(photoFrame);photoFrame=0;photo?.dispose();photo=undefined}
 function photoLoop(){if(disposed||!photo)return;try{photo.sample();const samples=Math.floor(photo.samples());photoStatus('光线追踪 '+samples+' / 48 样本');if(samples<48&&performance.now()-photoStart<120000)photoFrame=requestAnimationFrame(photoLoop);else{photoFrame=0;if(samples<48)photoStatus('光线追踪 '+samples+' / 48 样本（已停止累积，可旋转或返回实时预览）')}}catch(e){stopPhoto();photoStatus('光线追踪失败，已回退实时预览：'+(e instanceof Error?e.message:String(e)));s.render()}}
 function restartPhoto(){if(!photo)return;cancelAnimationFrame(photoFrame);photo.reset();photoStart=performance.now();photoFrame=requestAnimationFrame(photoLoop)}
 async function photographic(status:(message:string)=>void){stopPhoto();const token=photoToken;photoStatus=status;status('正在建立光线追踪场景…');try{const m=await import('./photographic');if(disposed||token!==photoToken)return;photo=m.startPhotographic(renderer,s.scene,s.camera);restartPhoto()}catch(e){if(!disposed&&token===photoToken){stopPhoto();status(e instanceof Error?e.message:String(e));s.render()}}}
 function realtime(){stopPhoto();s.render()}
 const draw=()=>{if(disposed||frame)return;frame=requestAnimationFrame(()=>{frame=0;if(disposed)return;if(photo)restartPhoto();else s.render()})}
 function resize(w:number,h:number){renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,detail==='high'?1.5:1.25));s.resize(w,h);if(first){first=false;s.fit(initialView);bindControls(initialView);try{s.render()}catch(e){throw new RenderInitError('draw',e)}}else draw()}
 function view(angle:ViewAngle){
  stopPhoto();s.fit(angle);bindControls(angle);draw()
 }
 function capture(){if(!photo)s.render();return canvas.toDataURL('image/png')}
 function dispose(){if(disposed)return;disposed=true;stopPhoto();cancelAnimationFrame(frame);controls?.dispose();s.dispose();renderer.dispose();renderer.forceContextLoss()}
 return {resize,view,capture,dispose,photographic,realtime,counts:{meshes:renderer.info.render.calls,rooms:s.built.roomLabels.length}}
}
export type Viewer=Awaited<ReturnType<typeof attachViewer>>
// One queued offscreen renderer for all card thumbnails, so cards never exhaust WebGL contexts.
const thumbnails=new Map<string,string>();let queue=Promise.resolve(),thumbRenderer:T.WebGLRenderer|undefined,timer=0
export function thumbnail(plan:PreviewPlan):Promise<string>{
 const key=JSON.stringify([plan.walls,plan.openings,plan.furniture,plan.roomNames]);const cached=thumbnails.get(key);if(cached)return Promise.resolve(cached)
 const result=queue.then(async()=>{
  await prepareTextures()
  const hit=thumbnails.get(key);if(hit)return hit
  window.clearTimeout(timer)
  const renderer=thumbRenderer??(thumbRenderer=createRenderer(undefined,'preview')),s=setupScene(renderer,plan,'preview')
  try{s.resize(720,480);s.fit('top');s.render();const image=renderer.domElement.toDataURL('image/png');thumbnails.set(key,image);if(thumbnails.size>16)thumbnails.delete(thumbnails.keys().next().value!);return image}
  finally{s.dispose();timer=window.setTimeout(()=>{thumbRenderer?.dispose();thumbRenderer?.forceContextLoss();thumbRenderer=undefined},15000)}
 })
 queue=result.then(()=>{},()=>{});return result
}
