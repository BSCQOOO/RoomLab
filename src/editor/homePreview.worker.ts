/// <reference lib="webworker" />
import {generateHomeExample} from './wholeHome'
import {generateAreaOptions,type AreaRange} from './parametricHome'
import type {Furniture} from '../models/project'
export type HomeRequest={resources:Furniture[];options?:{range:AreaRange;furnished:boolean;seed:number}}
const scope=globalThis as unknown as DedicatedWorkerGlobalScope
scope.onmessage=(event:MessageEvent<HomeRequest>)=>{
 const {resources,options}=event.data
 try{
  const plans=options?generateAreaOptions(options.range,resources,options.furnished,options.seed):[generateHomeExample(resources)]
  scope.postMessage({plans})
 }catch(error){scope.postMessage({error:error instanceof Error?error.message:'户型计算失败'})}
}
