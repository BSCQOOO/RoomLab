import * as T from 'three'
export type Surface='wall'|'wood'|'floor'|'fabric'|'stone'|'tile'
type Slot='color'|'normal'|'roughness'
const tau=Math.PI*2,N=256
const fract=(x:number)=>x-Math.floor(x)
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
function noise(x:number,y:number){let n=Math.imul(x+197,374761393)+Math.imul(y+53,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function smooth(x:number){return x*x*(3-2*x)}
function field(u:number,v:number,f:number){const x=u*f,y=v*f,i=Math.floor(x),j=Math.floor(y),a=smooth(fract(x)),b=smooth(fract(y)),wrap=(n:number)=>((n%f)+f)%f;const at=(p:number,q:number)=>noise(wrap(p),wrap(q));return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b}
export function surfaceMaps(kind:Surface){
 const height=new Float32Array(N*N),rough=new Float32Array(N*N),color=new Uint8Array(N*N*4),normal=new Uint8Array(color.length),rmap=new Uint8Array(color.length)
 const settings={wall:[.88,.008],wood:[.56,.032],floor:[.49,.038],fabric:[.89,.065],stone:[.38,.025],tile:[.58,.04]}[kind]
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N,i=y*N+x,j=i*4,coarse=field(u,v,8),fine=field(u,v,64),micro=noise(x,y)
  let h=(fine-.5)*.45+(micro-.5)*.16,lum=.96+(coarse-.5)*.05,rv=settings[0]+(fine-.5)*.10
  if(kind==='wood'||kind==='floor'){
   const floor=kind==='floor',a=floor?v:u,b=floor?u:v
   const grain=Math.sin(tau*(a*35+.32*Math.sin(tau*b*3)+.5*coarse))*.5+.5
   const row=Math.floor(v*8),seam=floor&&(fract(v*8)<.032||fract(u*2+(row%2)*.5)<.009)
   h=(grain-.5)*.45+(fine-.5)*.20-(seam?.7:0)
   lum=.88+(grain-.5)*.10+(coarse-.5)*.12+(floor?(noise(row,9)-.5)*.12:0)-(seam?.16:0)
   rv+=(grain-.5)*.13+(seam?.1:0)
  }else if(kind==='fabric'){
   const weave=(Math.cos(tau*u*64)+Math.cos(tau*v*64))*.25
   h=weave+(micro-.5)*.22;lum=.91+weave*.12+(fine-.5)*.06;rv+=weave*.07
  }else if(kind==='stone'){
   const vein=Math.pow(.5+.5*Math.sin(tau*(u*3+v*2+coarse*.72)),16)
   h=(fine-.5)*.18+vein*.09;lum=.96-vein*.17+(coarse-.5)*.08;rv+=vein*.08
  }else if(kind==='tile'){
   const grout=fract(u*4)<.025||fract(v*4)<.025
   h=grout?-.7:(fine-.5)*.16;lum=(grout?.73:.94)+(coarse-.5)*.09;rv+=grout?.22:0
  }
  height[i]=h;rough[i]=clamp(rv)
  const value=Math.round(clamp(lum)*255)
  color.set([value,value,value,255],j)
 }
 const at=(x:number,y:number)=>height[((y+N)%N)*N+(x+N)%N]
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,j=i*4,dx=(at(x+1,y)-at(x-1,y))*settings[1]*N,dy=(at(x,y+1)-at(x,y-1))*settings[1]*N,len=Math.hypot(dx,dy,1)
  normal.set([Math.round(127.5*(1-dx/len)),Math.round(127.5*(1-dy/len)),Math.round(127.5*(1+1/len)),255],j)
  const v=Math.round(rough[i]*255);rmap.set([v,v,v,255],j)
 }
 const tex=(data:Uint8Array,slot:Slot)=>{const t=new T.DataTexture(data,N,N,T.RGBAFormat);t.colorSpace=slot==='color'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
 return {color:tex(color,'color'),normal:tex(normal,'normal'),roughness:tex(rmap,'roughness')}
}
