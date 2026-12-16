import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {FurniturePlacement} from '../models/project'
import {sewnCushion,duvetPanel} from './upholstery'
import type {Materials} from './materials'
type Builder=(f:FurniturePlacement,m:Materials,quality:boolean)=>T.Group
function parts(f:FurniturePlacement,m:Materials,q:boolean){
 const g=new T.Group(),w=f.width/100,d=f.depth/100
 const wood=m.mat('wood',/walnut|black/.test(f.resourceId)?'#80654e':'#d5bda0'),fabric=m.mat('fabric',f.resource?.color??'#ddd3c5'),cream=m.mat('fabric','#e9e1d5'),metal=m.mat('metal','#777778'),dark=m.mat('paint','#34302d')
 function mesh(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){const a=new T.Mesh(geo,mat);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;g.add(a);return a}
 function box(x:number,y:number,z:number,a:number,b:number,c:number,mat:T.Material,r=.012){
  // Keep broad upholstery arcs smooth. A 2 mm handle bevel does not
  // need the same subdivision budget as a 75 mm seat cushion.
  const radius=Math.min(r,a*.45,b*.45,c*.45)
  const segments=!q||radius<.007?1:radius<.02?2:radius<.04?3:4
  return mesh(new RoundedBoxGeometry(a,b,c,segments,radius),mat,x,y,z)
 }
 function cyl(x:number,y:number,z:number,r:number,h:number,mat:T.Material){return mesh(new T.CylinderGeometry(r,r*.78,h,q?32:12),mat,x,y,z)}
 function rod(a:T.Vector3,b:T.Vector3,r:number,mat:T.Material){const dir=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5),o=cyl(mid.x,mid.y,mid.z,r,dir.length(),mat);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return o}
 function cushion(x:number,y:number,z:number,a:number,b:number,c:number,mat=fabric){
  if(q&&b<Math.min(a,c)*.75)return mesh(sewnCushion(a,b,c),mat,x,y,z)
  if(q&&c<b*.76&&b<.55&&a>.23)return mesh(sewnCushion(a,c,b).rotateX(Math.PI/2),mat,x,y,z)
  return box(x,y,z,a,b,c,mat,Math.min(.075,b*.45))
 }
 return {g,w,d,wood,fabric,cream,metal,dark,mesh,box,cyl,rod,cushion}
}
const sectional:Builder=(f,m,q)=>{
 const {g,w,d,wood,fabric,cream,box,cushion,cyl}=parts(f,m,q),depth=Math.min(.94,d*.56),chaise=Math.min(.92,w*.34),rear=-d/2+depth/2,right=w/2-chaise/2
 // Actual L-shaped footprint: empty front-left area stays empty.
 box(0,.20,rear,w,.25,depth,fabric,.06);box(right,.20,depth/2,chaise,.25,d-depth,fabric,.05)
 const seatW=(w-chaise-.18)/2
 for(let i=0;i<2;i++)cushion(-w/2+.09+seatW*(i+.5),.405,rear+.07,seatW-.015,.18,depth*.70)
 cushion(right,.405,.02,chaise-.10,.18,d*.86)
 for(let i=0;i<3;i++)cushion((i-1)*w*.29,.67,-d/2+.13,w*.28,.36,.22)
 cushion(-w/2+.07,.51,rear,.14,.34,depth);cushion(w/2-.07,.51,rear,.14,.34,depth)
 for(const [x,z] of [[-w*.42,-d*.40],[-w*.42,-d/2+depth*.80],[w*.40,-d*.40],[w*.40,d*.40]])cyl(x,.055,z,.034,.11,wood)
 const p=cushion(-w*.29,.60,rear-.10,.34,.14,.34,cream);p.rotation.z=.22;p.rotation.x=-.3
 return g
}
const diningChair:Builder=(f,m,q)=>{
 const {g,w,d,wood,fabric,box,cushion,rod}=parts(f,m,q),upholstered=/cream|woven/.test(f.resourceId),seatY=.46
 for(const x of [-1,1])for(const z of [-1,1])rod(new T.Vector3(x*w*.42,.02,z*d*.40),new T.Vector3(x*w*.33,seatY,z*d*.32),.019,wood)
 box(0,.43,0,w*.92,.055,d*.86,wood,.025)
 if(upholstered)cushion(0,.48,0,w*.88,.085,d*.81)
 for(const x of [-1,1])rod(new T.Vector3(x*w*.34,.43,-d*.34),new T.Vector3(x*w*.38,.87,-d*.44),.019,wood)
 if(upholstered)cushion(0,.73,-d*.39,w*.81,.26,.095)
 else{const back=box(0,.77,-d*.41,w*.90,.20,.043,wood,.018);back.rotation.x=-.12;box(0,.59,-d*.37,w*.67,.035,.025,wood)}
 return g
}
const tvCabinet:Builder=(f,m,q)=>{
 const {g,w,d,wood,dark,box,cyl}=parts(f,m,q)
 box(0,.23,0,w,.35,d,wood,.008);box(0,.415,0,w,.034,d,wood,.006)
 for(let i=0;i<3;i++){const x=(i-1)*w/3;box(x,.23,d*.494,w/3-.009,.30,.022,i===1?dark:wood,.005);if(i!==1)box(x,.30,d*.51,w*.15,.011,.012,dark,.003)}
 for(const x of [-1,1])for(const z of [-1,1])cyl(x*w*.40,.042,z*d*.37,.024,.084,dark)
 return g
}
const stoneCoffee:Builder=(f,m,q)=>{
 const {g,w,d,wood,mesh,cyl}=parts(f,m,q),stone=m.mat('stone','#f5f1eb')
 const top=mesh(new T.CylinderGeometry(w/2,w/2,.045,q?80:24),stone,0,.425,0);top.scale.z=d/w
 for(const x of [-1,1]){const foot=cyl(x*w*.25,.205,0,d*.20,.38,wood);foot.scale.z=.75}
 return g
}
const softBed:Builder=(f,m,q)=>{
 const {g,w,d,fabric,cream,wood,box,cushion,mesh}=parts(f,m,q)
 box(0,.14,0,w,.26,d,wood,.035);box(0,.32,0,w*.96,.21,d*.92,cream,.038)
 cushion(0,.57,-d*.45,w,1.08,.13)
 for(const x of w<1.35?[0]:[-1,1]){const p=cushion(x*w*.24,.51,-d*.30,w*(w<1.35?.72:.43),.16,d*.21,cream);p.rotation.z=x*.04}
 if(q){
  const linen=f.resourceId==='bed-oak'?m.mat('fabric','#ddd7cb'):fabric
  mesh(duvetPanel(w,d),linen,0,0,0)
  mesh(duvetPanel(w,d,true),cream,0,0,0)
 }else{
  cushion(0,.46,d*.13,w*.96,.16,d*.66,fabric)
  cushion(0,.56,-d*.17,w*.95,.07,d*.14,cream)
 }
 return g
}
const barStool:Builder=(f,m,q)=>{
 const {g,w,d,wood,metal,mesh,rod}=parts(f,m,q),radius=Math.min(w,d)*.47
 mesh(new T.CylinderGeometry(radius,radius,.065,q?48:16),wood,0,.735,0)
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;rod(new T.Vector3(Math.cos(a)*w*.48,.02,Math.sin(a)*d*.48),new T.Vector3(Math.cos(a)*w*.30,.71,Math.sin(a)*d*.30),.018,metal)}
 const ring=mesh(new T.TorusGeometry(radius*.76,.013,10,q?40:16),metal,0,.27,0);ring.rotation.x=Math.PI/2
 return g
}
const straightSofa:Builder=(f,m,q)=>{
 const {g,w,d,wood,fabric,cream,dark,box,cushion,cyl}=parts(f,m,q),arm=Math.min(.16,w*.11),seats=w>2.0?3:w>1.3?2:1,sw=(w-2*arm)/seats
 box(0,.19,0,w,.23,d,fabric,.055);box(0,.09,0,w*.88,.075,d*.83,dark,.018)
 for(const x of [-1,1])for(const z of [-1,1])cyl(x*w*.40,.055,z*d*.36,.026,.11,wood)
 for(const side of [-1,1])cushion(side*(w-arm)/2,.43,.01,arm,.47,d*.88)
 box(0,.58,-d*.37,w-2*arm,.48,d*.22,fabric,.06)
 for(let i=0;i<seats;i++){const x=-w/2+arm+(i+.5)*sw
  cushion(x,.385,d*.085,sw-.018,.18,d*.69)
  const back=cushion(x,.65,-d*.27,sw-.018,.36,d*.23);back.rotation.x=-.14
  box(x,.32,d*.414,sw-.025,.013,.014,fabric,.005)
 }
 if(q){const p=cushion(-w*.25,.59,-d*.12,Math.min(.33,w*.23),.16,.30,cream);p.rotation.z=.24;p.rotation.x=-.25}
 return g
}
const cabinet:Builder=(f,m,q)=>{
 const {g,w,d,wood,dark,metal,box}=parts(f,m,q),tall=/wardrobe|tall/.test(f.resourceId),h=tall?1.34:.82,doors=Math.max(2,Math.ceil(w/.62))
 const finish=f.resourceId==='wardrobe-white'?m.mat('paint',f.resource?.color??'#e1ded4'):wood
 const frontDepth=Math.min(.022,d*.12)
 box(0,h/2,-frontDepth/2,w,h-.09,d-frontDepth,finish,.008);box(0,.045,0,w*.92,.09,d*.82,dark,.005)
 const width=w/doors
 for(let i=0;i<doors;i++){const x=-w/2+(i+.5)*width;box(x,h/2+.025,d/2-frontDepth/2,width-.006,h-.09,frontDepth,finish,.0025)
  const handleX=x+(i%2===0?1:-1)*(width/2-.052),handleY=tall?.85:h*.72
  const length=tall?.19:.095
  box(handleX,handleY,d/2+.021,.012,length,.012,metal,.004)
  if(q)for(const sign of [-1,1])box(handleX,handleY+sign*(length/2-.01),d/2+.009,.01,.012,.020,metal,.002)
 }
 box(0,h-.012,-frontDepth/2,w,.024,d-frontDepth,finish,.004)
 return g
}
const diningTable:Builder=(f,m,q)=>{
 const {g,w,d,wood,mesh,cyl,box,rod}=parts(f,m,q),round=/round/.test(f.resourceId),h=/small|coffee/.test(f.resourceId)?.43:.75
 if(round){const top=mesh(new T.CylinderGeometry(w/2,w/2,.045,q?72:24),wood,0,h-.022,0);top.scale.z=d/w}
 else box(0,h-.025,0,w,.05,d,wood,.022)
 for(const x of [-1,1])for(const z of [-1,1])rod(new T.Vector3(x*w*.34,.02,z*d*.34),new T.Vector3(x*w*.29,h-.05,z*d*.29),.028,wood)
 return g
}
const reededConsole:Builder=(f,m,q)=>{
 const {g,w,d,wood,dark,box}=parts(f,m,q)
 box(0,.44,0,w,.67,d,wood,.012);box(0,.797,0,w,.045,d,wood,.007);box(0,.31,d/2,w*.94,.36,.015,dark,.006)
 for(const x of [-1,1])for(const z of [-1,1])box(x*w*.40,.055,z*d*.34,.036,.11,.035,dark)
 for(let i=0;i<(q?27:13);i++){
  const n=q?27:13,x=(i-(n-1)/2)*w*.90/n
  box(x,.31,d/2+.007,w*.53/n,.345,.015,wood,.004)
 }
 return g
}
const entryBench:Builder=(f,m,q)=>{
 const {g,w,d,wood,dark,box,rod}=parts(f,m,q)
 box(0,.42,0,w,.055,d,wood,.016)
 for(const x of [-1,1]){
  for(const z of [-1,1])rod(new T.Vector3(x*w*.43,.017,z*d*.42),new T.Vector3(x*w*.37,.39,z*d*.36),.022,wood)
  box(x*w*.35,.13,0,.03,.025,d*.74,dark)
 }
 for(let i=0;i<5;i++)box(0,.13,(i-2)*d*.142,w*.81,.023,d*.083,wood)
 return g
}
const milkLamp:Builder=(f,m,q)=>{
 const {g,w,d,mesh,dark,metal}=parts(f,m,q),r=Math.min(w,d)*.42
 const shade=m.mat('ceramic','#fff3dc')
 mesh(new T.CylinderGeometry(r*.61,r*.72,.026,q?36:14),dark,0,.013,0)
 mesh(new T.CylinderGeometry(.012,.015,.18,q?24:12),metal,0,.109,0)
 const profile=[new T.Vector2(0,0),new T.Vector2(r*.78,.015),new T.Vector2(r,.050),new T.Vector2(r*.92,.123),new T.Vector2(r*.54,.158),new T.Vector2(0,.164)]
 mesh(new T.LatheGeometry(profile,q?40:16),shade,0,.185,0)
 return g
}
const registry:Record<string,Builder>={'console-reeded':reededConsole,'bench-entry-oak':entryBench,'lamp-desk-milk':milkLamp,'bed-compact':softBed,'sofa-compact':straightSofa,'wardrobe-compact':cabinet,'sectional-cream':sectional,'sectional-slate':sectional,'chair-oak':diningChair,'chair-black':diningChair,'chair-cream':diningChair,'chair-woven-oak':diningChair,'tv-oak':tvCabinet,'tv-walnut':tvCabinet,'coffee-stone':stoneCoffee,'bed-king':softBed,'bed-soft-grey':softBed,'stool-bar':barStool,'sofa-linen':straightSofa,'sofa-sand':straightSofa,'sofa-leather':straightSofa,'sofa-gray':straightSofa,'sofa-modular':straightSofa,'chair-green':straightSofa,'chair-lounge':straightSofa,'armchair-boucle':straightSofa,'armchair-walnut':straightSofa,'bed-oak':softBed,'bed-single':softBed,'bed-single-grey':softBed,'table-round':diningTable,'table-small':diningTable,'coffee-oak':diningTable,'cabinet-oak':cabinet,'cabinet-tall':cabinet,'cabinet-wardrobe':cabinet,'cabinet-kitchen':cabinet,'wardrobe-sliding':cabinet,'wardrobe-white':cabinet,'cabinet-sideboard':cabinet}
export const detailedModelIds=Object.keys(registry)
export function createCatalogModel(f:FurniturePlacement,m:Materials,q:boolean){
 const build=registry[f.resourceId];if(!build)return undefined
 const g=build(f,m,q);g.name='furniture:'+f.id;g.userData={kind:'furniture',id:f.id,shape:f.resource?.shape,modelId:f.resourceId,detailModel:true};g.position.set(f.position.x/100,0,f.position.y/100);g.rotation.y=-f.rotation*Math.PI/180;return g
}
