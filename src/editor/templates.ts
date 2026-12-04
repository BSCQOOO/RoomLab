import {newId} from '../services/ids'
import type {Point,Wall} from '../models/project'
import {canonical,distance,key,normalizeWalls,projectPoint,signedArea} from './geometry'
export interface RoomTemplate{id:string;name:string;points:Point[]}
export async function loadTemplates(signal?:AbortSignal):Promise<RoomTemplate[]>{
 const response=await fetch(import.meta.env.BASE_URL+'data/templates.json',{signal})
 if(!response.ok)throw new Error('户型资源加载失败：HTTP '+response.status)
 const raw:unknown=await response.json()
 if(!Array.isArray(raw)||!raw.every(t=>t&&typeof t.id==='string'&&typeof t.name==='string'&&Array.isArray(t.points)&&t.points.length>=3&&t.points.length<=100&&t.points.every((p:Point)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y))&&new Set(t.points.map(key)).size===t.points.length&&Math.abs(signedArea(t.points))>1))throw new Error('户型模板格式无效')
 if(new Set(raw.map(t=>t.id)).size!==raw.length)throw new Error('户型模板编号重复')
 return raw as RoomTemplate[]
}
export function transformTemplate(t:RoomTemplate,origin:Point,angle:number):Point[]{
 const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),first=t.points[0]
 return t.points.map(p=>{const x=p.x-first.x,y=p.y-first.y;return canonical({x:origin.x+x*c-y*s,y:origin.y+x*s+y*c})})
}
// 比较全部角点与已有墙端点、边缘，优先完整角点重合。
export function placePreview(t:RoomTemplate,origin:Point,angle:number,walls:readonly Wall[],tolerance:number,snap:boolean):Point[]{
 let pts=transformTemplate(t,origin,angle)
 if(!snap)return pts
 let delta:Point|undefined,best=tolerance
 for(const p of pts)for(const w of walls)for(const q of [w.start,w.end]){
   const d=distance(p,q);if(d<best){best=d;delta={x:q.x-p.x,y:q.y-p.y}}
 }
 if(!delta)for(const p of pts)for(const w of walls){
   const q=projectPoint(p,w.start,w.end).point,d=distance(p,q);if(d<best){best=d;delta={x:q.x-p.x,y:q.y-p.y}}
 }
 if(delta){const d=delta;pts=pts.map(p=>canonical({x:p.x+d.x,y:p.y+d.y}))}
 return pts
}
export function mergeTemplate(walls:readonly Wall[],points:Point[],thickness:number):Wall[]{
 return normalizeWalls([...walls,...points.map((start,i)=>({id:newId(),start,end:points[(i+1)%points.length],thickness}))])
}
