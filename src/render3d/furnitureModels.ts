import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {FurniturePlacement} from '../models/project'
import type {Materials,Finish} from './materials'
export function modelHeight(f:FurniturePlacement){
 const s=f.resource?.shape??''
 if(['rug','roundrug','mat'].includes(s))return .018
 if(['vase','books','tray','laptop','speaker','towel','robot'].includes(s))return .12
 if(s==='lamp')return f.resourceId.includes('floor')?1.35:.38
 if(['wardrobe','bookshelf','fridge','bunkbed','hanger','mirror'].includes(s))return 1.65
 if(['plant','monstera','palm','cactus'].includes(s))return Math.max(.22,Math.min(1.35,f.width*.015))
 if(['sofa','sectional','armchair','chair','deskchair'].includes(s))return .84
 if(['bed','singlebed'].includes(s))return .65
 if(s==='coffee')return .43
 if(s==='nightstand')return .52
 if(s==='cabinet'||s==='counter')return .86
 if(['table','dining','diningOval','desk','console','dressing'].includes(s))return .75
 if(['bath','tubcorner','toilet','petbed','basket','ottoman','stool'].includes(s))return .48
 if(s==='shower')return 1.2
 return .8
}
export function createFurniture(f:FurniturePlacement,m:Materials,quality=true){
 const g=new T.Group();g.name='furniture:'+f.id;g.userData={kind:'furniture',id:f.id,shape:f.resource?.shape??'unknown'}
 const w=f.width/100,d=f.depth/100,s=f.resource?.shape??'',color=f.resource?.color??'#c7bba9'
 const wood=m.mat('wood','#f1dfc8'),darkWood=m.mat('wood','#9e8068'),fabric=m.mat('fabric',color),cream=m.mat('fabric','#f1e8db'),white=m.mat('ceramic','#f7f5ef'),metal=m.mat('metal','#a5a6a3'),dark=m.mat('paint','#363638'),glass=m.mat('glass','#d4e8e9'),paint=m.mat('paint',color)
 function mesh(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=!(mat instanceof T.MeshStandardMaterial&&mat.transparent);o.receiveShadow=true;g.add(o);return o}
 function box(x:number,y:number,z:number,a:number,b:number,c:number,mat:T.Material,r=.015){
  a=Math.max(.002,a);b=Math.max(.002,b);c=Math.max(.002,c)
  return mesh(r>0?new RoundedBoxGeometry(a,b,c,quality?2:1,Math.min(r,a*.45,b*.45,c*.45)):new T.BoxGeometry(a,b,c),mat,x,y,z)
 }
 function cylinder(x:number,y:number,z:number,rt:number,rb:number,h:number,mat:T.Material,sz=1){const o=mesh(new T.CylinderGeometry(Math.max(.002,rt),Math.max(.002,rb),h,quality?24:12),mat,x,y,z);o.scale.z=sz;return o}
 function ellipsoid(x:number,y:number,z:number,a:number,b:number,c:number,mat:T.Material){const o=mesh(new T.SphereGeometry(1,quality?18:10,quality?12:8),mat,x,y,z);o.scale.set(a,b,c);return o}
 function legs(y:number,h:number,mat=darkWood){for(const x of [-1,1])for(const z of [-1,1])cylinder(x*w*.38,y,z*d*.36,Math.min(.027,w*.05),Math.min(.019,w*.04),h,mat)}
 function cushion(x:number,y:number,z:number,a:number,b:number,c:number,mat=fabric){return box(x,y,z,a,b,c,mat,Math.min(.065,a*.17,c*.17))}
 const id=f.resourceId
 if(['sofa','sectional','armchair','chair','deskchair','bench'].includes(s)){
  const chair=['chair','deskchair','armchair'].includes(s),seatH=chair?.45:.39,backH=chair?.82:.79,arm=s==='sofa'||s==='sectional'||s==='armchair'
  legs(.075,.15);box(0,.22,0,w*.96,.15,d*.94,darkWood,.025)
  box(0,seatH-.08,0,w*.96,.18,d*.96,fabric,.055)
  const n=chair?1:Math.max(1,Math.round(w/.72)),inner=w*(arm?.80:.91)
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*inner/n;cushion(x,seatH+.015,d*.09,inner/n-.012,.13,d*.60);const b=cushion(x,(seatH+backH)/2,-d*.34,inner/n-.015,backH-seatH+.10,d*.19);b.rotation.x=-.12}
  if(arm)for(const x of [-1,1])box(x*w*.445,.51,0,w*.10,.25,d*.94,fabric,.045)
  if(s==='sectional')cushion(w*.29,.40,d*.31,w*.37,.16,d*.37)
  if(arm&&w>.9){const p=cushion(-w*.25,.57,-d*.19,.31,.12,.31,cream);p.rotation.z=.23;p.rotation.x=-.4}
  if(s==='deskchair'){cylinder(0,.24,0,.035,.035,.34,metal);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const l=box(Math.sin(a)*w*.2,.08,Math.cos(a)*w*.2,.035,.04,w*.43,dark);l.rotation.y=a;cylinder(Math.sin(a)*w*.39,.045,Math.cos(a)*w*.39,.035,.035,.08,dark)}}
 }else if(['bed','singlebed','bunkbed'].includes(s)){
  const bed=(y:number)=>{box(0,y+.13,0,w,.23,d,wood,.035);box(0,y+.32,0,w*.95,.19,d*.93,white,.045);cushion(0,y+.43,d*.15,w*.94,.13,d*.65,fabric);cushion(0,y+.50,-d*.20,w*.94,.065,d*.14,cream);const n=w>1.35?2:1;for(let i=0;i<n;i++){const p=cushion((i-(n-1)/2)*w*.43,y+.49,-d*.34,w*.41,.15,d*.22,cream);p.rotation.x=-.10}box(0,y+.50,-d*.465,w,.79,.10,darkWood,.025)}
  bed(0);if(s==='bunkbed'){bed(1.05);for(const x of [-1,1])for(const z of [-1,1])box(x*w*.46,.85,z*d*.45,.06,1.7,.06,wood);for(let i=0;i<6;i++)box(w*.47,.18+i*.23,d*.18,.05,.035,d*.30,wood)}
 }else if(['table','dining','diningOval','coffee','desk','console','dressing','stool'].includes(s)){
  const h=s==='coffee'?.43:s==='stool'?.48:.75,round=['table','diningOval','stool'].includes(s)
  if(round){cylinder(0,h-.04,0,w*.5,w*.5,.08,wood,d/w);if(s==='stool')legs(.21,.42);else{cylinder(0,h*.45,0,Math.min(w,d)*.12,Math.min(w,d)*.19,h*.82,darkWood);cylinder(0,.045,0,w*.29,w*.29,.06,darkWood,d/w)}}
  else{box(0,h-.035,0,w,.07,d,wood,.025);legs((h-.07)/2,h-.07)}
  if(['desk','dressing','console'].includes(s))box(w*.31,h*.53,-d*.03,w*.29,h*.66,d*.84,wood,.012)
  if(s==='dressing'){box(0,h+.21,-d*.44,w*.72,.40,.035,metal);box(0,h+.21,-d*.42,w*.66,.35,.015,glass)}
 }else if(['cabinet','wardrobe','bookshelf','counter','nightstand','fridge','washer','piano','tv'].includes(s)){
  let h=s==='wardrobe'||s==='bookshelf'||s==='fridge'?1.62:s==='nightstand'?.52:s==='tv'?.48:s==='piano'?1.03:.84
  if(s==='cabinet'&&/wardrobe|tall/.test(id))h=1.62
  const body=s==='fridge'||s==='washer'?white:wood
  if(s!=='tv')box(0,h/2,0,w*.98,h,d*.98,body,.018)
  if(s==='bookshelf'){for(let i=0;i<4;i++){const y=.22+i*h*.21;box(0,y,d*.495,w*.92,.045,.035,darkWood);for(let j=0;j<5;j++)box((j-2)*w*.14,y+.10,d*.49,w*.095,.15,.055,j%2?cream:paint,.006)}}
  else if(s==='washer'){const o=cylinder(0,h*.56,d*.51,Math.min(w,h)*.32,Math.min(w,h)*.32,.035,metal);o.rotation.x=Math.PI/2;const q=cylinder(0,h*.56,d*.535,Math.min(w,h)*.25,Math.min(w,h)*.25,.025,dark);q.rotation.x=Math.PI/2;box(0,h*.9,d*.51,w*.74,.07,.025,dark)}
  else if(s==='tv'){box(0,h*.65,0,w*.96,h*.70,.06,dark);box(0,h*.65,.035,w*.91,h*.62,.015,m.mat('paint','#171c22'));box(0,.045,0,w*.54,.09,d*.76,dark)}
  else if(s==='piano'){box(0,.67,d*.33,w*.94,.07,d*.28,white);for(let i=0;i<24;i++)box((i-11.5)*w*.037,.716,d*.36,w*.034,.015,d*.23,i%3===0?dark:white,.002)}
  else{const n=Math.max(1,Math.min(5,Math.round(w/.52)));for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w/n;box(x,h*.52,d*.495,w/n-.009,h*.87,.035,body,.008);box(x+w/n*.31,h*.63,d*.525,.016,.12,.025,metal,.004)}if(s==='counter')box(0,h+.02,0,w,.05,d,m.mat('stone','#f8f5ee'),.012)}
 }else if(['bath','tubcorner','sink','toilet','shower','stove'].includes(s)){
  if(s==='bath'||s==='tubcorner'){box(0,.26,0,w,.52,d,white,.065);box(0,.51,0,w*.76,.02,d*.75,m.mat('paint','#bcc6c7'),.06);for(const x of [-1,1])box(x*w*.43,.53,0,w*.12,.07,d*.95,white,.035);for(const z of [-1,1])box(0,.53,z*d*.43,w*.9,.07,d*.12,white,.035);cylinder(0,.57,-d*.37,.026,.026,.18,metal)}
  else if(s==='toilet'){ellipsoid(0,.22,d*.12,w*.40,.23,d*.31,white);ellipsoid(0,.43,d*.12,w*.39,.06,d*.30,white);ellipsoid(0,.46,d*.12,w*.26,.022,d*.20,m.mat('paint','#bac8c9'));box(0,.53,-d*.32,w*.88,.30,d*.26,white,.04);box(0,.69,-d*.32,.05,.015,.04,metal)}
  else if(s==='shower'){box(0,.04,0,w,.08,d,white,.02);box(-w*.48,.65,0,.012,1.23,d,glass,0);box(0,.65,-d*.48,w,1.23,.012,glass,0);for(const x of [-1,1])box(x*w*.48,.65,-d*.48,.024,1.23,.024,metal,0)}
  else if(s==='sink'){box(0,.39,0,w,.78,d,wood);box(0,.80,0,w,.05,d,white);box(0,.828,0,w*.69,.012,d*.65,m.mat('paint','#b9c4c5'),.04);cylinder(0,.91,-d*.32,.022,.022,.17,metal);box(0,.99,-d*.21,.04,.035,d*.25,metal)}
  else{box(0,.05,0,w,.10,d,dark);for(const x of [-1,1])for(const z of [-1,1]){cylinder(x*w*.24,.11,z*d*.24,Math.min(w,d)*.17,Math.min(w,d)*.17,.02,metal);cylinder(x*w*.24,.126,z*d*.24,Math.min(w,d)*.11,Math.min(w,d)*.11,.015,dark)}}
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
  const h=modelHeight(f),r=w*.47;cylinder(0,h*.5,0,r,r*.78,h,paint,d/w);cylinder(0,h+.006,0,r*.72,r*.72,.012,s==='vase'||s==='basket'?dark:fabric,d/w)
 }else if(s==='laptop'){
  box(0,.015,0,w,.03,d,metal,.006);box(0,d*.29,-d*.43,w,.035,d*.58,dark,.006).rotation.x=-Math.PI*.39;box(0,.034,d*.08,w*.83,.008,d*.55,dark,.004)
 }else if(s==='books'||s==='towel'||s==='tray'){
  for(let i=0;i<3;i++)box(0,.018+i*.024,0,w*(1-i*.045),.03,d*(1-i*.045),i%2?cream:paint,.005)
 }else{
  const h=modelHeight(f);box(0,h*.5,0,w,h,d,paint,.025)
  if(['coffeeMachine','microwave'].includes(s)){box(0,h*.62,d*.49,w*.72,h*.48,.02,dark,.006);box(w*.32,h*.85,d*.515,.045,.035,.02,metal)}
 }
 g.rotation.y=-f.rotation*Math.PI/180;g.position.set(f.position.x/100,0,f.position.y/100);return g
}
