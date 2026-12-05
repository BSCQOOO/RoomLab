import type {Furniture} from '../models/project'
import {generateWholeHome,homeTemplates,homeArea} from './wholeHome'
const scope=self as unknown as {onmessage:((e:MessageEvent<Furniture[]>)=>void)|null;postMessage:(value:unknown)=>void}
scope.onmessage=e=>{const resources=e.data;try{scope.postMessage({plans:homeTemplates.map(t=>generateWholeHome(t.id,homeArea(t),resources,resources.length>0))})}catch(error){scope.postMessage({error:error instanceof Error?error.message:'户型预览失败'})}}
