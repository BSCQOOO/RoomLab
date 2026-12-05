import * as T from 'three'
export type Finish='wood'|'tile'|'fabric'|'paint'|'ceramic'|'metal'|'glass'|'stone'
export function createMaterials(textured=true){
 const materials=new Map<string,T.MeshStandardMaterial>(),textures=new Map<string,T.Texture>()
 let seed=317;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 function texture(kind:Finish){
  if(!textured||typeof document==='undefined'||!['wood','tile','fabric','stone'].includes(kind))return undefined
  if(textures.has(kind))return textures.get(kind)
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512
  const c=canvas.getContext('2d');if(!c)return undefined
  c.fillStyle=kind==='wood'?'#ceb390':kind==='tile'?'#e1dfda':kind==='fabric'?'#dedbd5':'#e2dfd8';c.fillRect(0,0,512,512)
  if(kind==='wood'){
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
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;textures.set(kind,t);return t
 }
 function mat(kind:Finish,color:string|number='#ffffff'){
  const key=kind+':'+color;if(materials.has(key))return materials.get(key)!
  const map=texture(kind),roughness=kind==='metal'?.27:kind==='ceramic'?.24:kind==='glass'?.12:kind==='fabric'?.94:kind==='stone'?.48:.75
  const m=new T.MeshStandardMaterial({color,roughness,metalness:kind==='metal'?.65:0,map:map??null,transparent:kind==='glass',opacity:kind==='glass'?.28:1,depthWrite:kind!=='glass',side:kind==='glass'?T.DoubleSide:T.FrontSide})
  if(kind==='fabric'&&map){m.bumpMap=map;m.bumpScale=.006}
  materials.set(key,m);return m
 }
 function dispose(){for(const m of materials.values())m.dispose();for(const t of textures.values())t.dispose();materials.clear();textures.clear()}
 return {mat,dispose}
}
export type Materials=ReturnType<typeof createMaterials>
