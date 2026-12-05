import type {Wall,FurniturePlacement,Opening,Point} from '../models/project'
import {corners} from './spatialAnalysis'
export interface PreviewPlan{walls:readonly Wall[];furniture:readonly FurniturePlacement[];openings:readonly Opening[];roomNames?:Readonly<Record<string,string>>}
export function planBounds(plans:readonly PreviewPlan[],minimumPadding=40){
 const points:Point[]=plans.flatMap(p=>[...p.walls.flatMap(w=>[w.start,w.end]),...p.furniture.flatMap(corners)])
 if(!points.length)return '-100 -100 1000 700'
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(100,Math.max(...xs)-x),h=Math.max(100,Math.max(...ys)-y),pad=Math.max(minimumPadding,Math.max(w,h)*.1)
 return [x-pad,y-pad,w+2*pad,h+2*pad].join(' ')
}
