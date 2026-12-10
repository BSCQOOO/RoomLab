import type {Furniture, FurniturePlacement, Point} from '../models/project'
import {newPlacement} from './furniture'
import type {RoomSpec} from './wholeHomeTemplates'
import type {makeRoomAccess} from './wholeHomeAccess'

type Access=ReturnType<typeof makeRoomAccess>
type Pose=Point&{rotation:number}
const shapes={
 bedroom:[['bed-oak','bed-compact','bed-single'],['wardrobe-white','wardrobe-compact'],['nightstand-narrow-walnut'],['desk-work','desk-compact']],
 bathroom:[['shower-compact','shower-glass'],['sink-compact','sink-oak'],['toilet-white']],
 kitchen:[['counter-sink','counter-compact'],['stove-electric'],['fridge-white'],['cabinet-kitchen']],
 living:[['sofa-gray','sofa-compact','armchair-boucle'],['dining-stone','dining-compact'],['coffee-oak','coffee-stone'],['tv-walnut'],['chair-oak'],['chair-oak']],
 balcony:[['plant-olive','plant-ceramic-small','plant-small'],['chair-lounge']],
 circulation:[]
} as const
const essential={bedroom:2,bathroom:3,kitchen:3,living:2,balcony:0,circulation:0}
const cardinal=[0,90,180,270]
function bounds(room:RoomSpec){
 const xs=room.polygon.map(p=>p.x),ys=room.polygon.map(p=>p.y)
 return {left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)}
}
function wallPoses(room:RoomSpec,item:Furniture):Pose[]{
 const result:Pose[]=[]
 // Face +Y in the item's local layout frame; do not put working fronts against the wall.
 for(const rotation of cardinal){
  const [nx,ny]=[[0,1],[-1,0],[0,-1],[1,0]][rotation/90]
  for(let i=0;i<room.polygon.length;i++){
   const a=room.polygon[i],b=room.polygon[(i+1)%room.polygon.length],dx=b.x-a.x,dy=b.y-a.y
   const l=Math.hypot(dx,dy);if(l<item.width+28||Math.abs((dx*nx+dy*ny)/l)>.03)continue
   // Our polygons are kept in positive orientation, so the left-hand normal is inward.
   if((-dy*nx+dx*ny)/l<.98)continue
   const inner=item.depth/2+13
   for(const f of [.50,.29,.71,.15,.85,.40,.60,.23,.77,.34,.66]){
    const d=Math.max(item.width/2+14,Math.min(l-item.width/2-14,l*f))
    result.push({x:a.x+dx*d/l+nx*inner,y:a.y+dy*d/l+ny*inner,rotation})
   }
  }
 }
 const seen=new Set<string>()
 return result.filter(p=>{const k=[p.x.toFixed(2),p.y.toFixed(2),p.rotation].join(',');if(seen.has(k))return false;seen.add(k);return true})
}
function facing(anchor:FurniturePlacement,gap:number,item:Furniture):Pose{
 const a=anchor.rotation*Math.PI/180,dist=anchor.depth/2+item.depth/2+gap
 return {x:anchor.position.x-Math.sin(a)*dist,y:anchor.position.y+Math.cos(a)*dist,rotation:anchor.rotation}
}
function relativeToDining(table:FurniturePlacement,item:Furniture,alternate=false):Pose[]{
 return (alternate?[2,3,0,1]:[0,1,2,3]).map(i=>{
  const rotation=(table.rotation+i*90)%360,a=rotation*Math.PI/180,span=i%2?table.width:table.depth
  const dist=span/2+item.depth/2+6
  return {x:table.position.x+Math.sin(a)*dist,y:table.position.y-Math.cos(a)*dist,rotation}
 })
}
function poses(room:RoomSpec,item:Furniture,items:FurniturePlacement[],idx:number):Pose[]{
 const p=wallPoses(room,item),b=bounds(room)
 if(room.use==='kitchen'){
  const sink=items.find(f=>f.resource?.shape==='counter')
  if(!sink)return p
  const along=(a:Pose)=>a.rotation===sink.rotation&&Math.abs(sink.rotation%180===0?a.y-sink.position.y:a.x-sink.position.x)<18
  const score=(a:Pose)=>{
   const distance=Math.hypot(a.x-sink.position.x,a.y-sink.position.y)
   // Leave a counter section between sink and hob; prefer a coherent cabinet run.
   const target=(sink.width+item.width)/2+(item.shape==='stove'?38:15)
   return (along(a)?0:120)+Math.abs(distance-target)
  }
  return p.sort((a,b)=>score(a)-score(b))
 }
 if(room.use!=='living')return p
 const sofa=items.find(f=>f.resource?.shape==='sofa'||f.resource?.shape==='armchair'),table=items.find(f=>f.resource?.shape==='dining'||f.resource?.shape==='table')
 if(room.zones&&['sofa','armchair'].includes(item.shape)){
  const anchor=room.zones.lounge
  const score=(a:Pose)=>Math.hypot(a.x-anchor.x,a.y-anchor.y)+((a.rotation%180===0)?130:0)
  return p.sort((a,b)=>score(a)-score(b))
 }
 if(item.shape==='chair'&&table)return relativeToDining(table,item,idx===5)
 if(item.shape==='coffee'&&sofa)return [85,68,61].map(distance=>facing(sofa,distance,item))
 if(item.shape==='tv'&&sofa)return p.filter(a=>(a.rotation+180)%360===sofa.rotation)
 if(item.shape==='dining'||item.shape==='table'){
  const candidates:Pose[]=[]
  for(const fx of [.29,.66,.50,.77])for(const fy of [.73,.37,.52,.58])for(const rotation of [0,90])
   candidates.push({x:b.left+(b.right-b.left)*fx,y:b.top+(b.bottom-b.top)*fy,rotation})
  if(room.zones){
   const anchor=room.zones.dining
   const score=(p:Pose)=>Math.hypot(p.x-anchor.x,p.y-anchor.y)
   candidates.push({...anchor,rotation:0},{...anchor,rotation:90})
   candidates.sort((a,b)=>score(a)-score(b))
  }else if(sofa)candidates.sort((a,b)=>Math.hypot(b.x-sofa.position.x,b.y-sofa.position.y)-Math.hypot(a.x-sofa.position.x,a.y-sofa.position.y))
  return [...candidates,...p]
 }
 return p
}
export function furnishGeneratedRoom(room:RoomSpec,access:Access,resources:ReadonlyMap<string,Furniture>){
 const items:FurniturePlacement[]=[],skipped:string[]=[]
 const use=room.use
 if(use==='kitchen'||use==='bedroom'){
  // Try the essentials together: placing the first piece greedily can
  // block the fridge or wardrobe even though a different position fits.
  let attempts=0
  const required=essential[use],rules:readonly (readonly string[])[]=shapes[use]
  const primary=room.name==='主卧'||room.name==='卧室'
  const core=use==='bedroom'&&!primary?[['bed-single','bed-compact'],rules[1]]:rules.slice(0,required)
  function combination(i:number):boolean{
   if(i===core.length)return true
   for(const id of core[i]){
    const asset=resources.get(id);if(!asset)continue
    let accepted=0
    for(const pose of poses(room,asset,items,i)){
     if(++attempts>1900)return false
     const f=newPlacement(asset,{x:pose.x,y:pose.y});f.rotation=pose.rotation
     if(!access.fits(f,items)||!access.accessible([...items,f]))continue
     items.push(f)
     if(combination(i+1))return true
     items.pop()
     if(++accepted>=14)break
    }
   }
   return false
  }
  if(combination(0)){
   for(let i=required;i<rules.length;i++)place(rules[i],i)
   return {items,skipped}
  }
  items.length=0
 }

 for(const [i,choices] of shapes[room.use].entries()){
  if(room.use==='living'&&i>=4&&!items.some(f=>f.resource?.shape==='dining'||f.resource?.shape==='table'))continue
  if(room.use==='bedroom'&&room.name!=='主卧'&&room.name!=='卧室'&&i===0){
   if(place(['bed-single','bed-compact'],i))continue
  }
  if(!place(choices,i)&&i<essential[room.use])skipped.push(room.name+'：'+(resources.get(choices[0])?.name??choices[0]))
 }
 return {items,skipped}
 function place(ids:readonly string[],index:number){
  for(const id of ids){
   const item=resources.get(id);if(!item)continue
   for(const {x,y,rotation} of poses(room,item,items,index)){
    const f=newPlacement(item,{x,y});f.rotation=rotation
    if(access.fits(f,items)&&access.accessible([...items,f])){items.push(f);return true}
   }
  }
  return false
 }
}
