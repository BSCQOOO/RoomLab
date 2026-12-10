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
// Figure/ground from a residential frontage and a stair-core recess. Facilities
// are packed before the residual public room, not generated from a corridor grid.
type Rect={x0:number;y0:number;x1:number;y1:number}
const corners=({x0,y0,x1,y1}:Rect):Point[]=>[{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}]
function remainder(outer:Rect,cutouts:Rect[]){
 const xs=[...new Set([outer.x0,outer.x1,...cutouts.flatMap(r=>[r.x0,r.x1])])].sort((a,b)=>a-b)
 const ys=[...new Set([outer.y0,outer.y1,...cutouts.flatMap(r=>[r.y0,r.y1])])].sort((a,b)=>a-b)
 const key=(p:Point)=>p.x+','+p.y
 const edges=new Map<string,[Point,Point]>()
 let inside:Point|undefined,biggest=0
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
  const [x0,x1]=xs.slice(i,i+2),[y0,y1]=ys.slice(j,j+2),x=(x0+x1)/2,y=(y0+y1)/2
  if(cutouts.some(r=>x>r.x0&&x<r.x1&&y>r.y0&&y<r.y1))continue
  const cell=(x1-x0)*(y1-y0)
  if(cell>biggest){biggest=cell;inside={x,y}}
  const face=corners({x0,y0,x1,y1})
  face.forEach((a,k)=>{
   const b=face[(k+1)%4],back=key(b)+'>'+key(a)
   if(!edges.delete(back))edges.set(key(a)+'>'+key(b),[a,b])
  })
 }
 if(!inside||!edges.size)throw Error('缺少公共活动空间')
 const from=new Map([...edges.values()].map(edge=>[key(edge[0]),edge[1]]))
 const first=edges.values().next().value![0],ring=[first]
 let node=from.get(key(first))
 while(node&&key(node)!==key(first)&&ring.length<edges.size){ring.push(node);node=from.get(key(node))}
 if(!node||ring.length!==edges.size)throw Error('公共区必须连续')
 // Use whole runs for furniture poses; the wall graph later subdivides at T junctions.
 const polygon=ring.filter((p,i)=>{const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length];return (p.x-a.x)*(b.y-p.y)!==(p.y-a.y)*(b.x-p.x)})
 return {polygon,inside}
}
function spec(area:number,seed:number,variant:number){
 const next=random(seed),flip=next()<.5
 const bedrooms=area<55?1:area<80?2:area<128?3:4
 const eastBed=bedrooms>=3||bedrooms===2&&area>=68&&variant===2
 const serviceWing=variant===1||bedrooms===4&&(area<146||variant===2)
 const balcony=area>=45
 const west=bedrooms===1?274+next()*22:bedrooms===2?288+next()*33:area<110?304+next()*22:337+next()*41
 const westCount=bedrooms-Number(eastBed)
 const kitchenWidth=area<48?204+next()*13:area<65?215+next()*22:area<100?208+next()*30:245+next()*35
 const eastWidth=eastBed?(area<90?258+next()*14:282+next()*43):0
 const baseKitchenH=area<48?222+next()*22:area<85?249+next()*24:280+next()*36
 const bathH=area<50?190:area<75?184+next()*12:190+next()*34
 const recess=variant===0?32+next()*17:variant===1?49+next()*19:71+next()*18
 const foyerW=area<48?146+next()*6:155+next()*16
 const foyerEnd=recess+(area<55?126:138)+next()*8
 const kitchenH=serviceWing?Math.max(baseKitchenH,foyerEnd+113):baseKitchenH
 const balconyW=balcony?(area<58?239+next()*32:area<100?293+next()*51:344+next()*75):0
 const balconyH=balcony?(area<70?112+next()*13:132+next()*23):0
 const westMinimum=westCount*(bedrooms===1?281:258)
 const lowerDepth=Math.max(
   westMinimum+(serviceWing?0:bathH)+19,
   kitchenH+(serviceWing?bathH:0)+(eastBed?281:0)+8,
   foyerEnd+260
 )
 const bathInset=serviceWing?0:west-Math.min(west,area<50?189:205+next()*17)
 const housing=area*10000+recess*foyerW+bathInset*bathH-balconyW*balconyH
 const minW=Math.max(west+kitchenWidth+foyerW,west+eastWidth+Math.max(balconyW+12,area<48?285:310))
 const preferred=Math.sqrt(housing)*(variant===2?1.095:variant===0?1.01:0.95)+(next()-.5)*25
 const width=Math.max(minW,Math.min(preferred,(housing-recess*minW)/(lowerDepth-recess)))
 const depth=(housing+recess*(width-west-kitchenWidth-foyerW))/width
 if(depth+0.001<lowerDepth)throw Error('开间和进深不足')
 const rooms:RoomSpec[]=[],openings:OpeningSpec[]=[],cuts:Rect[]=[]
 const hall='玄关',living='客餐厅',bath='卫浴',kitchen='厨房',terrace='阳台'
 const names=bedrooms===1?['卧室']:['主卧','次卧','第三卧室','第四卧室']
 const reflect=(p:Point):Point=>({x:flip?width-p.x:p.x,y:p.y})
 function add(name:string,use:Use,polygon:Point[],inside:Point){
  const points=polygon.map(reflect)
  if(flip)points.reverse()
  rooms.push({name,use,polygon:points,inside:reflect(inside)})
 }
 function box(name:string,use:Use,x0:number,y0:number,x1:number,y1:number,cut=true){
  const r={x0,y0,x1,y1}
  if(cut)cuts.push(r)
  add(name,use,corners(r),{x:(x0+x1)/2,y:(y0+y1)/2})
 }
 function port(from:string|null,to:string,x:number,y:number,w:number,kind:OpeningKind='swing'){
  openings.push({...reflect({x,y}),from,to,width:w,kind})
 }
 const win=(to:string,x:number,y:number,w:number)=>port(null,to,x,y,w,'window')
 const kitchenX=width-kitchenWidth
 // Allocate all excess width to the public room; the entry is only a small
 // recess in the corridor-side façade, not an arbitrary bite into the living elevation.
 // Extend the entry to the kitchen wall so there is no unusable leftover pocket.
 const foyerX1=kitchenX, entryX=west+foyerW
 box(hall,'circulation',west,recess,foyerX1,foyerEnd)
 cuts.push({x0:west,y0:0,x1:foyerX1,y1:recess})
 port(null,hall,(west+entryX)/2,recess,94)
 port(hall,living,(west+entryX)/2,foyerEnd,Math.min(126,foyerW-20),'opening')
 box(kitchen,'kitchen',kitchenX,0,width,kitchenH)
 // Prefer a service door by the dining side, not off a bedroom passage.
 if(variant===2)port(hall,kitchen,kitchenX,(recess+foyerEnd)/2,83,'sliding')
 else if(serviceWing)port(living,kitchen,kitchenX,kitchenH-52,86,'sliding')
 else port(living,kitchen,kitchenX+kitchenWidth*.52,kitchenH,86,'sliding')
 win(kitchen,kitchenX+kitchenWidth*.53,0,Math.min(110,kitchenWidth-35))
 const wetPos=westCount===1?0:variant===2&&westCount===2?0:1
 const alcove='卧室过厅', hasAlcove=!serviceWing&&wetPos===1&&area>=72
 const free=depth-(serviceWing?0:bathH)-westCount*258
 const shares=Array.from({length:westCount},(_,i)=>i===westCount-1?1.25:1)
 let bottom=0
 for(let i=0;i<=westCount;i++){
  if(!serviceWing&&i===wetPos){
   box(bath,'bathroom',bathInset,bottom,west,bottom+bathH)
   const doorY=bottom+Math.max(53,bathH*.56)
   // Avoid crossing the T between the entry and the public room.
   const y=bottom===0?Math.min(bathH-46,foyerEnd-49):doorY
   if(bottom===0&&y>=recess+47)port(hall,bath,west,y,76,'sliding')
   else if(bottom===0)throw Error('卫浴门与入户位置冲突')
   else if(hasAlcove){
    const a=bottom+bathH
    box(alcove,'circulation',west,a-108,west+129,a+108)
    port(living,alcove,west+129,a,100,'opening')
    port(alcove,bath,west,a-54,76,'sliding')
   }else port(living,bath,west,doorY,76,'sliding')
   win(bath,bathInset,bottom+bathH*.53,66)
   bottom+=bathH
  }
  if(i===westCount)break
  const h=i===westCount-1?depth-bottom:258+free*shares[i]/shares.reduce((a,b)=>a+b,0)
  const name=i===westCount-1?names[0]:names[i+1]
  box(name,'bedroom',0,bottom,west,bottom+h)
  const viaAlcove=hasAlcove&&i===wetPos
  const y=bottom===0?Math.max(foyerEnd+53,h*.79):bottom+(viaAlcove?56:h*.32)
  port(viaAlcove?alcove:living,name,west,y,82)
  if(i===westCount-1)win(name,west*.51,depth,Math.min(192,west-48))
  else if(i===0&&bottom===0)win(name,west*.47,0,Math.min(155,west-48))
  else win(name,0,bottom+h*.63,142)
  bottom+=h
 }
 if(eastBed){
  const h=Math.min(depth-kitchenH-(serviceWing?bathH:0)-14,Math.max(282,Math.min(depth*.36,380)))
  const name=names[bedrooms-1]
  box(name,'bedroom',width-eastWidth,depth-h,width,depth)
  port(living,name,width-eastWidth,depth-h+57,82)
  win(name,width-eastWidth*.5,depth,Math.min(152,eastWidth-46))
 }
 if(serviceWing){
  // An exterior wet core shares the kitchen plumbing line.
  box(bath,'bathroom',kitchenX,kitchenH,width,kitchenH+bathH)
  port(living,bath,kitchenX,kitchenH+bathH*.54,76,'sliding')
  win(bath,width,kitchenH+bathH*.54,67)
 }
 const pub=remainder({x0:west,y0:0,x1:width,y1:depth},cuts.filter(r=>r.x0>=west))
 add(living,'living',pub.polygon,pub.inside)
 const front=width-eastWidth-west
 rooms[rooms.length-1].zones={lounge:reflect({x:west+front*.5,y:depth-155}),dining:reflect({x:Math.max(west+142,kitchenX-49),y:Math.max(foyerEnd+98,kitchenH+82)})}
 if(balcony){
  const x=west+(front-balconyW)*(variant===2?.83:.53)
  box(terrace,'balcony',x,depth,x+balconyW,depth+balconyH,false)
  port(living,terrace,x+balconyW/2,depth,Math.min(balconyW-23,200),'sliding')
  port(null,terrace,x+balconyW/2,depth+balconyH,Math.min(balconyW-24,215),'floorWindow')
 }else win(living,west+front*.52,depth,Math.min(198,front-36))
 const suffix=variant===2?(eastBed?'双卧临主立面':'玄关通厨房'):serviceWing?'厨卫同侧':hasAlcove?'带卧室过厅':'客厅连阳台'
 const label=['','一居','两居','三居','四居'][bedrooms]+' · '+(!balcony&&suffix==='客厅连阳台'?'客厅临窗':suffix)
 return {template:{id:'generated-'+seed,name:label,rooms,openings,pieces:[]} satisfies HomeTemplate,bedrooms,label}
}

export function generateAreaOptions(range:AreaRange,resources:readonly Furniture[],furnished=true,seed=1):GeneratedHome[]{
 validHomeRange(range)
 const choices:GeneratedHome[]=[]
 const areas=[.20,.50,.80].map(t=>Math.min(range.max,Math.max(range.min,Math.round((range.min+(range.max-range.min)*t)*10)/10)))
 for(const [index,area] of areas.entries()){
  let best:GeneratedHome|undefined
  let lastError:unknown
  for(let i=0;i<14;i++){
   const value=(seed+index*7919+i*79163)|0
   try{
    const {template,bedrooms,label}=spec(area,value,i<9?index:(index+1)%3)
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
