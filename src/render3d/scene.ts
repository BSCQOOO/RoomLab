import * as T from 'three'
import type {PreviewPlan} from '../editor/planBounds'
import type {Point,Wall} from '../models/project'
import {detectRooms,distance,pointInRoom} from '../editor/geometry'
import {displayRoomName} from '../editor/roomNames'
import {containsFurniture} from '../editor/furniture'
import {createMaterials} from './materials'
import {createFurniture,modelHeight} from './furnitureModels'
export type Detail='preview'|'high'
export function buildModel(plan:PreviewPlan,detail:Detail='high',textured=true,wallHeight=1.35){
 const materials=createMaterials(textured),model=new T.Group(),rooms=detectRooms(plan.walls)
 let contactTexture:T.CanvasTexture|undefined,contactMaterial:T.MeshBasicMaterial|undefined
 if(textured&&typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');if(ctx){const gradient=ctx.createRadialGradient(64,64,15,64,64,64);gradient.addColorStop(0,'rgba(40,30,20,.35)');gradient.addColorStop(.6,'rgba(40,30,20,.15)');gradient.addColorStop(1,'rgba(40,30,20,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);contactTexture=new T.CanvasTexture(c);contactMaterial=new T.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false,opacity:.65})}
 }
 const white=materials.mat('paint','#e9e5dc'),cap=materials.mat('paint','#77736e'),trim=materials.mat('paint','#f4f1eb'),frame=materials.mat('metal','#bab8b1'),glass=materials.mat('glass','#c5dce0'),door=materials.mat('wood','#c8ac91')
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
  for(let j=0;j<uv.count;j++)uv.setXY(j,pos.getX(j)/(tile?1.68:2.4),pos.getZ(j)/(tile?1.68:1.15))
  mesh(model,floor,materials.mat(tile?'tile':'wood',tile?'#f5f3ef':'#f5e5cf'),0,.006,0,'floor',r.id)
  const slab=new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false});slab.rotateX(-Math.PI/2)
  mesh(model,slab,trim,0,-.12,0,'slab',r.id)
 }
 for(const w of plan.walls){
  const length=distance(w.start,w.end)/100;if(length<.0001)continue
  const wall=new T.Group(),thick=w.thickness/100
  wall.name='wall:'+w.id;wall.position.set(w.start.x/100,0,w.start.y/100);wall.rotation.y=-Math.atan2(w.end.y-w.start.y,w.end.x-w.start.x);model.add(wall)
  const h=wallHeight
  const block=(a:number,b:number,y0:number,y1:number,mat:T.Material|T.Material[],kind:string,id=w.id,z=0,t=thick)=>{if(b-a>.0001&&y1-y0>.0001)box(wall,(a+b)/2,(y0+y1)/2,z,b-a,y1-y0,t,mat,kind,id)}
  const segment=(a:number,b:number,y0=0,y1=h)=>{block(a,b,y0,y1,[white,white,cap,white,white,white],'wall');if(y0===0&&b-a>.02){for(const sign of [-1,1])block(a,b,.012,.065,trim,'baseboard',w.id,sign*(thick/2+.008),.016)}}
  let cursor=0
  const openings=plan.openings.filter(o=>o.wallId===w.id).sort((a,b)=>a.offset-b.offset)
  for(const o of openings){
   const a=Math.max(cursor,Math.min(length,(o.offset-o.width/2)/100)),b=Math.max(a,Math.min(length,(o.offset+o.width/2)/100));if(b-a<.001)continue
   segment(cursor,a)
   if(['window','floorWindow','bay'].includes(o.kind)){
    const sill=o.kind==='floorWindow'?0:Math.min(.65,h*.35),top=h-.025,t=.035
    segment(a,b,0,sill)
    block(a,b,sill,sill+t,frame,'frame',o.id,0,thick)
    block(a,b,top-t,top,frame,'frame',o.id,0,thick)
    block(a,a+t,sill,top,frame,'frame',o.id,0,thick)
    block(b-t,b,sill,top,frame,'frame',o.id,0,thick)
    if(o.kind==='window'&&o.open>.01){
     const pivot=new T.Group();pivot.position.set(a+t,0,0);pivot.rotation.y=-o.side*o.open*Math.PI/2;wall.add(pivot)
     const width=b-a-2*t,hh=top-sill-2*t
     box(pivot,width/2,sill+t+hh/2,0,width,hh,.012,glass,'glass',o.id)
     for(const x of [0,width])box(pivot,x,sill+t+hh/2,0,.024,hh,.035,frame,'window-leaf',o.id)
     for(const y of [sill+t,top-t])box(pivot,width/2,y,0,width,.024,.035,frame,'window-leaf',o.id)
    }else if(o.kind==='floorWindow'&&o.open>.01){
     const width=(b-a-2*t)/2,shift=width*o.open
     block(a+t,a+t+width,sill+t,top-t,glass,'glass',o.id,-.018,.012)
     block(b-t-width-shift,b-t-shift,sill+t,top-t,glass,'glass',o.id,.018,.012)
    }else block(a+t,b-t,sill+t,top-t,glass,'glass',o.id,0,.012)
    const panes=Math.max(2,Math.ceil((b-a)/.95));for(let j=1;j<panes;j++){const p=a+(b-a)*j/panes;block(p-.015,p+.015,sill,top,frame,'frame',o.id,0,.045)}
    if(o.kind!=='floorWindow')block(a-.015,b+.015,sill-.02,sill+.018,trim,'sill',o.id,0,thick+.07)
   }else if(o.kind!=='opening'){
    const hh=Math.min(h-.02,1.3)
    block(a,a+.025,0,hh,door,'frame',o.id);block(b-.025,b,0,hh,door,'frame',o.id)
    if(o.kind==='sliding'){
     const mid=(a+b)/2,shift=(b-a)*.5*o.open
     block(a,mid,.025,hh,door,'door',o.id,-thick*.18,.035)
     block(mid-shift,b-shift,.025,hh,door,'door',o.id,thick*.18,.035)
    }else{
     const n=o.kind==='double'?2:1,l=(b-a)/n
     for(let i=0;i<n;i++){
      const pivot=new T.Group();pivot.name='door:'+o.id;pivot.position.set(i?b:a,0,0);pivot.rotation.y=-(i?-1:1)*o.side*o.open*Math.PI/2;wall.add(pivot)
      box(pivot,(i?-1:1)*l/2,hh/2,0,l-.012,hh,.045,door,'door',o.id)
      box(pivot,(i?-1:1)*(l-.085),hh*.63,.035,.07,.018,.055,frame,'handle',o.id)
     }
    }
   }
   cursor=b
  }
  segment(cursor,length)
 }
 const supportShapes=new Set(['desk','coffee','table','dining','diningOval','console','nightstand','counter','cabinet'])
 const small=new Set(['books','tray','laptop','vase','towel','speaker','coffeeMachine','microwave','cactus'])
 for(const f of plan.furniture){
  const g=createFurniture(f,materials,detail==='high'),s=f.resource?.shape??''
  if(small.has(s)||s==='lamp'&&f.width<30){
   const support=plan.furniture.filter(x=>x.id!==f.id&&supportShapes.has(x.resource?.shape??'')&&x.width>f.width&&x.depth>f.depth&&containsFurniture(x,f.position)).sort((a,b)=>modelHeight(b)-modelHeight(a))[0]
   if(support)g.position.y=modelHeight(support)
  }
  // Rugs sit just above flooring, other furniture stands on the finished floor.
  g.position.y+=.008;model.add(g)
  if(contactMaterial&&g.position.y<.02&&!['rug','roundrug','mat'].includes(s)&&rooms.some(r=>pointInRoom(f.position,r))){const shadow=new T.Mesh(new T.PlaneGeometry(f.width/100*1.18,f.depth/100*1.18),contactMaterial);shadow.rotation.set(-Math.PI/2,0,0);shadow.rotateZ(-g.rotation.y);shadow.position.set(g.position.x,.012,g.position.z);shadow.userData.kind='contact-shadow';model.add(shadow)}
 }
 model.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(model);if(bounds.isEmpty())bounds.set(new T.Vector3(-2,0,-2),new T.Vector3(2,1,2))
 const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
 const roomLabels=rooms.map((r,i)=>({id:r.id,name:displayRoomName(r,i,plan.roomNames),position:new T.Vector3(r.label.x/100,.03,r.label.y/100)}))
 function dispose(){model.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()});materials.dispose();contactMaterial?.dispose();contactTexture?.dispose()}
 return {model,bounds,size,center,roomLabels,dispose}
}
export type Model=ReturnType<typeof buildModel>
