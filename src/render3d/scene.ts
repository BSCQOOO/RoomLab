import * as T from 'three'
import type {PreviewPlan} from '../editor/planBounds'
import type {Point,Wall} from '../models/project'
import {detectRooms,distance,pointInRoom} from '../editor/geometry'
import {displayRoomName} from '../editor/roomNames'
import {windowSash} from './windowSash'
import {createMaterials} from './materials'
import {createFurniture} from './furnitureModels'
import {addLeverHandles} from './doorHardware'
import {wallVolume,createWallMesh,type WallVolume} from './wallMesh'
import {applyBoxTexelDensity} from './mapping'
import {floorOcclusion} from './floorOcclusion'
import {floorSurface,groundFurniture,isFloorCovering} from './furnitureGrounding'
export type Detail='preview'|'high'
export function buildModel(plan:PreviewPlan,detail:Detail='high',textured=true,wallHeight=1.35,anisotropy=8){
 const materials=createMaterials(textured,anisotropy),model=new T.Group(),rooms=detectRooms(plan.walls)
 const furniture=plan.furniture.map(placement=>({placement,object:createFurniture(placement,materials,detail==='high')}))
 groundFurniture(furniture)
 const grounded=furniture.filter(({placement,object})=>object.position.y<.035&&!isFloorCovering(placement)
  &&rooms.some(r=>pointInRoom(placement.position,r))).map(f=>f.placement)
 const ao=textured?floorOcclusion(plan.walls,plan.openings,grounded):undefined
 const balconies=rooms.filter((r,i)=>/阳台|露台/.test(displayRoomName(r,i,plan.roomNames)))
 function leadsToBalcony(w:Wall,offset:number){
  const dx=w.end.x-w.start.x,dy=w.end.y-w.start.y,length=Math.hypot(dx,dy)
  const x=w.start.x+dx*offset/length,y=w.start.y+dy*offset/length
  return balconies.some(r=>[-2,2].some(sign=>pointInRoom({x:x-sign*dy/length,y:y+sign*dx/length},r)))
 }
 const white=materials.mat('wall','#fbf7ee'),cap=materials.mat('cap','#4e4d4b'),trim=materials.mat('trim','#eee9e0'),skirting=materials.mat('trim','#f2ebde'),frame=materials.mat('metal','#c5c4c0'),glass=materials.mat('glass','#c5dce0'),door=materials.mat('wood','#bfa58c')
 const joinery=materials.mat('trim','#686865')
 const mesh=(parent:T.Group,geo:T.BufferGeometry,mat:T.Material|T.Material[],x:number,y:number,z:number,kind:string,id?:string)=>{
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=kind!=='glass'&&kind!=='floor';o.receiveShadow=true;o.userData={kind,id};parent.add(o);return o
 }
 const box=(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material|T.Material[],kind:string,id?:string)=>mesh(parent,new T.BoxGeometry(Math.max(.001,w),Math.max(.001,h),Math.max(.001,d)),mat,x,y,z,kind,id)
 function shapeOf(points:readonly Point[],holes:readonly (readonly Point[])[]){
  const shape=new T.Shape(points.map(p=>new T.Vector2(p.x/100,-p.y/100)))
  for(const hole of holes)shape.holes.push(new T.Path(hole.map(p=>new T.Vector2(p.x/100,-p.y/100))))
  return shape
 }
 for(const [i,r] of rooms.entries()){
  const name=displayRoomName(r,i,plan.roomNames),tile=/厨|卫|浴|阳台|玄关|洗衣/.test(name),shape=shapeOf(r.points,r.holes)
  const floor=new T.ShapeGeometry(shape);floor.rotateX(-Math.PI/2)
  const uv=floor.getAttribute('uv'),pos=floor.getAttribute('position')
  for(let j=0;j<uv.count;j++)uv.setXY(j,pos.getX(j)/(tile?1.68:1.7),pos.getZ(j)/(tile?1.68:1.7))
  const finish=materials.mat(tile?'tile':'floor',tile?'#e4e0da':/卧|客房/.test(name)&&!name.endsWith('过厅')?'#c7aa8d':'#e2d0b9')
  if(ao){const uv1=new Float32Array(pos.count*2);for(let j=0;j<pos.count;j++){const p=ao.uv(pos.getX(j),pos.getZ(j));uv1[j*2]=p[0];uv1[j*2+1]=p[1]}floor.setAttribute('uv1',new T.BufferAttribute(uv1,2));finish.aoMap=ao.map;finish.aoMapIntensity=.63}
  mesh(model,floor,finish,0,floorSurface,0,'floor',r.id)
  const slab=new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false});slab.rotateX(-Math.PI/2)
  mesh(model,slab,trim,0,-.12,0,'slab',r.id)
 }
 const volumes:WallVolume[]=[]
 for(const w of plan.walls){
  const length=distance(w.start,w.end)/100;if(length<.0001)continue
  const wall=new T.Group(),thick=w.thickness/100
  wall.name='wall:'+w.id;wall.position.set(w.start.x/100,0,w.start.y/100);wall.rotation.y=-Math.atan2(w.end.y-w.start.y,w.end.x-w.start.x);model.add(wall)
  const h=wallHeight
  const block=(a:number,b:number,y0:number,y1:number,mat:T.Material|T.Material[],kind:string,id=w.id,z=0,t=thick)=>{if(b-a>.0001&&y1-y0>.0001)box(wall,(a+b)/2,(y0+y1)/2,z,b-a,y1-y0,t,mat,kind,id)}
  const segment=(a:number,b:number,y0=0,y1=h)=>{if(b-a>1e-5&&y1-y0>1e-5){const start=a<1e-6?-thick/2:a,end=b>length-1e-6?length+thick/2:b;volumes.push(wallVolume(w,start,end,y0,y1))}}
  let cursor=0
  const openings=plan.openings.filter(o=>o.wallId===w.id).sort((a,b)=>a.offset-b.offset)
  for(const o of openings){
   const a=Math.max(cursor,Math.min(length,(o.offset-o.width/2)/100)),b=Math.max(a,Math.min(length,(o.offset+o.width/2)/100));if(b-a<.001)continue
   segment(cursor,a)
   if(o.kind==='sliding'&&leadsToBalcony(w,o.offset)){
    // Glazing belongs to the balcony opening, not every interior slider.
    // Overlapping rails move the moving leaf and handle as a single unit.
    const top=Math.min(2.1,h-.015),j=Math.min(.034,(b-a)*.065),leaf=(b-a-2*j)/2
    block(a,a+j,0,top,joinery,'frame',o.id)
    block(b-j,b,0,top,joinery,'frame',o.id)
    block(a+j,b-j,.007,.018,frame,'door-track',o.id,0,Math.min(.115,thick))
    for(let i=0;i<2;i++){
     const sash=windowSash(leaf,top-.024,joinery,glass,o.id)
     sash.position.set(a+j+i*leaf*(1-o.open),.021,(i-.5)*.052)
     box(sash,leaf-.035,Math.min(.95,top*.76),i?.027:-.027,.024,.19,.014,frame,'handle',o.id)
     wall.add(sash)
    }
   }else if(['window','floorWindow','bay'].includes(o.kind)){
    const sill=o.kind==='floorWindow'?0:Math.min(.65,h*.35),top=h-.025,t=Math.min(.035,(b-a)*.15,(top-sill)*.20)
    segment(a,b,0,sill)
    const jambDepth=Math.min(thick,.083), sliding=o.kind==='floorWindow'
    block(a,b,sill,sill+t,joinery,'frame',o.id,0,jambDepth)
    block(a,b,top-t,top,joinery,'frame',o.id,0,jambDepth)
    block(a,a+t,sill+t,top-t,joinery,'frame',o.id,0,jambDepth)
    block(b-t,b,sill+t,top-t,joinery,'frame',o.id,0,jambDepth)
    const clear=b-a-2*t, leaves=sliding?2:1, width=clear/leaves
    for(let leaf=0;leaf<leaves;leaf++){
     const lights=Math.max(1,Math.ceil(width/1.15))
     const sash=windowSash(width,top-sill-2*t,joinery,glass,o.id,lights)
     const shift=sliding&&leaf===1?width*o.open:0
     sash.position.set(a+t+leaf*width-shift,sill+t,sliding?(leaf-.5)*.046:0)
     if(o.kind==='window')sash.rotation.y=-o.side*o.open*Math.PI/2
     wall.add(sash)
    }
    if(o.kind!=='floorWindow')block(a-.012,b+.012,sill-.002,sill+.018,trim,'sill',o.id,0,thick+.06)
   }else if(o.kind!=='opening'){
    const hh=Math.min(h-.035,2.04),j=Math.min(.035,(b-a)*.06),clearA=a+j,clearB=b-j
    block(a,clearA,0,hh,door,'frame',o.id,0,thick+.012);block(clearB,b,0,hh,door,'frame',o.id,0,thick+.012)
    // Cutaway doorway has no floating oversized lintel; two slim jamb casings.
    for(const side of [-1,1]){block(a-.012,clearA+.009,0,hh,door,'casing',o.id,side*(thick/2+.007),.014);block(clearB-.009,b+.012,0,hh,door,'casing',o.id,side*(thick/2+.007),.014)}
    
    if(o.kind==='sliding'){
     const mid=(clearA+clearB)/2,shift=(clearB-clearA)*.5*o.open
     block(clearA,mid,.018,hh-.008,door,'door',o.id,-thick*.18,.032)
     block(mid-shift,clearB-shift,.018,hh-.008,door,'door',o.id,thick*.18,.032)
     for(const [x,z] of [[mid-.055,-thick*.18],[clearB-shift-.055,thick*.18]]){block(x-.012,x+.012,.91,Math.min(1.04,hh-.02),frame,'handle',o.id,z+.022,.012)}
     block(clearA,clearB,.002,.012,frame,'door-track',o.id,0,thick*.7)
    }else{
     const n=o.kind==='double'?2:1,l=(clearB-clearA)/n
     for(let i=0;i<n;i++){
      const pivot=new T.Group();pivot.name='door:'+o.id;pivot.position.set(i?clearB:clearA,0,o.side*thick*.34);pivot.rotation.y=-(i?-1:1)*o.side*o.open*Math.PI/2;wall.add(pivot)
      const dir:1|-1=i?-1:1,leaf=l-.008
      box(pivot,dir*l/2,hh/2+.005,0,leaf,hh-.028,.038,door,'door',o.id)
      addLeverHandles(pivot,l,hh,dir,frame,o.id)
      for(const y of [.20,hh-.16]){const hinge=mesh(pivot,new T.CylinderGeometry(.011,.011,.075,12),frame,0,y,0,'hinge',o.id);hinge.castShadow=true}
      
     }
    }
   }
   cursor=b
  }
  segment(cursor,length)
 }
 model.add(createWallMesh(volumes,white,cap,skirting))
 for(const {object} of furniture)model.add(object)
 if(textured)applyBoxTexelDensity(model)
 model.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(model);if(bounds.isEmpty())bounds.set(new T.Vector3(-2,0,-2),new T.Vector3(2,1,2))
 const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
 const roomLabels=rooms.map((r,i)=>({id:r.id,name:displayRoomName(r,i,plan.roomNames),position:new T.Vector3(r.label.x/100,.03,r.label.y/100)}))
 function dispose(){model.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()});materials.dispose();ao?.map.dispose()}
 return {model,bounds,size,center,rooms,roomLabels,dispose}
}
export type Model=ReturnType<typeof buildModel>
