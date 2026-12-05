import {loadFurniture} from './resources'
import {generateWholeHome,homeTemplates,homeArea} from '../editor/wholeHome'
type HomePlan=ReturnType<typeof generateWholeHome>
let cached:Promise<HomePlan[]>|undefined,readyPlans:HomePlan[]|undefined
export function getCachedWholeHomePreviews(){return readyPlans}
async function prepare(){
 const resources=await loadFurniture().catch(()=>[])
 if(typeof Worker!=='undefined'){
  try{return await new Promise<HomePlan[]>((resolve,reject)=>{
   const worker=new Worker(new URL('../editor/homePreview.worker.ts',import.meta.url),{type:'module'})
   const timeout=window.setTimeout(()=>{worker.terminate();reject(Error('预览计算超时'))},15000)
   const finish=()=>{window.clearTimeout(timeout);worker.terminate()}
   worker.onmessage=(e:MessageEvent<{plans?:HomePlan[];error?:string}>)=>{finish();e.data.plans?resolve(e.data.plans):reject(Error(e.data.error||'预览失败'))}
   worker.onerror=()=>{finish();reject(Error('预览线程不可用'))}
   worker.postMessage(resources)
  })}catch{/* fallback for browsers without working module workers */}
 }
 const plans:HomePlan[]=[]
 for(const t of homeTemplates){await new Promise<void>(resolve=>window.setTimeout(resolve,0));plans.push(generateWholeHome(t.id,homeArea(t),resources,resources.length>0))}
 return plans
}
export function warmWholeHomePreviews(){if(!cached)cached=prepare().then(plans=>{readyPlans=plans;return plans}).catch(e=>{cached=undefined;throw e});return cached}
