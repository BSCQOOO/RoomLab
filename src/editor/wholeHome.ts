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
export const homeTemplates:HomeTemplate[]=[
 {id:'one-l',name:'一居 · L 形公寓',rooms:[rect('卧室','bedroom',0,0,400,300),rect('卫浴','bathroom',400,0,200,300),rect('厨房','kitchen',600,0,300,300),room('客餐厅','living',[[0,300],[900,300],[900,550],[650,550],[650,700],[0,700]],{x:350,y:500})],openings:[door(200,300),door(500,300,80),door(750,300),door(0,500),win(200,0),win(750,0),win(350,700,160),win(900,425)]},
 {id:'two-angle',name:'两居 · 斜角户型',rooms:[rect('主卧','bedroom',0,0,400,350),rect('次卧','bedroom',400,0,400,350),rect('卫浴','bathroom',800,100,250,250),rect('厨房','kitchen',0,350,280,350),room('客餐厅','living',[[280,350],[1050,350],[1050,540],[900,700],[280,700]],{x:650,y:530})],openings:[door(340,350,80),door(600,350),door(925,350,80),door(280,520),door(750,700),win(200,0,150),win(600,0,150),win(0,530),win(975,620,100)]},
 {id:'three-notch',name:'三居 · 凹凸户型',rooms:[rect('主卧','bedroom',0,0,350,350),rect('次卧','bedroom',350,0,350,350),rect('第三卧室','bedroom',700,0,350,350),rect('卫浴','bathroom',-250,350,250,250),rect('厨房','kitchen',1050,350,300,400),room('客餐厅','living',[[0,350],[1050,350],[1050,750],[200,750],[200,600],[0,600]],{x:600,y:550})],openings:[door(175,350),door(525,350),door(875,350),door(0,475,80),door(1050,550),door(800,750),win(175,0),win(525,0),win(875,0),win(1200,750),win(450,750,160)]}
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
 if(furnished)for(const {room,spec} of named){const s=suggestLayout(room,walls,openings,furniture,resources,spec.use);furniture.push(...s.items);skipped.push(...s.skipped.map(n=>spec.name+'：'+n))}
 return {walls,openings,furniture,roomNames,skipped}
}
