import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {FurniturePlacement} from '../models/project'
import type {Materials,Finish} from './materials'
import {createCatalogModel} from './catalogModels'
export function modelHeight(f:FurniturePlacement){
 const s=f.resource?.shape??''
 if(f.resourceId==='stool-bar')return .77
 if(f.resourceId==='tv-oak'||f.resourceId==='tv-walnut')return .432
 if(['rug','roundrug','mat'].includes(s))return .018
 if(['books','tray','laptop','speaker','towel','robot'].includes(s))return .12
 if(s==='lamp')return /floor|black/.test(f.resourceId)?1.35:.38
 if(['wardrobe','bookshelf','fridge','bunkbed','hanger','mirror'].includes(s))return 1.65
 if(['plant','monstera','palm','cactus'].includes(s))return Math.max(.22,Math.min(1.35,f.width*.015))
 if(['sofa','sectional','armchair','chair','deskchair'].includes(s))return .84
 if(['bed','singlebed'].includes(s))return .65
 if(s==='coffeeMachine')return .38
 if(s==='microwave')return .29
 if(s==='vase')return .26
 if(s==='coffee')return .43
 if(s==='nightstand')return .52
 if(s==='cabinet'||s==='counter')return .86
 if(['table','dining','diningOval','desk','console','dressing'].includes(s))return .75
 if(['bath','tubcorner','toilet','petbed','basket','ottoman','stool'].includes(s))return .48
 if(s==='shower')return 1.2
 return .8
}
export function createFurniture(f:FurniturePlacement,m:Materials,quality=true){
 const specific=createCatalogModel(f,m,quality);if(specific)return specific
 const g=new T.Group();g.name='furniture:'+f.id;g.userData={kind:'furniture',id:f.id,shape:f.resource?.shape??'unknown'}
 const w=f.width/100,d=f.depth/100,s=f.resource?.shape??'',color=f.resource?.color??'#c7bba9'
 const wood=m.mat('wood',/walnut|dark/.test(f.resourceId)?'#9d806a':'#f1dfc8'),darkWood=m.mat('wood','#9e8068'),fabric=m.mat('fabric',color),cream=m.mat('fabric','#f1e8db'),white=m.mat('ceramic','#f7f5ef'),metal=m.mat('metal','#a5a6a3'),dark=m.mat('paint','#363638'),glass=m.mat('glass','#d4e8e9'),paint=m.mat('paint',color)
 function mesh(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=!(mat instanceof T.MeshStandardMaterial&&mat.transparent);o.receiveShadow=true;g.add(o);return o}
 function box(x:number,y:number,z:number,a:number,b:number,c:number,mat:T.Material,r=.015){
  a=Math.max(.002,a);b=Math.max(.002,b);c=Math.max(.002,c)
  return mesh(r>0?new RoundedBoxGeometry(a,b,c,quality?2:1,Math.min(r,a*.45,b*.45,c*.45)):new T.BoxGeometry(a,b,c),mat,x,y,z)
 }
 function cylinder(x:number,y:number,z:number,rt:number,rb:number,h:number,mat:T.Material,sz=1){const o=mesh(new T.CylinderGeometry(Math.max(.002,rt),Math.max(.002,rb),h,quality?24:12),mat,x,y,z);o.scale.z=sz;return o}
 function ellipsoid(x:number,y:number,z:number,a:number,b:number,c:number,mat:T.Material){const o=mesh(new T.SphereGeometry(1,quality?18:10,quality?12:8),mat,x,y,z);o.scale.set(a,b,c);return o}
 function legs(y:number,h:number,mat=darkWood){for(const x of [-1,1])for(const z of [-1,1])cylinder(x*w*.38,y,z*d*.36,Math.min(.027,w*.05),Math.min(.019,w*.04),h,mat)}
 function cushion(x:number,y:number,z:number,a:number,b:number,c:number,mat=fabric){
  const geo=new RoundedBoxGeometry(Math.max(.005,a),Math.max(.005,b),Math.max(.005,c),quality?5:2,Math.min(.065,a*.17,b*.43,c*.17))
  const p=geo.getAttribute('position'),normals=geo.getAttribute('normal')
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)/Math.max(a,.005),v=p.getZ(i)/Math.max(c,.005),yy=p.getY(i)
   const weight=Math.max(0,1-4*u*u)*Math.max(0,1-4*v*v)
   if(yy>0){
    const wave=u*27+v*12,amplitude=b*(.09+Math.sin(wave)*.018)
    p.setY(i,yy+weight*amplitude)
    // Analytic gradient preserves the original rounded, smoothly interpolated normals.
    const dx=(-8*u*Math.max(0,1-4*v*v)*amplitude+weight*b*.018*27*Math.cos(wave))/Math.max(a,.005)
    const dz=(-8*v*Math.max(0,1-4*u*u)*amplitude+weight*b*.018*12*Math.cos(wave))/Math.max(c,.005)
    const ny=normals.getY(i),n=new T.Vector3(normals.getX(i)-dx*ny,ny,normals.getZ(i)-dz*ny).normalize()
    normals.setXYZ(i,n.x,n.y,n.z)
   }
  }
  p.needsUpdate=true;normals.needsUpdate=true
  const group=new T.Group(),body=new T.Mesh(geo,mat);body.castShadow=body.receiveShadow=true;group.add(body);group.position.set(x,y,z);g.add(group)
  if(quality&&a>.12&&c>.12){
   const points:T.Vector3[]=[];const r=Math.min(.035,a*.15,c*.15),hx=a/2-.006,hz=c/2-.006
   for(let j=0;j<4;j++){const angle=j*Math.PI/2,cx=(j===0||j===3?1:-1)*(hx-r),cz=(j<2?1:-1)*(hz-r);for(let k=0;k<=6;k++){const t=angle+k*Math.PI/12;points.push(new T.Vector3(cx+Math.cos(t)*r,b*.22,cz+Math.sin(t)*r))}}
   const curve=new T.CatmullRomCurve3(points,true,'centripetal'),seam=new T.Mesh(new T.TubeGeometry(curve,48,.0018,4,true),m.mat('fabric','#b0a395'));group.add(seam)
  }
  return group
 }
 function duvet(y:number){
  const geo=new T.PlaneGeometry(w*.96,d*.68,quality?32:12,quality?30:12);geo.rotateX(-Math.PI/2)
  const p=geo.getAttribute('position')
  for(let i=0;i<p.count;i++){const x=p.getX(i)/(w*.48),z=p.getZ(i)/(d*.34),edge=Math.pow(Math.abs(x),9);p.setY(i,.04+.011*Math.sin(x*16+z*2)+.006*Math.cos(x*33+z*8)-edge*.072)}
  geo.computeVertexNormals();const o=mesh(geo,fabric,0,y,d*.15);o.material.side=T.DoubleSide
 }
 function tube(points:T.Vector3[],radius:number,mat:T.Material){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),quality?32:12,radius,8,false),mat,0,0,0)}
 function basin(x:number,y:number,z:number,rx:number,rz:number,depth:number){
  const profile=[new T.Vector2(0,-depth),new T.Vector2(.30,-depth),new T.Vector2(.66,-depth*.8),new T.Vector2(.90,-depth*.35),new T.Vector2(1,0),new T.Vector2(.96,.018),new T.Vector2(.85,0),new T.Vector2(.73,-depth*.38),new T.Vector2(.42,-depth*.72),new T.Vector2(0,-depth*.74)]
  const o=mesh(new T.LatheGeometry(profile,quality?48:24),white,x,y,z);o.scale.set(rx,1,rz);cylinder(x,y-depth*.72,z,.018,.018,.009,metal);return o
 }
 const id=f.resourceId
 if(['sofa','sectional','armchair','chair','deskchair','bench'].includes(s)){
  const chair=['chair','deskchair','armchair'].includes(s),seatH=chair?.45:.39,backH=chair?.82:.79,arm=s==='sofa'||s==='sectional'||s==='armchair'
  legs(.075,.15);box(0,.20,0,w*.93,.10,d*.90,darkWood,.015)
  box(0,seatH-.08,0,w*.96,.18,d*.96,fabric,.055)
  const n=chair?1:Math.max(1,Math.round(w/.72)),inner=w*(arm?.80:.91)
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*inner/n;cushion(x,seatH+.015,d*.09,inner/n-.012,.13,d*.60);const b=cushion(x,(seatH+backH)/2,-d*.34,inner/n-.015,backH-seatH+.10,d*.19);b.rotation.x=-.12}
  if(arm)for(const x of [-1,1])cushion(x*w*.445,.51,0,w*.10,.25,d*.94)
  if(s==='sectional')cushion(w*.29,.40,d*.31,w*.37,.16,d*.37)
  if(arm&&w>.9){const p=cushion(-w*.25,.57,-d*.19,.31,.12,.31,cream);p.rotation.z=.23;p.rotation.x=-.4}
  if(s==='deskchair'){cylinder(0,.24,0,.035,.035,.34,metal);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const l=box(Math.sin(a)*w*.2,.08,Math.cos(a)*w*.2,.035,.04,w*.43,dark);l.rotation.y=a;cylinder(Math.sin(a)*w*.39,.045,Math.cos(a)*w*.39,.035,.035,.08,dark)}}
 }else if(['bed','singlebed','bunkbed'].includes(s)){
  const bed=(y:number)=>{box(0,y+.13,0,w,.23,d,wood,.035);box(0,y+.32,0,w*.95,.19,d*.93,white,.045);cushion(0,y+.42,d*.15,w*.94,.11,d*.65,fabric);if(quality)duvet(y+.47);cushion(0,y+.50,-d*.20,w*.94,.065,d*.14,cream);const n=w>1.35?2:1;for(let i=0;i<n;i++){const p=cushion((i-(n-1)/2)*w*.43,y+.49,-d*.34,w*.41,.15,d*.22,cream);p.rotation.x=-.10}box(0,y+.50,-d*.465,w,.79,.10,darkWood,.025)}
  bed(0);if(s==='bunkbed'){bed(1.05);for(const x of [-1,1])for(const z of [-1,1])box(x*w*.46,.85,z*d*.45,.06,1.7,.06,wood);for(let i=0;i<6;i++)box(w*.47,.18+i*.23,d*.18,.05,.035,d*.30,wood)}
 }else if(['table','dining','diningOval','coffee','desk','console','dressing','stool'].includes(s)){
  const h=s==='coffee'?.43:s==='stool'?.48:.75,round=['table','diningOval','stool'].includes(s),topMat=id.includes('stone')?m.mat('stone','#f4f0e9'):wood
  if(round){cylinder(0,h-.04,0,w*.5,w*.5,.08,topMat,d/w);if(s==='stool')legs(.21,.42);else{cylinder(0,h*.45,0,Math.min(w,d)*.12,Math.min(w,d)*.19,h*.82,darkWood);cylinder(0,.045,0,w*.29,w*.29,.06,darkWood,d/w)}}
  else{box(0,h-.035,0,w,.07,d,topMat,.012);legs((h-.07)/2,h-.07)}
  if(['desk','dressing','console'].includes(s))box(w*.31,h*.53,-d*.03,w*.29,h*.66,d*.84,wood,.012)
  if(s==='dressing'){box(0,h+.21,-d*.44,w*.72,.40,.035,metal);box(0,h+.21,-d*.42,w*.66,.35,.015,glass)}
 }else if(['cabinet','wardrobe','bookshelf','counter','nightstand','fridge','washer','piano','tv'].includes(s)){
  let h=s==='wardrobe'||s==='bookshelf'||s==='fridge'?1.62:s==='nightstand'?.52:s==='tv'?.48:s==='piano'?1.03:.84
  if(s==='cabinet'&&/wardrobe|tall/.test(id))h=1.62
  const body=s==='fridge'||s==='washer'?(id.includes('steel')||id.includes('grey')?m.mat('metal',color):white):wood
  if(!['tv','bookshelf'].includes(s))box(0,h/2,0,w*.98,h,d*.98,body,.012)
  if(s==='bookshelf'){
   const t=Math.min(.025,w*.08);box(0,h*.5,-d*.47,w,h,.024,darkWood,.003)
   for(const x of [-1,1])box(x*(w-t)/2,h/2,0,t,h,d,wood,.003)
   for(let i=0;i<=4;i++)box(0,.055+i*(h-.08)/4,0,w-2*t,t,d,wood,.003)
   for(let i=0;i<4;i++){const y=.055+i*(h-.08)/4;for(let j=0;j<5;j++){const bh=Math.min(.27,(h-.08)/4*.76)*(.65+.08*((i+j)%4)),bw=w*.095;box((j-2)*w*.14,y+bh/2+t/2,d*.16,bw,bh,d*.48,j%2?cream:paint,.003);box((j-2)*w*.14,y+bh/2+t/2,d*.409,bw*.85,bh*.9,.008,j%2?darkWood:body,.002)}}
  }
  else if(s==='washer'){const o=cylinder(0,h*.56,d*.51,Math.min(w,h)*.32,Math.min(w,h)*.32,.035,metal);o.rotation.x=Math.PI/2;const q=cylinder(0,h*.56,d*.535,Math.min(w,h)*.25,Math.min(w,h)*.25,.025,dark);q.rotation.x=Math.PI/2;box(0,h*.9,d*.51,w*.74,.07,.025,dark)}
  else if(s==='tv'){box(0,h*.65,0,w*.96,h*.70,.06,dark);box(0,h*.65,.035,w*.91,h*.62,.015,m.mat('paint','#171c22'));box(0,.045,0,w*.54,.09,d*.76,dark)}
  else if(s==='piano'){box(0,.67,d*.33,w*.94,.07,d*.28,white);for(let i=0;i<24;i++)box((i-11.5)*w*.037,.716,d*.36,w*.034,.015,d*.23,i%3===0?dark:white,.002)}
  else{const n=Math.max(1,Math.min(5,Math.round(w/.52)));const reveal=m.mat('paint','#51483e')
   box(0,.038,d*.40,w*.96,.076,.035,reveal,.004)
   for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w/n,front=w/n-.009;box(x,h*.52,d*.492,w/n-.002,h*.87,.012,reveal,.002);box(x,h*.52,d*.507,front,h*.85,.026,body,.005);box(x+w/n*.31,h*.63,d*.53,.016,.12,.025,metal,.004)}
   if(s!=='counter')box(0,h+.008,0,w,.025,d,wood,.007);if(s==='counter'){box(0,h+.02,0,w,.05,d,m.mat('stone','#f8f5ee'),.012);if(id.includes('sink')){basin(0,h+.057,0,w*.30,d*.36,.105);tube([new T.Vector3(0,h+.05,-d*.36),new T.Vector3(0,h+.29,-d*.36),new T.Vector3(0,h+.32,-d*.10),new T.Vector3(0,h+.24,-d*.02)],.014,metal)}}}
 }else if(['bath','tubcorner','sink','toilet','shower','stove'].includes(s)){
  if(s==='bath'||s==='tubcorner'){basin(0,.55,0,w*.49,d*.49,.44);tube([new T.Vector3(0,.55,-d*.43),new T.Vector3(0,.68,-d*.43),new T.Vector3(0,.70,-d*.30),new T.Vector3(0,.64,-d*.26)],.018,metal)}
  else if(s==='toilet'){ellipsoid(0,.22,d*.12,w*.40,.23,d*.31,white);basin(0,.46,d*.12,w*.44,d*.34,.16);box(0,.53,-d*.32,w*.88,.30,d*.26,white,.04);box(0,.69,-d*.32,.05,.015,.04,metal)}
  else if(s==='shower'){box(0,.04,0,w,.08,d,white,.02);box(-w*.48,.65,0,.012,1.23,d,glass,0);box(0,.65,-d*.48,w,1.23,.012,glass,0);for(const x of [-1,1])box(x*w*.48,.65,-d*.48,.024,1.23,.024,metal,0)}
  else if(s==='sink'){
   box(0,.34,0,w,.68,d,wood,.012)
   const n=id.includes('double')?2:1
   for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w/n;basin(x,.83,0,w*.43/n,d*.43,.125)
    tube([new T.Vector3(x,.72,-d*.38),new T.Vector3(x,.97,-d*.38),new T.Vector3(x,1.01,-d*.18),new T.Vector3(x,.94,-d*.10)],.014,metal)}
  }
  else{
   box(0,.405,0,w*.98,.79,d*.98,wood)
   box(0,.821,0,w,.043,d,dark,.006)
   box(0,.46,d*.49,w*.84,.54,.021,m.mat('paint','#55514d'),.009)
   box(0,.65,d*.515,w*.62,.018,.022,metal,.004)
   for(const x of [-1,1])for(const z of [-1,1]){
    cylinder(x*w*.24,.844,z*d*.24,Math.min(w,d)*.17,Math.min(w,d)*.17,.008,metal)
    cylinder(x*w*.24,.849,z*d*.24,Math.min(w,d)*.145,Math.min(w,d)*.145,.006,dark)
   }
  }
 }else if(['plant','monstera','palm','cactus'].includes(s)){
  const h=modelHeight(f),r=Math.min(w,d)*.26,pot=m.mat('ceramic','#ae9277'),soil=m.mat('paint','#4d4034')
  cylinder(0,h*.15,0,r,r*.77,h*.30,pot);cylinder(0,h*.30,0,r*.92,r*.92,.012,soil)
  for(let i=0;i<12;i++){const a=i*2.39996,reach=Math.min(w,d)*(.24+.17*(i%3)/2),y=h*(.48+.45*(i%4)/3),x=Math.cos(a)*reach,z=Math.sin(a)*reach;const stem=new T.Vector3(x,y-h*.28,z),len=stem.length(),q=cylinder(x/2,h*.28+stem.y/2,z/2,.006,.009,len,m.mat('paint','#59704a'));q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),stem.normalize());const leaf=ellipsoid(x,y,z,Math.min(w,d)*.18,.022,Math.min(w,d)*.25,m.mat('paint',i%2?'#688258':'#496c43'));leaf.rotation.y=a;leaf.rotation.z=.35}
 }else if(['rug','roundrug','mat'].includes(s)){
  if(s==='roundrug')cylinder(0,.009,0,w*.5,w*.5,.018,fabric,d/w);else box(0,.009,0,w,.018,d,fabric,.01)
 }else if(s==='ottoman'){
  legs(.055,.11);cushion(0,.25,0,w,.35,d,fabric)
 }else if(s==='mirror'){
  const h=1.55;box(0,h*.5,0,w,h,.055,wood,.025);box(0,h*.5,.033,w*.90,h*.92,.012,m.mat('metal','#d6dcdf'),.018);box(0,.035,0,w*.80,.07,d*.9,darkWood)
 }else if(s==='hanger'){
  const h=1.5;cylinder(0,.035,0,w*.43,w*.43,.07,darkWood,d/w);cylinder(0,h/2,0,.025,.035,h,darkWood);for(let i=0;i<4;i++){const a=i*Math.PI/2;const hook=box(Math.cos(a)*w*.24,h-.12-i*.065,Math.sin(a)*d*.24,w*.42,.035,.035,wood,.012);hook.rotation.y=-a;ellipsoid(Math.cos(a)*w*.43,h-.10-i*.065,Math.sin(a)*d*.43,.025,.035,.025,wood)}
 }else if(s==='lamp'){
  const h=modelHeight(f),r=Math.min(w,d)*.40;cylinder(0,.035,0,r*.7,r*.7,.07,metal);cylinder(0,h*.43,0,.014,.014,h*.82,metal);cylinder(0,h*.86,0,r*.62,r,h*.28,cream)
 }else if(s==='fan'){
  const h=1.15,r=Math.min(w,d)*.46;cylinder(0,.04,0,r*.75,r*.75,.08,white,d/w);cylinder(0,h*.44,0,.025,.025,h*.8,metal);const hub=cylinder(0,h,0,r*.18,r*.18,.13,white);hub.rotation.x=Math.PI/2;mesh(new T.TorusGeometry(r,.012,8,quality?40:20),metal,0,h,0)
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const blade=ellipsoid(Math.cos(a)*r*.43,h+Math.sin(a)*r*.43,0,r*.42,r*.16,.018,white);blade.rotation.z=a+.32}for(let i=0;i<12;i++){const a=i*Math.PI/6;const wire=box(Math.cos(a)*r*.5,h+Math.sin(a)*r*.5,.045,r,.005,.005,metal,0);wire.rotation.z=a}
 }else if(s==='vase'){
  const r=Math.min(w,d)*.46,h=.26;const profile=[new T.Vector2(0,0),new T.Vector2(r*.56,0),new T.Vector2(r*.89,h*.13),new T.Vector2(r,h*.39),new T.Vector2(r*.69,h*.75),new T.Vector2(r*.42,h),new T.Vector2(r*.32,h),new T.Vector2(r*.33,h*.88),new T.Vector2(0,h*.82)];mesh(new T.LatheGeometry(profile,quality?32:16),m.mat('ceramic',color),0,0,0)
 }else if(s==='petbed'){
  cylinder(0,.055,0,w*.48,w*.48,.11,fabric,d/w);const rim=mesh(new T.TorusGeometry(w*.37,w*.095,quality?12:8,quality?36:18),fabric,0,.12,0);rim.rotation.x=Math.PI/2;rim.scale.y=d/w;cylinder(0,.13,0,w*.32,w*.32,.06,cream,d/w)
 }else if(['robot','speaker','basket'].includes(s)){
  const h=modelHeight(f),r=w*.47;cylinder(0,h*.5,0,r,r*.78,h,paint,d/w);cylinder(0,h+.006,0,r*.72,r*.72,.012,s==='basket'?dark:fabric,d/w)
 }else if(s==='laptop'){
  box(0,.015,0,w,.03,d,metal,.006);box(0,d*.29,-d*.43,w,.035,d*.58,dark,.006).rotation.x=-Math.PI*.39;box(0,.034,d*.08,w*.83,.008,d*.55,dark,.004)
 }else if(s==='tray'){
  box(0,.014,0,w,.025,d,wood,.009)
  for(const x of [-1,1]){cylinder(x*w*.21,.036,0,d*.21,d*.21,.015,white);basin(x*w*.21,.095,0,d*.16,d*.16,.05);const handle=mesh(new T.TorusGeometry(d*.075,.006,8,16),white,x*w*.21+d*.20,.068,0);handle.rotation.y=Math.PI/2}
 }else if(s==='books'){
  for(let i=0;i<3;i++){box(0,.016+i*.029,0,w*(1-i*.07),.025,d*(1-i*.06),cream,.002);box(0,.031+i*.029,0,w*(1-i*.07),.006,d*(1-i*.06),paint,.002)}
 }else if(s==='towel'){
  for(let i=0;i<3;i++)cushion(0,.018+i*.024,0,w*(1-i*.045),.035,d*(1-i*.045),cream)
 
 }else{
  const h=s==='coffeeMachine'?.38:s==='microwave'?.29:modelHeight(f);box(0,h*.5,0,w,h,d,paint,.012)
  if(s==='coffeeMachine'){box(0,h*.73,d*.49,w*.72,h*.33,.025,dark,.006);box(0,.065,d*.38,w*.82,.045,d*.24,metal);for(let i=0;i<3;i++)cylinder((i-1)*w*.21,h*.93,d*.28,.017,.017,.008,metal)}
  if(s==='microwave'){box(-w*.1,h*.53,d*.49,w*.7,h*.72,.02,dark,.006);box(-w*.1,h*.53,d*.505,w*.63,h*.59,.008,glass,.006);cylinder(w*.38,h*.34,d*.52,.025,.025,.02,metal).rotation.x=Math.PI/2}
 }
 g.userData.modelId=f.resourceId;g.rotation.y=-f.rotation*Math.PI/180;g.position.set(f.position.x/100,0,f.position.y/100);return g
}
