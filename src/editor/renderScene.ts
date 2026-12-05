import type {Point,Wall,FurniturePlacement} from '../models/project'
import type {PreviewPlan} from './planBounds'
import {detectRooms,pointInRoom,distance} from './geometry'
import {displayRoomName} from './roomNames'
import {containsFurniture} from './furniture'
// Orthographic cutaway: x remains horizontal, y compresses, height lifts towards
// the top of the picture. All lengths are in the editor's centimetres.
export const projection={xx:1,xy:0,yx:0,yy:.86,zx:-.13,zy:-.49}
export function projectPoint3(p:Point,z=0):Point{return{x:p.x+z*projection.zx,y:p.y*projection.yy+z*projection.zy}}
export const pointsText=(p:readonly Point[])=>p.map(q=>q.x.toFixed(3)+','+q.y.toFixed(3)).join(' ')
function polygonPath(rings:readonly (readonly Point[])[]){return rings.map(r=>'M'+r.map(p=>p.x+' '+p.y).join('L')+'Z').join(' ')}
export function tint(color:string,f:number){const c=/^#[0-9a-f]{6}$/i.test(color)?color:'#c5b5a1';return '#'+[1,3,5].map(i=>Math.round(Math.min(255,Math.max(0,parseInt(c.slice(i,i+2),16)*(1-Math.abs(f))+(f>0?255:0)*Math.abs(f)))).toString(16).padStart(2,'0')).join('')}
type Surface={points:Point[];color:string}
type Solid={id:string;kind:'wall'|'glass'|'door'|'furniture'|'frame'|'detail';depth:number;top:Point[];sides:Surface[];shadow:Point[];color:string;item?:FurniturePlacement;matrix?:string;opacity?:number;hideTop?:boolean}
const floorShapes=new Set(['rug','roundrug','mat'])
const smallShapes=new Set(['vase','books','tray','laptop','towel','coffeeMachine','microwave','speaker'])
function height(f:FurniturePlacement){
 const s=f.resource?.shape??'',id=f.resourceId
 if(floorShapes.has(s))return 1
 if(s==='plant'||s==='monstera'||s==='palm')return Math.min(125,Math.max(20,f.width*1.5))
 if(s==='cactus')return 24
 if(s==='lamp')return id.includes('floor')?145:35
 if(s==='vase')return 23
 if(s==='books'||s==='tray'||s==='laptop'||s==='towel'||s==='robot')return 8
 if(s==='speaker')return 18
 if(s==='wardrobe'||s==='bookshelf'||s==='fridge')return 145
 if(s==='cabinet'&&/tall|wardrobe/.test(id))return 145
 if(s==='bunkbed')return 145
 if(s==='bed'||s==='singlebed')return 46
 if(s==='sofa'||s==='sectional'||s==='armchair'||s==='chair'||s==='deskchair')return 45
 if(s==='bath'||s==='tubcorner')return 48
 if(s==='toilet')return 43
 if(s==='shower')return 12
 if(s==='petbed'||s==='basket')return 25
 if(s==='fan'||s==='hanger'||s==='mirror')return 115
 if(s==='coffee'||s==='ottoman'||s==='stool'||s==='nightstand')return 43
 if(s==='coffeeMachine'||s==='microwave')return 31
 if(s==='washer'||s==='counter'||s==='stove'||s==='sink')return 85
 return 72
}
function convexHull(points:Point[]):Point[]{
 const p=[...points].sort((a,b)=>a.x-b.x||a.y-b.y)
 const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
 const half=(xs:Point[])=>{const h:Point[]=[];for(const q of xs){while(h.length>=2&&cross(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q)}return h}
 return [...half(p).slice(0,-1),...half([...p].reverse()).slice(0,-1)]
}
function prism(id:string,kind:Solid['kind'],polygon:Point[],bottom:number,top:number,color:string):Solid{
 const upper=polygon.map(p=>projectPoint3(p,top)),lower=polygon.map(p=>projectPoint3(p,bottom))
 const sides=polygon.map((_,i)=>({i,j:(i+1)%polygon.length})).filter(({i,j})=>{
  // only sides facing the projected camera (+y and slightly +x) are visible
  const a=polygon[i],b=polygon[j];return (b.x-a.x)*.94-(b.y-a.y)*.34<0
 }).map(({i,j})=>({points:[lower[i],lower[j],upper[j],upper[i]],color:tint(color,Math.abs(polygon[i].x-polygon[j].x)>Math.abs(polygon[i].y-polygon[j].y)?-.12:-.23)}))
 return {id,kind,depth:Math.max(...polygon.map(p=>p.y))+.12*Math.max(...polygon.map(p=>p.x)),top:upper,sides,shadow:convexHull([...polygon.map(p=>projectPoint3(p)),...polygon.map(p=>projectPoint3({x:p.x+top*.27,y:p.y+top*.25}))]),color:tint(color,.08)}
}
function rectangle(w:Wall,from:number,to:number):Point[]{
 const l=distance(w.start,w.end),ux=(w.end.x-w.start.x)/l,uy=(w.end.y-w.start.y)/l,t=w.thickness/2
 const p=(s:number,n:number)=>({x:w.start.x+s*ux-n*uy,y:w.start.y+s*uy+n*ux})
 return [p(from,-t),p(to,-t),p(to,t),p(from,t)]
}
function localPoint(f:FurniturePlacement,x:number,y:number){const a=f.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return{x:f.position.x+x*c-y*s,y:f.position.y+x*s+y*c}}
function footprint(f:FurniturePlacement){
 const s=f.resource?.shape??'',round=['table','roundrug','lamp','vase','stool','robot','fan','petbed','basket','plant','monstera','palm','cactus','speaker','hanger','diningOval'].includes(s)
 const normalized=round?Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)]):s==='sectional'?[[-1,-1],[1,-1],[1,1],[.28,1],[.28,.12],[-1,.12]]:[[-1,-1],[1,-1],[1,1],[-1,1]]
 return normalized.map(([x,y])=>localPoint(f,x*f.width/2,y*f.depth/2))
}
export function buildRenderScene(plan:PreviewPlan){
 const rooms=detectRooms(plan.walls)
 const floors=rooms.map((room,i)=>{const name=displayRoomName(room,i,plan.roomNames),tile=/厨|卫|浴|阳台|玄关|洗衣/.test(name);return {id:room.id,name,tile,path:polygonPath([room.points,...room.holes].map(r=>r.map(p=>projectPoint3(p)))),label:projectPoint3(room.label),light:[] as Point[][]}})
 const solids:Solid[]=[],floorItems:Solid[]=[]
 for(const w of plan.walls){
  const l=distance(w.start,w.end);if(l<.01)continue
  const mid={x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2},nx=-(w.end.y-w.start.y)/l,ny=(w.end.x-w.start.x)/l
  const inside=(sign:number)=>rooms.some(r=>pointInRoom({x:mid.x+nx*sign*(w.thickness/2+2),y:mid.y+ny*sign*(w.thickness/2+2)},r))
  const rear=ny>0?inside(1)&&!inside(-1):ny<0?inside(-1)&&!inside(1):false
  // Cutaway front walls remain low, back walls show a taller interior surface.
  const h=rear?132:38
  const add=(a:number,b:number,bottom:number,top:number,kind:Solid['kind'],color:string,suffix:string)=>{if(b-a>.01&&top>bottom)solids.push(prism(w.id+'-'+suffix,kind,rectangle(w,a,b),bottom,top,color))}
  let cursor=0
  const openings=plan.openings.filter(o=>o.wallId===w.id).sort((a,b)=>a.offset-b.offset)
  for(const o of openings){
   const a=Math.max(cursor,Math.min(l,o.offset-o.width/2)),b=Math.max(a,Math.min(l,o.offset+o.width/2))
   add(cursor,a,0,h,'wall','#e0d5c4','span-'+cursor)
   if(['window','floorWindow','bay'].includes(o.kind)){
    const sill=o.kind==='floorWindow'?0:Math.min(20,h*.27)
    add(a,b,0,sill,'wall','#e0d5c4','sill-'+o.id)
    const trim=Math.min(3,(b-a)/8),frameColor='#8b8172'
    add(a,a+trim,sill,h,'frame',frameColor,'jamb-a-'+o.id)
    add(b-trim,b,sill,h,'frame',frameColor,'jamb-b-'+o.id)
    add(a+trim,b-trim,sill+3,Math.max(sill+3,h-3),'glass','#b7cdd0','window-'+o.id)
    add(a,b,sill,sill+3,'frame',frameColor,'rail-bottom-'+o.id)
    add(a,b,h-3,h,'frame',frameColor,'rail-top-'+o.id)
    const panes=Math.max(2,Math.ceil((b-a)/100))
    for(let i=1;i<panes;i++){const x=a+(b-a)*i/panes;add(x-trim/2,x+trim/2,sill+3,h-3,'frame',frameColor,'mullion-'+o.id+'-'+i)}
    const ux=(w.end.x-w.start.x)/l,uy=(w.end.y-w.start.y)/l,center={x:w.start.x+(a+b)/2*ux,y:w.start.y+(a+b)/2*uy}
    for(const sign of [-1,1]){
     const room=rooms.find(r=>pointInRoom({x:center.x+nx*sign*(w.thickness/2+3),y:center.y+ny*sign*(w.thickness/2+3)},r))
     if(!room)continue
     const start={x:w.start.x+a*ux+nx*sign*w.thickness/2,y:w.start.y+a*uy+ny*sign*w.thickness/2},end={x:w.start.x+b*ux+nx*sign*w.thickness/2,y:w.start.y+b*uy+ny*sign*w.thickness/2}
     const reach=Math.min(230,Math.max(95,(b-a)*1.45)),dx=nx*sign*reach+ux*reach*.25,dy=ny*sign*reach+uy*reach*.25
     floors.find(f=>f.id===room.id)?.light.push([start,end,{x:end.x+dx,y:end.y+dy},{x:start.x+dx,y:start.y+dy}].map(p=>projectPoint3(p)))
    }
   }else if(o.kind==='swing'||o.kind==='double'){
    const ux=(w.end.x-w.start.x)/l,uy=(w.end.y-w.start.y)/l,angle=o.open*Math.PI/2
    for(let i=0;i<(o.kind==='double'?2:1);i++){
     const hinge=i?b:a,dir=i?-1:1,len=(b-a)/(o.kind==='double'?2:1),p={x:w.start.x+ux*hinge,y:w.start.y+uy*hinge}
     const dx=dir*ux*Math.cos(angle)+nx*o.side*Math.sin(angle),dy=dir*uy*Math.cos(angle)+ny*o.side*Math.sin(angle)
     const q={x:p.x+len*dx,y:p.y+len*dy},t=2
     const poly=[{x:p.x-dy*t,y:p.y+dx*t},{x:p.x+dy*t,y:p.y-dx*t},{x:q.x+dy*t,y:q.y-dx*t},{x:q.x-dy*t,y:q.y+dx*t}]
     solids.push(prism(w.id+'-leaf-'+o.id+'-'+i,'door',poly,0,Math.min(66,h+16),'#b39470'))
    }
   }else if(o.kind==='sliding'){
    const mid=a+(b-a)/2,shift=(b-a)/2*o.open
    add(a,mid,0,Math.min(60,h+16),'door','#b39470','slide-a-'+o.id)
    add(mid-shift,b-shift,0,Math.min(60,h+16),'door','#d3bb9d','slide-b-'+o.id)
   }
   cursor=b
  }
  add(cursor,l,0,h,'wall','#e0d5c4','end')
 }
 for(const f of plan.furniture){
  const s=f.resource?.shape??'',onFloor=floorShapes.has(s)
  const support=(smallShapes.has(s)||s==='lamp'&&f.width<30)?plan.furniture.filter(other=>other.id!==f.id&&['desk','coffee','table','dining','diningOval','console','nightstand','counter','cabinet'].includes(other.resource?.shape??'')&&other.width>f.width&&other.depth>f.depth&&containsFurniture(other,f.position)).sort((a,b)=>height(b)-height(a))[0]:undefined
  const z=support?height(support):0,top=z+height(f),poly=footprint(f)
  const item=prism(f.id,'furniture',poly,z,top,f.resource?.color??'#c5b5a1')
  const a=f.rotation*Math.PI/180,c=Math.cos(a),sine=Math.sin(a),p=projectPoint3(localPoint(f,-f.width/2,-f.depth/2),top)
  item.item=f;item.matrix='matrix('+[c*f.width/100,sine*f.width/100*projection.yy,-sine*f.depth/100,c*f.depth/100*projection.yy,p.x,p.y].join(' ')+')'
  if(support){item.depth=Math.max(item.depth,Math.max(...footprint(support).map(p=>p.y))+.12*support.position.x+.1);item.shadow=[]}
  ;(onFloor?floorItems:solids).push(item)
  const detail=(suffix:string,x0:number,y0:number,x1:number,y1:number,z0:number,z1:number,color:string)=>{
   const polygon=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>localPoint(f,x*f.width,y*f.depth))
   const d=prism(f.id+'-'+suffix,'detail',polygon,z+z0,z+z1,color);d.depth=item.depth+.01;d.shadow=[];solids.push(d)
  }
  const color=f.resource?.color??'#c5b5a1'
  if(s==='sofa'||s==='sectional'||s==='armchair'||s==='chair'||s==='deskchair'){
   detail('back',-.43,-.49,.43,-.34,45,74,tint(color,.08))
   if(s==='sofa'||s==='sectional'||s==='armchair'){
    detail('arm-left',-.49,-.34,-.41,s==='sectional'?.05:.46,45,60,color)
    detail('arm-right',.41,-.34,.49,.46,45,60,color)
   }
  }else if(s==='bed'||s==='singlebed'){
   detail('headboard',-.49,-.49,.49,-.42,46,79,tint(color,-.13))
  }else if(['plant','monstera','palm','cactus'].includes(s)){
   item.sides=[];item.hideTop=true
   const pot=prism(f.id+'-pot','detail',poly.map(p=>({x:f.position.x+(p.x-f.position.x)*.54,y:f.position.y+(p.y-f.position.y)*.54})),0,Math.min(38,top*.45),'#b89c7d')
   pot.depth=item.depth-.01;solids.push(pot)
  }
 }
 solids.sort((a,b)=>a.depth-b.depth)
 const points=[...rooms.flatMap(r=>r.points.map(p=>projectPoint3(p))),...solids.flatMap(s=>[...s.top,...s.shadow,...s.sides.flatMap(t=>t.points)]),...floorItems.flatMap(s=>s.top)]
 const minX=points.length?Math.min(...points.map(p=>p.x)):0,minY=points.length?Math.min(...points.map(p=>p.y)):0,maxX=points.length?Math.max(...points.map(p=>p.x)):800,maxY=points.length?Math.max(...points.map(p=>p.y)):600
 const pad=Math.max(32,Math.max(maxX-minX,maxY-minY)*.055)
 return {floors,solids,floorItems,viewBox:[minX-pad,minY-pad,Math.max(100,maxX-minX)+pad*2,Math.max(100,maxY-minY)+pad*2].join(' ')}
}
