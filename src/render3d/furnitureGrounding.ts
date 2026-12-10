import * as T from 'three'
import type {FurniturePlacement} from '../models/project'
import {containsFurniture} from '../editor/furniture'
import {corners} from '../editor/spatialAnalysis'

export const floorSurface=.006
export type FurnishedModel={placement:FurniturePlacement;object:T.Group}
const supports=new Set(['desk','coffee','table','dining','diningOval','console','nightstand','counter','cabinet','tv'])
const small=new Set(['books','tray','laptop','vase','towel','speaker','coffeeMachine','microwave','cactus'])
const rugs=new Set(['rug','roundrug','mat'])
export const isFloorCovering=(f:FurniturePlacement)=>rugs.has(f.resource?.shape??'')

export function groundFurniture(models:readonly FurnishedModel[]){
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),box=new T.Box3(),tops:FurnishedModel[]=[]
 const bottoms=new Map<T.Group,number>()
 for(const {object,placement} of models){
  object.updateMatrixWorld(true)
  box.setFromObject(object)
  // Many imported models position their origin at the body rather than the legs.
  const bottom=Number.isFinite(box.min.y)?box.min.y:0
  bottoms.set(object,bottom)
  object.position.y=floorSurface+(isFloorCovering(placement)?.002:0)-bottom
  object.updateMatrixWorld(true)
  if(supports.has(placement.resource?.shape??''))tops.push({object,placement})
 }
 for(const {object,placement} of models){
  const shape=placement.resource?.shape??''
  if(!small.has(shape)&&!(shape==='lamp'&&placement.width<34&&!/floor|black/.test(placement.resourceId)))continue
  const edge=corners(placement),testPoints=[placement.position,...edge.map(p=>({x:placement.position.x+(p.x-placement.position.x)*.83,y:placement.position.y+(p.y-placement.position.y)*.83}))]
  let supportY=0
  for(const top of tops){
   if(top.object===object||!edge.every(p=>containsFurniture(top.placement,p)))continue
   const hits=testPoints.map(p=>{
    ray.set(new T.Vector3(p.x/100,5,p.y/100),down)
    return ray.intersectObject(top.object,true).find(h=>h.face&&h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.75)?.point.y
   })
   if(hits.some(x=>x===undefined))continue
   const y=hits as number[],lo=Math.min(...y),hi=Math.max(...y)
   // Reject hollow/split surfaces, details such as pulls, and partly unsupported props.
   if(lo>.15&&hi-lo<.025)supportY=Math.max(supportY,hi)
  }
  if(supportY){object.position.y=supportY+.001-bottoms.get(object)!;object.updateMatrixWorld(true)}
 }
}
