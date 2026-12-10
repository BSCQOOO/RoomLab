import type {Furniture, OpeningKind, Point} from '../models/project'
import {assembleWholeHome} from './wholeHome'
import type {HomeTemplate, OpeningSpec, RoomSpec, Use} from './wholeHomeTemplates'
import {furnishGeneratedRoom} from './parametricFurniture'

export const homeAreaLimits={min:38,max:180}
export type AreaRange={min:number;max:number}
export type GeneratedHome=ReturnType<typeof assembleWholeHome>&{label:string;area:number;bedrooms:number;seed:number}
export function validHomeRange({min,max}:AreaRange){
 if(!Number.isFinite(min)||!Number.isFinite(max)||min>max||min<homeAreaLimits.min||max>homeAreaLimits.max)throw Error('请输入 38–180 m² 内从小到大的面积区间')
}
function random(seed:number){
 let state=seed|0
 return ()=>{state=(state+0x6D2B79F5)|0;let n=Math.imul(state^(state>>>15),state|1);n^=n+Math.imul(n^(n>>>7),n|61);return ((n^(n>>>14))>>>0)/4294967296}
}
function spec(area:number,seed:number,fromHall:boolean,compact:boolean){
 const next=random(seed),flip=next()<.5,balcony=area>=44&&next()>.25&&!compact
 const bedrooms=area<57?1:area<84?2:area<126?3:4
 const widths0=Array.from({length:bedrooms},(_,i)=>i===0?290:247)
 const bathMin=170, minWidth=widths0.reduce((x,y)=>x+y,0)+bathMin
 const width=Math.max(minWidth+12,Math.min(area*10000/665,Math.sqrt(area*10000)*(.89+next()*.13)))
 const desiredPrivateH=Math.max(263,Math.min(385,width*(.32+next()*.07))),hallH=area<48?118:123+Math.floor(next()*23)
 const bathW=bathMin+(width-minWidth)*(.21+next()*.04)
 const grow=width-bathW-widths0.reduce((x,y)=>x+y,0)
 const weights=widths0.map((_,i)=>.78+next()*.48+(i===0?.42:0)),sum=weights.reduce((a,b)=>a+b,0)
 const widths=widths0.map((w,i)=>w+grow*weights[i]/sum)
 const kitchenW=Math.max(172,Math.min(368,width*(.29+next()*.15)))
 const extra=area>=110&&next()>.27,balH=balcony?122+next()*49:0
 const livingW=width-kitchenW,balW=balcony?Math.min(livingW-28,255+next()*160):0,balX=kitchenW+(livingW-balW)*.48
 const chamfer=!balcony&&area>=48&&next()>.35?Math.min(80,livingW*.16):0
 const depth=(area*10000-balH*balW+chamfer*chamfer/2)/width
 const privateH=Math.max(253,Math.min(desiredPrivateH,depth-hallH-263)),publicY=privateH+hallH
 if(depth-publicY<240)throw Error('无法为公共区保留足够的进深')
 const rooms:RoomSpec[]=[],openings:OpeningSpec[]=[]
 const xform=(x:number)=>flip?width-x:x
 function polygon(name:string,use:Use,coords:[number,number][],inside:Point){
  const polygon=coords.map(([x,y])=>({x:xform(x),y}));if(flip)polygon.reverse()
  rooms.push({name,use,polygon,inside:{x:xform(inside.x),y:inside.y}})
 }
 function box(name:string,use:Use,x:number,y:number,w:number,h:number){polygon(name,use,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{x:x+w/2,y:y+h/2})}
 function port(from:string|null,to:string,x:number,y:number,w:number,kind:OpeningKind='swing'){
  openings.push({from,to,x:xform(x),y,width:w,kind})
 }
 const hall='玄关走廊',living='客餐厅',bath='卫浴',kitchen='厨房'
 box(hall,'circulation',0,privateH,width,hallH)
 port(null,hall,0,privateH+hallH/2,92)
 const wetFirst=next()<.5
 if(wetFirst){box(bath,'bathroom',0,0,bathW,privateH);port(hall,bath,bathW*.64,privateH,78);port(null,bath,bathW/2,0,60,'window')}
 let x=wetFirst?bathW:0
 const bedNames=bedrooms===1?['卧室']:['主卧','次卧','第三卧室','第四卧室']
 widths.forEach((w,i)=>{
  const name=bedNames[i];box(name,'bedroom',x,0,w,privateH)
  port(hall,name,x+w*(.54+next()*.12),privateH,82)
  port(null,name,x+w/2,0,Math.min(178,w*.54),'window')
  x+=w
 })
 if(!wetFirst){box(bath,'bathroom',x,0,width-x,privateH);port(hall,bath,x+(width-x)*.64,privateH,78);port(null,bath,x+(width-x)/2,0,60,'window')}
 const serviceH=extra?(depth-publicY)*.52:depth-publicY
 box(kitchen,'kitchen',0,publicY,kitchenW,serviceH)
 if(extra){
  const powder='次卫';box(powder,'bathroom',0,publicY+serviceH,kitchenW,depth-publicY-serviceH)
  port(living,powder,kitchenW,publicY+serviceH+(depth-publicY-serviceH)*.52,78)
  port(null,powder,0,publicY+serviceH+(depth-publicY-serviceH)*.60,68,'window')
 }
 const livingCoords:[number,number][]=chamfer?[[kitchenW,publicY],[width,publicY],[width,depth-chamfer],[width-chamfer,depth],[kitchenW,depth]]:[[kitchenW,publicY],[width,publicY],[width,depth],[kitchenW,depth]]
 polygon(living,'living',livingCoords,{x:kitchenW+livingW/2,y:(publicY+depth)/2})
 port(hall,living,kitchenW+livingW*.61,publicY,128,'opening')
 if(fromHall)port(hall,kitchen,kitchenW*.53,publicY,90,'opening')
 else port(living,kitchen,kitchenW,publicY+serviceH*.51,96,'opening')
 port(null,kitchen,0,publicY+serviceH*.57,94,'window')
 port(null,living,width,publicY+(depth-publicY-chamfer)*.49,120,'window')
 if(balcony){
  box('阳台','balcony',balX,depth,balW,balH)
  port(living,'阳台',balX+balW/2,depth,Math.min(155,balW-20),'sliding')
  port(null,'阳台',balX+balW/2,depth+balH,Math.min(174,balW-20),'floorWindow')
 }
 const label=['','一居','两居','三居','四居'][bedrooms]+' · '+(fromHall?'独立厨房':balcony?'带阳台':chamfer?'斜角客厅':extra?'双卫':'客餐一体')
 return {template:{id:'generated-'+seed,name:label,rooms,openings,pieces:[]} satisfies HomeTemplate,bedrooms,label}
}

export function generateAreaOptions(range:AreaRange,resources:readonly Furniture[],furnished=true,seed=1):GeneratedHome[]{
 validHomeRange(range)
 const choices:GeneratedHome[]=[]
 const areas=[.20,.50,.80].map(t=>Math.min(range.max,Math.max(range.min,Math.round((range.min+(range.max-range.min)*t)*10)/10)))
 for(const [index,area] of areas.entries()){
  let best:GeneratedHome|undefined
  let lastError:unknown
  for(let i=0;i<7;i++){
   const value=(seed+index*7919+i*79163)|0
   try{
    const {template,bedrooms,label}=spec(area,value,index===1,i>=4)
    const plan=assembleWholeHome(template,area,resources,furnished,furnishGeneratedRoom)
    const candidate={...plan,area,bedrooms,label,seed:value}
    if(!best||candidate.skipped.length<best.skipped.length||candidate.skipped.length===best.skipped.length&&candidate.furniture.length>best.furniture.length)best=candidate
    if(!best.skipped.length)break
   }catch(e){lastError=e}
  }
  if(!best)throw lastError??Error('目前没有符合面积和动线的户型')
  choices.push(best)
 }
 return choices
}
