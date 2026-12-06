// Local CC0 PBR asset preparation; preserve successfully downloaded maps.
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
const assets={floor:['wood_floor'],wood:['oak_veneer_01','oak_veneer_03'],tile:['floor_tiles_08'],fabric:['rough_linen'],paint:['white_plaster_02'],stone:['marble_01','marble_tiles_02']}
const root=resolve('public/render-assets');await mkdir(root,{recursive:true})
const headers={'User-Agent':'RoomLab/1.0 (local educational 3D asset preparation)'}
async function get(url){const r=await fetch(url,{headers,signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error('HTTP '+r.status+' '+url);return r}
const manifest={version:2,source:'https://polyhaven.com/license',materials:{},assetIds:{}}
const slots={color:['Diffuse','diff','Color'],normal:['nor_gl','Normal'],roughness:['Rough','rough','Roughness']}
function select(info,keys){for(const key of keys)for(const res of ['1k','2k'])for(const ext of ['jpg','png']){const map=info[key]?.[res]?.[ext];if(map?.url)return {map,ext}}}
async function save(kind,slot,entry){
 const {map,ext}=entry,name=kind+'-'+slot+'.'+ext,file=resolve(root,name)
 const valid=b=>b&&b.length>100&&(ext==='jpg'?b[0]===255&&b[1]===216:b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71)&&(!map.md5||createHash('md5').update(b).digest('hex')===map.md5)
 let data;try{data=await readFile(file)}catch{try{data=await readFile(resolve(root,kind.split('-')[0]+'-'+slot+'.'+ext));if(valid(data)){await writeFile(file+'.tmp',data);await rename(file+'.tmp',file)}}catch{}}
 if(!valid(data)){data=Buffer.from(await (await get(map.url)).arrayBuffer());if(!valid(data))throw Error('Image/checksum validation failed');await writeFile(file+'.tmp',data);await rename(file+'.tmp',file)}
 return name
}
for(const [kind,ids] of Object.entries(assets)){
 let best={},bestId
 for(const id of ids){
  const maps={}
  try{
   const info=await (await get('https://api.polyhaven.com/files/'+id)).json()
   for(const [slot,keys] of Object.entries(slots)){
    const entry=select(info,keys);if(!entry){console.warn('Missing',kind,id,slot);continue}
    try{maps[slot]=await save(kind+'-'+id,slot,entry)}catch(e){console.warn('Map unavailable:',kind,slot,e.message)}
   }
  }catch(e){console.warn('Asset unavailable:',kind,id,e.message)}
  if(Object.keys(maps).length>Object.keys(best).length){best=maps;bestId=id}
  if(Object.keys(best).length===3)break
 }
 if(bestId){manifest.materials[kind]=best;manifest.assetIds[kind]=bestId}
 console.log('Prepared',kind,bestId??'fallback',Object.keys(best).length+'/3')
}
await writeFile(resolve(root,'manifest.json.tmp'),JSON.stringify(manifest,null,2));await rename(resolve(root,'manifest.json.tmp'),resolve(root,'manifest.json'))
const total=Object.values(manifest.materials).reduce((n,m)=>n+Object.keys(m).length,0)
console.log('Photo-based maps:',total+'/18')
if(total<18){console.warn('Incomplete maps use per-slot procedural fallback; rerun to retry.');process.exitCode=1}
