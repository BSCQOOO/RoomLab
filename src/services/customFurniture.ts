import type {Furniture} from '../models/project'
import {shapes} from '../editor/furniture'
const KEY='roomlab.customFurniture.v1'
export function validateResource(r:Furniture){
 if(!r||typeof r.id!=='string'||!r.id||typeof r.name!=='string'||!r.name.trim()||r.name.length>60||r.category!=='自定义'||!shapes.includes(r.shape)||!/^#[0-9a-f]{6}$/i.test(r.color)||![r.width,r.depth].every(n=>Number.isFinite(n)&&n>=5&&n<=2000))throw new Error('自定义家具格式无效')
}
export function loadCustomFurniture():Furniture[]{
 const raw=localStorage.getItem(KEY);if(!raw)return []
 const list:unknown=JSON.parse(raw)
 if(!Array.isArray(list))throw new Error('自定义资源存储格式错误')
 for(const item of list)validateResource(item)
 if(new Set(list.map(r=>r.id)).size!==list.length)throw new Error('自定义资源编号重复')
 return list as Furniture[]
}
export function saveCustomFurniture(r:Furniture){validateResource(r);const list=loadCustomFurniture();if(list.some(x=>x.id===r.id))throw new Error('资源编号重复');localStorage.setItem(KEY,JSON.stringify([...list,r]))}
export function removeCustomFurniture(id:string){localStorage.setItem(KEY,JSON.stringify(loadCustomFurniture().filter(r=>r.id!==id)))}
