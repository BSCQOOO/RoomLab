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
 closet:[['cabinet-wardrobe','wardrobe-white','wardrobe-compact'],['wardrobe-white','wardrobe-compact']],
 laundry:[['washer-front'],['cabinet-oak','bookshelf-oak']],
 study:[['desk-walnut','desk-work','desk-compact'],['bookshelf-dark','bookshelf-oak'],['chair-office','chair-oak']],
 circulation:[]
} as const
const essential={bedroom:2,bathroom:3,kitchen:3,living:2,balcony:0,circulation:0,closet:1,laundry:1,study:2}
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
// Furniture rotates around its centre; use its own axes for related pieces,
// including mirrored apartments where screen-left is not the headboard side.
function relative(anchor:FurniturePlacement,x:number,y:number,turn=0):Pose{
 const angle=anchor.rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
 return {
  x:anchor.position.x+x*c-y*s,y:anchor.position.y+x*s+y*c,
  rotation:(anchor.rotation+turn)%360
 }
}
function bedside(placements:FurniturePlacement[],item:Furniture):Pose[]{
 const bed=placements.find(f=>f.resource?.shape==='bed'||f.resource?.shape==='singlebed')
 if(!bed)return []
 const dx=(bed.width+item.width)/2+5,dy=(item.depth-bed.depth)/2
 return [relative(bed,-dx,dy),relative(bed,dx,dy)]
}
function diningSeat(table:FurniturePlacement,item:Furniture,index:number):Pose[]{
 const d=(table.depth+item.depth)/2+8
 const row=table.resourceId==='dining-rect'?3:2
 if(index>=row*2)return []
 const side=index<row?-1:1,x=table.width*((index%row+.5)/row-.5)
 return [relative(table,x,side*d,side>0?180:0)]
}
function poses(room:RoomSpec,item:Furniture,items:FurniturePlacement[],idx:number):Pose[]{
 if(item.shape==='nightstand')return bedside(items,item)
 if((room.use==='study'||room.use==='bedroom')&&['chair','deskchair','stool'].includes(item.shape)){
  const desk=items.find(f=>f.resource?.shape==='desk'||f.resource?.shape==='dressing')
  return desk?[0,15,-15,22,-22].map(x=>relative(desk,x,(desk.depth+item.depth)/2+8,180)):[]
 }
 const p=wallPoses(room,item)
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
 const media=room.zones?.media
 if(media&&room.zones){
  const centre=room.zones.lounge
  const direction=centre.x<media.x?1:-1
  if(item.shape==='sofa')return [0,15,-15,25,-25,36,-36,48,-48,65,-65].map(d=>({
   x:centre.x,y:centre.y+d,rotation:direction===1?270:90
  }))
  if(item.shape==='tv'&&sofa)return [
   {x:media.x-direction*(item.depth/2+13),y:sofa.position.y,rotation:(sofa.rotation+180)%360}
  ]
  if(item.shape==='chair'&&table)return diningSeat(table,item,items.filter(f=>f.resource?.shape==='chair').length)
  if(item.id==='cabinet-sideboard'&&table){
   const distance=(a:Pose)=>Math.hypot(a.x-table.position.x,a.y-table.position.y)
   return p.filter(a=>distance(a)<295).sort((a,b)=>distance(a)-distance(b))
  }
 }
 if(room.zones&&['sofa','armchair'].includes(item.shape)){
  const anchor=room.zones.lounge
  const score=(a:Pose)=>Math.hypot(a.x-anchor.x,a.y-anchor.y)+((a.rotation%180===0)?130:0)
  return p.sort((a,b)=>score(a)-score(b))
 }
 if(item.shape==='chair'&&table)return relativeToDining(table,item,idx===5)
 if(item.shape==='coffee'&&sofa)return [85,68,61].map(distance=>facing(sofa,distance,item))
 if(item.shape==='tv'&&sofa)return p.filter(a=>(a.rotation+180)%360===sofa.rotation)
 if(item.shape==='dining'||item.shape==='table'){
  const b=bounds(room),candidates:Pose[]=[]
  for(const fx of [.29,.66,.50,.77])for(const fy of [.73,.37,.52,.58])for(const rotation of [0,90])
   candidates.push({x:b.left+(b.right-b.left)*fx,y:b.top+(b.bottom-b.top)*fy,rotation})
  if(room.zones){
   const anchor=room.zones.dining
   const score=(p:Pose)=>Math.hypot(p.x-anchor.x,p.y-anchor.y)
   candidates.push({...anchor,rotation:0},{...anchor,rotation:90})
   if(room.zones.media){
    for(const x of [-58,58,-110,110])for(const y of [0,25,-25])candidates.push({x:anchor.x+x,y:anchor.y+y,rotation:0})
   }
   candidates.sort((a,b)=>score(a)-score(b))
  }else if(sofa)candidates.sort((a,b)=>Math.hypot(b.x-sofa.position.x,b.y-sofa.position.y)-Math.hypot(a.x-sofa.position.x,a.y-sofa.position.y))
  return [...candidates,...p]
 }
 return p
}
export function furnishGeneratedRoom(room:RoomSpec,access:Access,resources:ReadonlyMap<string,Furniture>){
 const items:FurniturePlacement[]=[],skipped:string[]=[]
 const use=room.use
 // A group's anchor is only kept if its companions fit too. This avoids a
 // floating TV, a desk without a usable seat or a bed blocking both nightstands.
 function group(choices:readonly (readonly string[])[],limit=350,perAsset=Infinity){
  let attempts=0
  function search(i:number):boolean{
   if(i===choices.length)return true
   for(const id of choices[i]){
    const asset=resources.get(id);if(!asset)continue
    let accepted=0
    for(const pose of poses(room,asset,items,i)){
     if(++attempts>limit)return false
     const f=newPlacement(asset,{x:pose.x,y:pose.y});f.rotation=pose.rotation
     if(!access.fits(f,items)||!access.accessible([...items,f]))continue
     items.push(f)
     if(search(i+1))return true
     items.pop()
     if(++accepted>=perAsset)break
    }
   }
   return false
  }
  return search(0)
 }
 if(room.bedroomType==='suite'){
  const beds=['bed-king','bed-oak','bed-compact'],side=['nightstand-walnut','nightstand-narrow-walnut']
  if(!group([beds,side,side])&&!group([beds,side])&&!place(beds,0))skipped.push(room.name+'：双人床')
  group([['desk-dressing','dressing-white'],['stool-wood']])
  return {items,skipped}
 }
 if(room.bedroomType){
  const beds={
   double:['bed-soft-grey','bed-compact','bed-single-grey'],
   compact:['bed-compact','bed-single-grey','bed-single'],
   guest:['bed-single-grey','bed-single'],
  }[room.bedroomType]
  const wardrobe=['wardrobe-white','wardrobe-compact']
  if(!group([beds,wardrobe],650,8))skipped.push(room.name+'：床与衣柜')
  place(['nightstand-narrow-walnut'],2)
  group([['desk-work','desk-compact'],['chair-cream','chair-oak','stool-wood']])
  return {items,skipped}
 }
 if(use==='study'){
  const [desks,shelves,seats]=shapes.study
  if(!group([desks,seats,shelves],700)){
   if(!group([desks,seats]))skipped.push(room.name+'：书桌椅')
   if(!place(shelves,1))skipped.push(room.name+'：书架')
  }
  return {items,skipped}
 }
 if(use==='living'&&room.zones?.media){
  const lounge=[['sofa-leather','sofa-linen','sofa-gray'],['tv-oak','tv-walnut'],['coffee-stone','coffee-oak']]
  if(!group(lounge,600)&&!group(lounge.slice(0,2)))skipped.push(room.name+'：沙发与电视柜')
  const seats=(count:number)=>Array.from({length:count},()=>['chair-oak'])
  if(!group([['dining-rect'],...seats(6)],600)&&!group([['dining-stone'],...seats(4)],550))skipped.push(room.name+'：餐桌椅')
  place(['cabinet-sideboard'],4)
  return {items,skipped}
 }
 if(room.name==='玄关'){
  place(['bench-entry-oak','console-reeded'],0)
  return {items,skipped}
 }
 if(use==='kitchen'||use==='bedroom'||use==='bathroom'){
  // Try the essentials together: placing the first piece greedily can
  // block the fridge or wardrobe even though a different position fits.
  const required=essential[use],rules:readonly (readonly string[])[]=shapes[use]
  const primary=room.name==='主卧'||room.name==='卧室'
  const core=use==='bedroom'&&!primary?[['bed-single','bed-compact'],rules[1]]:
    use==='bathroom'?[['shower-glass','shower-compact'],['sink-oak','sink-compact'],rules[2]]:rules.slice(0,required)
  if(group(core,1900,14)){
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
