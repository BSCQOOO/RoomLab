import type { Furniture } from '../models/project'
import {shapes} from '../editor/furniture'
async function fetchFurniture(): Promise<Furniture[]> {
  const response = await fetch(import.meta.env.BASE_URL + 'data/furniture.json')
  if (!response.ok) throw new Error('资源加载失败：HTTP ' + response.status)
  const raw: unknown = await response.json()
  if (!Array.isArray(raw)) throw new Error('家具数据格式错误')
  if (!raw.every(x => x && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.category === 'string' && Number.isFinite(x.width) && x.width > 0 && Number.isFinite(x.depth) && x.depth > 0 && /^#[0-9a-f]{6}$/i.test(x.color) && shapes.includes(x.shape))) throw new Error('家具数据字段无效')
  if (new Set(raw.map(x=>x.id)).size !== raw.length) throw new Error('家具资源编号重复')
  return raw as Furniture[]
}

// A single successful immutable catalog per page session. Aborting one consumer
// never cancels another view's request. Failed fetches remain retryable.
let ready: Furniture[]|undefined, pending:Promise<Furniture[]>|undefined
export function cachedFurniture(){return ready}
export function loadFurniture(signal?:AbortSignal):Promise<Furniture[]>{
 if(signal?.aborted)return Promise.reject(new DOMException('Aborted','AbortError'))
 if(!pending&&!ready)pending=fetchFurniture().then(items=>{ready=items;return items}).finally(()=>{pending=undefined})
 const request=ready?Promise.resolve(ready):pending!
 if(!signal)return request
 return new Promise((resolve,reject)=>{
  const abort=()=>reject(new DOMException('Aborted','AbortError'))
  signal.addEventListener('abort',abort,{once:true})
  request.then(resolve,reject).finally(()=>signal.removeEventListener('abort',abort))
 })
}
