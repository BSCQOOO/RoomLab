import {loadFurniture} from './resources'
import type {HomeRequest} from '../editor/homePreview.worker'
import type {generateWholeHome} from '../editor/wholeHome'
import type {GeneratedHome} from '../editor/parametricHome'
type HomePlan=ReturnType<typeof generateWholeHome>
let cached:Promise<HomePlan[]>|undefined,readyPlans:HomePlan[]|undefined
export function getCachedWholeHomePreviews(){return readyPlans}
function workerPlans<T>(request:HomeRequest,signal?:AbortSignal):Promise<T[]>{
 return new Promise((resolve,reject)=>{
  signal?.throwIfAborted()
  const worker=new Worker(new URL('../editor/homePreview.worker.ts',import.meta.url),{type:'module'})
  const finish=()=>{clearTimeout(timeout);worker.terminate();signal?.removeEventListener('abort',abort)}
  const abort=()=>{finish();reject(signal?.reason)}
  const timeout=window.setTimeout(()=>{finish();reject(Error('户型计算超时'))},18000)
  signal?.addEventListener('abort',abort,{once:true})
  worker.onmessage=(e:MessageEvent<{plans?:T[];error?:string}>)=>{finish();e.data.plans?resolve(e.data.plans):reject(Error(e.data.error||'户型计算失败'))}
  worker.onerror=()=>{finish();reject(Error('无法启动户型计算'))}
  worker.postMessage(request)
 })
}
async function prepare():Promise<HomePlan[]>{
 const resources=await loadFurniture().catch(()=>[])
 if(typeof Worker!=='undefined'){try{return await workerPlans<HomePlan>({resources})}catch{/* Keep home-page example available. */}}
 const {homeTemplates,generateWholeHome,homeArea}=await import('../editor/wholeHome')
 return homeTemplates.map(t=>generateWholeHome(t.id,homeArea(t),resources,resources.length>0))
}
export function warmWholeHomePreviews(){if(!cached)cached=prepare().then(plans=>{readyPlans=plans;return plans}).catch(e=>{cached=undefined;throw e});return cached}
export async function generateHomePreviews(options:NonNullable<HomeRequest['options']>,signal:AbortSignal):Promise<GeneratedHome[]>{
 const resources=options.furnished?await loadFurniture(signal):[]
 signal.throwIfAborted()
 if(typeof Worker!=='undefined')return workerPlans<GeneratedHome>({options,resources},signal)
 const {generateAreaOptions}=await import('../editor/parametricHome')
 signal.throwIfAborted()
 return generateAreaOptions(options.range,resources,options.furnished,options.seed)
}
