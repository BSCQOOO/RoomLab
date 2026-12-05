import * as T from 'three'
import {assetTexture} from './textureAssets'
export type Finish='floor'|'wood'|'wall'|'trim'|'cap'|'tile'|'fabric'|'paint'|'ceramic'|'metal'|'glass'|'stone'
export function createMaterials(textured=true){
 const materials=new Map<string,T.MeshPhysicalMaterial>(),textures=new Map<string,T.Texture>()
 let seed=317;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 function texture(kind:Finish){
  if(textures.has(kind))return textures.get(kind)
  if(['wall','trim','cap','paint','wood'].includes(kind)){if(kind!=='wood')return undefined}else if(textured){const real=assetTexture(kind,'color');if(real){textures.set(kind,real);return real}}
  const floorFallback=kind==='floor'
  if(floorFallback)kind='wood'
  if(!textured||typeof document==='undefined'||!['wood','tile','fabric','stone'].includes(kind))return undefined
  if(textures.has(floorFallback?'floor':kind))return textures.get(floorFallback?'floor':kind)
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512
  const c=canvas.getContext('2d');if(!c)return undefined
  c.fillStyle=kind==='wood'?'#ceb390':kind==='tile'?'#e1dfda':kind==='fabric'?'#dedbd5':'#e2dfd8';c.fillRect(0,0,512,512)
  if(kind==='wood'&&!floorFallback){
   // Continuous veneer grain, not a parquet photo on cabinet doors.
   c.fillStyle='#e5d2b7';c.fillRect(0,0,512,512)
   for(let i=0;i<400;i++){const x=rnd()*512,drift=(rnd()-.5)*18;c.strokeStyle=rnd()>.5?'#76543712':'#fff5dd27';c.lineWidth=.4+rnd()*1.5;c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+drift,170,x-drift,340,x+drift*.4,512);c.stroke()}
  }else if(kind==='wood'){
   for(let row=0;row<8;row++){
    const y=row*64,offset=row%2?128:0
    for(let x=-offset;x<512;x+=256){const v=174+Math.floor(rnd()*35);c.fillStyle='rgb('+v+','+(v-17)+','+(v-38)+')';c.fillRect(x,y,256,64);c.fillStyle='#806b55';c.fillRect(x,y,1,64)}
    c.fillStyle='#a38b70';c.fillRect(0,y,512,1)
    for(let i=0;i<38;i++){const yy=y+rnd()*64;c.strokeStyle=rnd()<.5?'#f4d8b322':'#76563822';c.lineWidth=.45+rnd()*.8;c.beginPath();c.moveTo(0,yy);c.bezierCurveTo(140,yy+3*rnd(),340,yy-3*rnd(),512,yy);c.stroke()}
   }
  }else if(kind==='tile'){
   c.strokeStyle='#aaa7a0';c.lineWidth=2;for(let x=0;x<=512;x+=128){c.beginPath();c.moveTo(x,0);c.lineTo(x,512);c.moveTo(0,x);c.lineTo(512,x);c.stroke()}
  }else if(kind==='fabric'){
   for(let x=0;x<512;x+=4){c.fillStyle='#79746a15';c.fillRect(x,0,1,512);c.fillRect(0,x,512,1)}
  }else{
   for(let i=0;i<23;i++){const x=rnd()*512;c.strokeStyle='#9d99912b';c.lineWidth=.5+rnd();c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+50,128,x-70,340,x+40,512);c.stroke()}
  }
  for(let i=0;i<9000;i++){c.fillStyle=rnd()>.5?'#ffffff0b':'#241c1409';c.fillRect(rnd()*512,rnd()*512,1,1)}
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;textures.set(floorFallback?'floor':kind,t);return t
 }
 function mat(kind:Finish,color:string|number='#ffffff'){
  const key=kind+':'+color;if(materials.has(key))return materials.get(key)!
  const map=texture(kind),roughness=kind==='metal'?.24:kind==='ceramic'?.19:kind==='glass'?.10:kind==='fabric'?.93:kind==='stone'?.36:kind==='floor'?.55:kind==='wall'?.87:kind==='trim'?.67:kind==='wood'?.62:.74
  const m=new T.MeshPhysicalMaterial({color,roughness,metalness:kind==='metal'?.88:0,map:map??null,transparent:kind==='glass',opacity:kind==='glass'?.20:1,depthWrite:kind!=='glass',side:kind==='glass'?T.DoubleSide:T.FrontSide,clearcoat:kind==='ceramic'?.28:kind==='stone'?.18:kind==='floor'?.12:kind==='wood'?.16:0,clearcoatRoughness:kind==='wood'?.42:.35,ior:kind==='glass'?1.45:1.5,specularIntensity:kind==='fabric'?.35:kind==='wall'?.5:1,sheen:kind==='fabric'?.42:0,sheenRoughness:.85,sheenColor:new T.Color('#d4c7b6'),envMapIntensity:kind==='metal'?1.2:kind==='glass'?1.1:.75})
  if(textured&&!['wall','trim','cap','paint','wood'].includes(kind))for(const slot of ['normal','roughness'] as const){
   const key=kind+':'+slot;let t=textures.get(key)
   if(!t){t=assetTexture(kind,slot);if(t)textures.set(key,t)}
   if(t){if(slot==='normal'){m.normalMap=t;m.normalScale.setScalar(kind==='paint'?.24:kind==='fabric'?.6:.75)}else{m.roughnessMap=t;m.roughness=1}}
  }
  if(kind==='fabric'&&map&&!m.normalMap){m.bumpMap=map;m.bumpScale=.0018}
  if(kind==='wood'&&map){m.bumpMap=map;m.bumpScale=.0006}
  materials.set(key,m);return m
 }
 function dispose(){for(const m of materials.values())m.dispose();for(const t of textures.values())t.dispose();materials.clear();textures.clear()}
 return {mat,dispose}
}
export type Materials=ReturnType<typeof createMaterials>
