// Explicit one-time local asset preparation. No remote requests during rendering.
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
const assets={floor:'wood_floor',wood:'wooden_floor_01',tile:'floor_tiles_08',fabric:'rough_linen',paint:'white_plaster_02',stone:'white_marble'}
const root=resolve('public/render-assets');await mkdir(root,{recursive:true})
const headers={'User-Agent':'RoomLab/1.0 (local educational 3D asset preparation)'}
async function get(url){const r=await fetch(url,{headers,signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error('HTTP '+r.status+' '+url);return r}
const manifest={version:1,source:'https://polyhaven.com/license',materials:{}}
for(const [kind,id] of Object.entries(assets)){
 try{
  const info=await (await get('https://api.polyhaven.com/files/'+id)).json(),maps={}
  for(const [slot,keys] of Object.entries({color:['Diffuse','diff','Color'],normal:['nor_gl','Normal'],roughness:['Rough','rough','Roughness']})){
   const map=keys.map(k=>info[k]?.['1k']?.jpg).find(Boolean)
   if(!map?.url)throw Error('Missing '+slot+' JPG map')
   const name=kind+'-'+slot+'.jpg',file=resolve(root,name)
   let data;try{data=await readFile(file)}catch{}
   const valid=b=>b&&b.length>100&&b[0]===255&&b[1]===216&&(!map.md5||createHash('md5').update(b).digest('hex')===map.md5)
   if(!valid(data)){data=Buffer.from(await (await get(map.url)).arrayBuffer());if(!valid(data))throw Error('Image/checksum validation failed');await writeFile(file+'.tmp',data);await rename(file+'.tmp',file)}
   maps[slot]=name
  }
  manifest.materials[kind]=maps;console.log('Prepared',kind,id)
 }catch(e){console.warn('Asset unavailable:',kind,e.message)}
}
await writeFile(resolve(root,'manifest.json'),JSON.stringify(manifest,null,2))
if(Object.keys(manifest.materials).length!==Object.keys(assets).length){console.error('Some assets unavailable; rerun this command. Renderer uses local procedural fallback.');process.exitCode=1}
