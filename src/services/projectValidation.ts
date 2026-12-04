import type {Project,ProjectSnapshot,Wall,Opening,FurniturePlacement,CanvasBackground} from '../models/project'
import {detectRooms} from '../editor/geometry'
import {validOpening} from '../editor/openings'
import {validFurniture} from '../editor/furniture'
export const copyData=<T>(value:T):T=>JSON.parse(JSON.stringify(value)) as T
function record(v:unknown):Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('记录格式无效');return v as Record<string,unknown>}
function name(v:unknown){if(typeof v!=='string'||!v.trim()||v.length>60)throw new Error('名称须为 1–60 个字符');return v}
function id(v:unknown){if(typeof v!=='string'||!v||v.length>200)throw new Error('编号无效');return v}
function date(v:unknown){if(typeof v!=='string'||!Number.isFinite(Date.parse(v)))throw new Error('日期无效');return v}
function unique(items:{id:string}[]){if(new Set(items.map(x=>x.id)).size!==items.length)throw new Error('记录编号重复')}
function array(v:unknown,max:number){if(!Array.isArray(v)||v.length>max)throw new Error('数据列表无效或超出容量限制');return v as unknown[]}
function point(v:unknown){const p=record(v);if(typeof p.x!=='number'||typeof p.y!=='number'||![p.x,p.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=100000))throw new Error('坐标无效');return {x:p.x,y:p.y}}
export function validatePlan(raw:unknown){
 const v=record(raw)
 const walls:Wall[]=array(v.walls,2000).map(raw=>{const w=record(raw),start=point(w.start),end=point(w.end),thickness=w.thickness;if(typeof thickness!=='number'||!Number.isFinite(thickness)||thickness<5||thickness>60||Math.hypot(end.x-start.x,end.y-start.y)<.001)throw new Error('墙体尺寸无效');return {id:id(w.id),start,end,thickness}})
 unique(walls)
 const openings:Opening[]=array(v.openings??[],2000).map(raw=>{const o=record(raw);return {id:id(o.id),wallId:id(o.wallId),kind:o.kind,width:o.width,offset:o.offset,open:o.open,side:o.side} as Opening})
 unique(openings);for(const o of openings)validOpening(o,walls,openings)
 const furniture:FurniturePlacement[]=array(v.furniture,3000).map(raw=>{const f=record(raw),r=record(f.resource);const item={id:id(f.id),resourceId:id(f.resourceId),resource:{id:id(r.id),name:name(r.name),category:name(r.category),shape:r.shape,color:r.color,width:r.width,depth:r.depth},position:point(f.position),rotation:f.rotation,width:f.width,depth:f.depth} as FurniturePlacement
 if(item.resource!.id!==item.resourceId||![item.resource!.width,item.resource!.depth].every(n=>Number.isFinite(n)&&n>=5&&n<=2000))throw new Error('家具资源尺寸或编号无效')
 validFurniture(item);return item})
 unique(furniture);let roomNames:Record<string,string>|undefined
 if(v.roomNames!==undefined){const raw=record(v.roomNames),ids=new Set(detectRooms(walls).map(r=>r.id));roomNames={};for(const [k,val] of Object.entries(raw)){if(!ids.has(k))throw new Error('房间名称关联无效');roomNames[k]=name(val)}}
 return {walls,openings,furniture,...(roomNames===undefined?{}:{roomNames})}
}
export function validateBackground(raw:unknown):CanvasBackground{
 const b=record(raw)
 if(typeof b.color!=='string'||!/^#[0-9a-f]{6}$/i.test(b.color)||!['grid','dots','plain'].includes(String(b.pattern)))throw new Error('画布背景格式无效')
 return {color:b.color,pattern:b.pattern as CanvasBackground['pattern']}
}
export function validateProject(raw:unknown):Project{
 const p=record(raw),plan=validatePlan(p)
 const snapshots:ProjectSnapshot[]=array(p.snapshots??[],20).map(raw=>{const s=record(raw);return {id:id(s.id),name:name(s.name),createdAt:date(s.createdAt),...validatePlan(s)}})
 unique(snapshots)
 return {id:id(p.id),name:name(p.name),updatedAt:date(p.updatedAt),...plan,snapshots,...(p.background===undefined?{}:{background:validateBackground(p.background)})}
}
export function parseProjectFile(text:string):Project{
 if(text.length>8_000_000)throw new Error('文件过大（最大 8 MB）')
 const data=record(JSON.parse(text));if(data.format!=='roomlab-project'||data.schemaVersion!==1)throw new Error('不支持的方案文件格式或版本')
 return validateProject(data.project)
}
export function exportProjectText(project:Project){return JSON.stringify({format:'roomlab-project',schemaVersion:1,project},null,2)}
