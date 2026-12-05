import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import type {PreviewPlan} from '../editor/planBounds'
import {buildModel,type Detail} from './scene'
import {prepareTextures} from './textureAssets'
export type ViewAngle='iso'|'top'
export class RenderInitError extends Error {
 constructor(readonly stage:'webgl'|'scene'|'draw',cause:unknown){super(cause instanceof Error?cause.message:String(cause),{cause});this.name='RenderInitError'}
}
export function createRenderer(canvas?:HTMLCanvasElement,detail:Detail='high'){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 renderer.setPixelRatio(1)
 return renderer
}
export function setupScene(renderer:T.WebGLRenderer,plan:PreviewPlan,detail:Detail='high',wallHeight=1.35){
 const built=buildModel(plan,detail,true,wallHeight),scene=new T.Scene(),span=Math.max(3,built.size.x,built.size.z),center=built.center.clone()
 scene.background=new T.Color('#f0eeeb');scene.add(built.model)
 const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer),envMap=pmrem.fromScene(env,.06);scene.environment=envMap.texture;scene.environmentIntensity=.94;env.dispose();pmrem.dispose()
 const hemi=new T.HemisphereLight('#fffaf3','#ccc5bb',.92);scene.add(hemi)
 const sun=new T.DirectionalLight('#fff7ed',2.35);sun.position.copy(center).add(new T.Vector3(-span*.9,span*1.6,-span*.75));sun.target.position.copy(center);sun.castShadow=true
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),software=debug?/swiftshader|llvmpipe|software/i.test(String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))):false
 const mapSize=Math.min(renderer.capabilities.maxTextureSize,detail==='high'&&!software?4096:1024);sun.shadow.mapSize.set(mapSize,mapSize)
 const extent=span*1.2;Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:.05,far:span*5});sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00008;sun.shadow.normalBias=.018;sun.shadow.radius=2;scene.add(sun,sun.target)
 const fill=new T.DirectionalLight('#e7efff',.36);fill.position.copy(center).add(new T.Vector3(span,span*.8,span));scene.add(fill)
 const base=new T.Mesh(new T.PlaneGeometry(span*12,span*12),new T.MeshStandardMaterial({color:'#e7e3dd',roughness:.95}));base.rotation.x=-Math.PI/2;base.position.set(center.x,-.145,center.z);base.receiveShadow=true;scene.add(base)
 const camera=new T.OrthographicCamera(-1,1,1,-1,.05,span*20)
 const target=new T.Vector3(center.x,Math.min(.5,built.size.y*.25),center.z)
 let aspect=1,zoomScale=1,angle:ViewAngle='iso'

 // Raster preview uses stable world-space shadows, without screen-space depth overrides.
 function fit(view:ViewAngle=angle){
  angle=view;zoomScale=1;camera.zoom=1
  const v=view==='top'?new T.Vector3(0,1,.0001):new T.Vector3(.65,2.0,1.08);camera.position.copy(target).add(v.normalize().multiplyScalar(span*3.5));camera.lookAt(target);camera.updateMatrixWorld(true)
  const b=built.bounds,points:T.Vector3[]=[]
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])points.push(new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse))
  const width=2*Math.max(...points.map(p=>Math.abs(p.x))),height=2*Math.max(...points.map(p=>Math.abs(p.y)))
  zoomScale=Math.max(height,width/aspect,.5)*.62
  camera.left=-zoomScale*aspect;camera.right=zoomScale*aspect;camera.top=zoomScale;camera.bottom=-zoomScale;camera.updateProjectionMatrix()
 }
 function resize(w:number,h:number){const next=Math.max(.01,w/Math.max(1,h));renderer.setSize(Math.max(1,w),Math.max(1,h),false);aspect=next;camera.left=-zoomScale*aspect;camera.right=zoomScale*aspect;camera.top=zoomScale;camera.bottom=-zoomScale;camera.updateProjectionMatrix()}
 let shadowDirty=true
 function render(){if(shadowDirty){renderer.shadowMap.needsUpdate=true;shadowDirty=false}renderer.setRenderTarget(null);renderer.render(scene,camera)}
 function dispose(){built.dispose();base.geometry.dispose();base.material.dispose();sun.shadow.dispose();envMap.dispose();scene.clear()}
 return {scene,camera,target,built,resize,fit,render,dispose}
}
export async function attachViewer(canvas:HTMLCanvasElement,plan:PreviewPlan,detail:Detail='high'){
 await prepareTextures()
 let renderer:T.WebGLRenderer
 try{renderer=createRenderer(canvas,detail)}catch(e){throw new RenderInitError('webgl',e)}
 let s:ReturnType<typeof setupScene>
 try{s=setupScene(renderer,plan,detail)}catch(e){renderer.dispose();renderer.forceContextLoss();throw new RenderInitError('scene',e)}
 const controls=new OrbitControls(s.camera,canvas)
 controls.target.copy(s.target);controls.enableDamping=false;controls.minZoom=.4;controls.maxZoom=5;controls.maxPolarAngle=Math.PI*.30;controls.minPolarAngle=.0001;controls.enablePan=true
 let disposed=false,frame=0,first=true,photoToken=0,photoFrame=0,photo:ReturnType<typeof import('./photographic').startPhotographic>|undefined
 let photoStatus:(message:string)=>void=()=>{},photoStart=0
 function stopPhoto(){photoToken++;cancelAnimationFrame(photoFrame);photoFrame=0;photo?.dispose();photo=undefined}
 function photoLoop(){if(disposed||!photo)return;try{photo.sample();const samples=Math.floor(photo.samples());photoStatus('光线追踪 '+samples+' / 48 样本');if(samples<48&&performance.now()-photoStart<120000)photoFrame=requestAnimationFrame(photoLoop);else{photoFrame=0;if(samples<48)photoStatus('光线追踪 '+samples+' / 48 样本（已停止累积，可旋转或返回实时预览）')}}catch(e){stopPhoto();photoStatus('光线追踪失败，已回退实时预览：'+(e instanceof Error?e.message:String(e)));s.render()}}
 function restartPhoto(){if(!photo)return;cancelAnimationFrame(photoFrame);photo.reset();photoStart=performance.now();photoFrame=requestAnimationFrame(photoLoop)}
 async function photographic(status:(message:string)=>void){stopPhoto();const token=photoToken;photoStatus=status;status('正在建立光线追踪场景…');try{const m=await import('./photographic');if(disposed||token!==photoToken)return;photo=m.startPhotographic(renderer,s.scene,s.camera);restartPhoto()}catch(e){if(!disposed&&token===photoToken){stopPhoto();status(e instanceof Error?e.message:String(e));s.render()}}}
 function realtime(){stopPhoto();s.render()}
 const draw=()=>{if(disposed||frame)return;frame=requestAnimationFrame(()=>{frame=0;if(disposed)return;if(photo)restartPhoto();else s.render()})}
 controls.addEventListener('change',draw)
 function resize(w:number,h:number){renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,detail==='high'?1.5:1.25));s.resize(w,h);if(first){first=false;s.fit('iso');controls.target.copy(s.target);controls.update();try{s.render()}catch(e){throw new RenderInitError('draw',e)}}else draw()}
 function view(angle:ViewAngle){s.fit(angle);controls.target.copy(s.target);controls.update();draw()}
 function capture(){if(!photo)s.render();return canvas.toDataURL('image/png')}
 function dispose(){if(disposed)return;disposed=true;stopPhoto();cancelAnimationFrame(frame);controls.dispose();s.dispose();renderer.dispose();renderer.forceContextLoss()}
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
