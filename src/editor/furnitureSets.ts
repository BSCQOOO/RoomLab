import type {Furniture,FurniturePlacement,Point} from '../models/project'
import {newPlacement} from './furniture'
export interface FurnitureSet {id:string;name:string;items:{resourceId:string;x:number;y:number;rotation:number}[]}
export async function loadFurnitureSets(signal?:AbortSignal):Promise<FurnitureSet[]>{
 const r=await fetch(import.meta.env.BASE_URL+'data/furniture-sets.json',{signal})
 if(!r.ok)throw new Error('套装加载失败：HTTP '+r.status)
 const data:unknown=await r.json()
 if(!Array.isArray(data)||!data.every(s=>s&&typeof s.id==='string'&&typeof s.name==='string'&&Array.isArray(s.items)&&s.items.length>0&&s.items.every((i:FurnitureSet['items'][number])=>i&&typeof i.resourceId==='string'&&[i.x,i.y,i.rotation].every(Number.isFinite))))throw new Error('套装格式错误')
 return data as FurnitureSet[]
}
// 套装绕放置点整体旋转，放置后各物件可以独立编辑。
export function instantiateSet(set:FurnitureSet,resources:readonly Furniture[],origin:Point,angle:number):FurniturePlacement[]{
 const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 return set.items.map(i=>{const r=resources.find(r=>r.id===i.resourceId);if(!r)throw new Error('套装资源缺失：'+i.resourceId);return {...newPlacement(r,{x:origin.x+i.x*c-i.y*s,y:origin.y+i.x*s+i.y*c}),rotation:(i.rotation+angle)%360}})
}
