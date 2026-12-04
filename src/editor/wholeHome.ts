import type {Furniture,Wall,Point,Opening,OpeningKind,FurniturePlacement} from '../models/project'
import {detectRooms,normalizeWalls,pointInRoom,projectPoint,distance,signedArea} from './geometry'
import {openingAt,validOpening} from './openings'
import {suggestLayout} from './layoutSuggestions'
import {newId} from '../services/ids'
type RoomSpec={name:string;use:string;polygon:Point[];inside:Point}
type OpeningSpec={x:number;y:number;kind:OpeningKind;width:number}
export interface HomeTemplate{id:string;name:string;rooms:RoomSpec[];openings:OpeningSpec[]}
function room(name:string,use:string,coords:number[][],inside:Point):RoomSpec{return {name,use,polygon:coords.map(([x,y])=>({x,y})),inside}}
function rect(name:string,use:string,x:number,y:number,w:number,h:number){return room(name,use,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{x:x+w/2,y:y+h/2})}
const door=(x:number,y:number,width=90):OpeningSpec=>({x,y,width,kind:'swing'})
const win=(x:number,y:number,width=120):OpeningSpec=>({x,y,width,kind:'window'})
// Original editable layouts inspired by real apartment plans with entry/hall circulation,
// differentiated living/sleeping zones and exterior windows. Not traced construction drawings.
export const homeTemplates:HomeTemplate[]=[
 {id:'one-l',name:'一居 · L 形公寓',rooms:[
 rect('卧室','bedroom',0,0,360,350),rect('卫浴','bathroom',360,0,210,230),rect('玄关','circulation',360,230,210,120),rect('厨房','kitchen',570,0,280,350),
 room('客餐厅','living',[[0,350],[850,350],[850,650],[560,650],[560,730],[0,730]],{x:420,y:510}),rect('阳台','circulation',0,730,360,120)
 ],openings:[door(360,290,80),door(465,230,80),door(570,290,80),door(465,350,90),door(0,510,90),win(180,0,150),win(710,0),win(850,500,150),{x:180,y:730,kind:'sliding',width:180},win(180,850,180)]},
 {id:'two-angle',name:'两居 · 斜角户型',rooms:[
 rect('主卧','bedroom',0,0,400,350),rect('次卧','bedroom',400,0,400,350),rect('卫浴','bathroom',800,100,250,250),rect('玄关走廊','circulation',0,350,1050,120),rect('厨房','kitchen',0,470,280,330),
 room('客餐厅','living',[[280,470],[1050,470],[1050,640],[900,800],[280,800]],{x:650,y:620})
 ],openings:[door(200,350),door(600,350),door(925,350,80),door(0,410,90),door(140,470,80),{x:650,y:470,kind:'opening',width:180},win(200,0,150),win(600,0,150),win(0,650),win(975,720,100),win(600,800,180)]},
 {id:'three-notch',name:'三居 · 凹凸户型',rooms:[
 rect('主卧','bedroom',0,0,350,350),rect('次卧','bedroom',350,0,350,350),rect('第三卧室','bedroom',700,0,350,350),rect('走廊','circulation',0,350,1050,120),rect('卫浴','bathroom',-250,350,250,250),rect('厨房','kitchen',1050,350,300,500),
 room('客餐厅','living',[[0,470],[1050,470],[1050,850],[200,850],[200,600],[0,600]],{x:600,y:650}),rect('阳台','circulation',350,850,500,130)
 ],openings:[door(175,350),door(525,350),door(875,350),door(0,410,80),door(1050,410,80),{x:600,y:470,kind:'opening',width:180},door(200,690,90),win(175,0,150),win(525,0,150),win(875,0,80),win(1200,850),{x:600,y:850,kind:'sliding',width:200},win(600,980,220),win(1350,660,120)]}
]
export function homeArea(template:HomeTemplate){return template.rooms.reduce((sum,r)=>sum+Math.abs(signedArea(r.polygon))/10000,0)}
export function generateWholeHome(id:string,targetArea:number,resources:readonly Furniture[],furnished=true){
 const template=homeTemplates.find(t=>t.id===id);if(!template)throw new Error('未知户型')
 const base=homeArea(template)
 if(!Number.isFinite(targetArea)||targetArea<base*.9||targetArea>base*1.5)throw new Error('目标面积须在模板面积的 90%–150% 内')
 const factor=Math.sqrt(targetArea/base),scale=(p:Point)=>({x:Math.round(p.x*factor*1000)/1000,y:Math.round(p.y*factor*1000)/1000})
 const walls=normalizeWalls(template.rooms.flatMap(r=>r.polygon.map((p,i):Wall=>({id:newId(),start:scale(p),end:scale(r.polygon[(i+1)%r.polygon.length]),thickness:12}))))
 const rooms=detectRooms(walls),roomNames:Record<string,string>={},named:{room:typeof rooms[number];spec:RoomSpec}[]=[]
 if(rooms.length!==template.rooms.length)throw new Error('户型房间拓扑校验失败')
 for(const spec of template.rooms){const r=rooms.find(r=>pointInRoom(scale(spec.inside),r));if(!r||roomNames[r.id])throw new Error('房间匹配失败');roomNames[r.id]=spec.name;named.push({room:r,spec})}
 const openings:Opening[]=[]
 for(const spec of template.openings){const p=scale(spec),w=walls.find(w=>distance(p,projectPoint(p,w.start,w.end).point)<.02&&distance(w.start,w.end)>=spec.width+2);if(!w)throw new Error('门窗定位失败');const o=openingAt(p,w,spec.kind,spec.width);validOpening(o,walls,openings);openings.push(o)}
 const furniture:FurniturePlacement[]=[],skipped:string[]=[]
 if(furnished)for(const {room,spec} of named){if(spec.use==='circulation')continue;const s=suggestLayout(room,walls,openings,furniture,resources,spec.use);furniture.push(...s.items);skipped.push(...s.skipped.map(n=>spec.name+'：'+n))}
 return {walls,openings,furniture,roomNames,skipped}
}
