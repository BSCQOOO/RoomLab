import {newId} from '../services/ids'
import type {Furniture,FurniturePlacement,Point} from '../models/project'
export const shapes: Furniture['shape'][]=['sofa','bed','table','plant','cabinet','chair','desk','rug','toilet','bath','sink','sectional','dining','coffee','fridge','stove','washer','shower','tv','bookshelf','counter','bench','singlebed','piano','tubcorner','ottoman','armchair','roundrug','lamp','vase','books','tray','laptop','basket','petbed','robot','fan','speaker','towel','mat','coffeeMachine','microwave','wardrobe','nightstand','dressing','bunkbed','deskchair','stool','console','monstera','palm','cactus','diningOval','mirror','hanger']
export function newPlacement(resource:Furniture,position:Point):FurniturePlacement{
 return {id:newId(),resourceId:resource.id,resource:{...resource},position:{...position},rotation:0,width:resource.width,depth:resource.depth}
}
export function validFurniture(f:FurniturePlacement){
 if(!f.id||!f.resourceId||!f.resource||!f.resource.name.trim()||!shapes.includes(f.resource.shape)||!/^#[0-9a-f]{6}$/i.test(f.resource.color)||![f.position.x,f.position.y,f.rotation,f.width,f.depth].every(Number.isFinite)||f.width<5||f.depth<5||f.width>2000||f.depth>2000)throw new Error('家具数据无效，尺寸范围为 5–2000 cm')
}
export function containsFurniture(f:FurniturePlacement,p:Point,tolerance=0){
 const a=-f.rotation*Math.PI/180,dx=p.x-f.position.x,dy=p.y-f.position.y
 return Math.abs(dx*Math.cos(a)-dy*Math.sin(a))<=f.width/2+tolerance&&Math.abs(dx*Math.sin(a)+dy*Math.cos(a))<=f.depth/2+tolerance
}
export function furnitureTransform(f:FurniturePlacement){
 return 'translate('+f.position.x+' '+f.position.y+') rotate('+f.rotation+') translate('+(-f.width/2)+' '+(-f.depth/2)+') scale('+f.width/100+' '+f.depth/100+')'
}

// Soft floor coverings always render behind solid furniture, preserving order within each layer.
export function orderFurniture<T extends Pick<FurniturePlacement,'resource'>>(items:readonly T[]):T[]{return [...items.filter(f=>['rug','roundrug','mat'].includes(f.resource?.shape??'')),...items.filter(f=>!['rug','roundrug','mat'].includes(f.resource?.shape??''))]}
