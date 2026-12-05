import * as T from 'three'
import {assetTexture} from './textureAssets'
import {surfaceMaps,type Surface} from './surfaceMaps'
export type Finish='floor'|'wood'|'wall'|'trim'|'cap'|'tile'|'fabric'|'paint'|'ceramic'|'metal'|'glass'|'stone'
const surfaces=new Set<Finish>(['floor','wood','wall','tile','fabric','stone'])
export function createMaterials(textured=true){
 const materials=new Map<string,T.MeshPhysicalMaterial>(),textures=new Map<string,T.Texture>()
 function mapSet(kind:Finish){
  if(!textured||!surfaces.has(kind))return
  const key=kind+':color'
  if(!textures.has(key)){
   // Veneer needs continuous grain; a photographed plank floor is unsuitable for cabinet faces.
   const source=kind==='wall'?'paint':kind
   let fallback:ReturnType<typeof surfaceMaps>|undefined
   for(const slot of ['color','normal','roughness'] as const){
    const asset=kind==='wood'||(kind==='wall'&&slot==='color')?undefined:assetTexture(source,slot)
    if(asset){textures.set(kind+':'+slot,asset);continue}
    fallback??=surfaceMaps(kind as Surface);textures.set(kind+':'+slot,fallback[slot])
   }
   if(fallback)for(const slot of ['color','normal','roughness'] as const)if(textures.get(kind+':'+slot)!==fallback[slot])fallback[slot].dispose()
  }
  return {color:textures.get(key)!,normal:textures.get(kind+':normal')!,roughness:textures.get(kind+':roughness')!}
 }
 function mat(kind:Finish,color:string|number='#ffffff'){
  const key=kind+':'+color;if(materials.has(key))return materials.get(key)!
  const maps=mapSet(kind),roughness=kind==='metal'?.27:kind==='ceramic'?.24:kind==='glass'?.10:kind==='fabric'?.91:kind==='stone'?.38:kind==='floor'?.52:kind==='wall'?.88:kind==='trim'?.74:kind==='wood'?.59:.82
  const m=new T.MeshPhysicalMaterial({color,roughness,metalness:kind==='metal'?.87:0,map:maps?.color??null,transparent:kind==='glass',opacity:kind==='glass'?.20:1,depthWrite:kind!=='glass',side:kind==='glass'?T.DoubleSide:T.FrontSide,clearcoat:kind==='ceramic'?.22:kind==='stone'?.16:kind==='floor'?.09:kind==='wood'?.14:0,clearcoatRoughness:kind==='wood'?.45:.40,ior:kind==='glass'?1.45:1.5,specularIntensity:kind==='fabric'?.30:kind==='wall'?.32:1,sheen:kind==='fabric'?.30:0,sheenRoughness:.90,sheenColor:new T.Color('#d4c7b6'),envMapIntensity:kind==='metal'?1.05:kind==='glass'?1.0:.82})
  if(maps){m.normalMap=maps.normal;m.normalScale.setScalar(kind==='wall'?.18:kind==='fabric'?.25:kind==='wood'?.32:kind==='floor'?.38:.35);m.roughnessMap=maps.roughness;m.roughness=1}
  materials.set(key,m);return m
 }
 function dispose(){for(const m of materials.values())m.dispose();for(const t of textures.values())t.dispose();materials.clear();textures.clear()}
 return {mat,dispose}
}
export type Materials=ReturnType<typeof createMaterials>
