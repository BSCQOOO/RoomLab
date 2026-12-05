import * as T from 'three'
type Slot='color'|'normal'|'roughness'
type Maps=Partial<Record<Slot,HTMLImageElement>>
const images=new Map<string,Maps>();let pending:Promise<void>|undefined
export function prepareTextures():Promise<void>{
 if(pending)return pending
 pending=(async()=>{
  try{
   const base=import.meta.env.BASE_URL+'render-assets/',r=await fetch(base+'manifest.json');if(!r.ok)return
   const data=await r.json() as {materials?:Record<string,Partial<Record<Slot,string>>>}
   const entries=Object.entries(data.materials??{})
   await Promise.all(entries.map(async([kind,maps])=>{
    const ready:Maps={}
    await Promise.all(Object.entries(maps).map(async([slot,file])=>{
     if(!['color','normal','roughness'].includes(slot)||!file||!/^[-a-z]+\.jpg$/.test(file))return
     try{const img=new Image();img.src=base+file;await img.decode();ready[slot as Slot]=img}catch{}
    }))
    images.set(kind,ready)
   }))
  }catch{/* Offline or unprepared local assets: use generated fallback. */}
 })()
 return pending
}
export function assetTexture(kind:string,slot:Slot){
 const img=images.get(kind)?.[slot];if(!img)return undefined
 let source:HTMLImageElement|HTMLCanvasElement=img
 // Neutralize the photographed textile's original dye; preserve the user's
 // selected furniture color while retaining real weave detail.
 if(kind==='fabric'&&slot==='color'){const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const ctx=c.getContext('2d');if(ctx){ctx.filter='grayscale(1) brightness(1.25)';ctx.drawImage(img,0,0);source=c}}
 const t=new T.Texture(source);t.colorSpace=slot==='color'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;return t
}
