import * as T from 'three'
export function handleLayout(width:number,height:number,dir:1|-1){
 const inset=Math.min(.065,width*.18),x=dir*(width-inset),y=Math.max(.025,Math.min(1.0,height-.12))
 return {x,y,dir,inset}
}
// All dimensions are in metres in the rotating door leaf's local frame.
export function addLeverHandles(pivot:T.Group,width:number,height:number,dir:1|-1,material:T.Material,id:string){
 const {x,y}=handleLayout(width,height,dir)
 function add(geometry:T.BufferGeometry,x:number,y:number,z:number,kind:string){
  const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData={kind,id};pivot.add(mesh);return mesh
 }
 for(const side of [-1,1]){
  const rose=add(new T.CylinderGeometry(.025,.025,.006,24),x,y,side*.022,'handle-plate');rose.rotation.x=Math.PI/2
  const spindle=add(new T.CylinderGeometry(.009,.009,.038,16),x,y,side*.042,'handle-spindle');spindle.rotation.x=Math.PI/2
  const length=Math.min(.105,width*.28)
  const lever=add(new T.CapsuleGeometry(.008,Math.max(.001,length-.016),5,12),x-dir*length*.45,y,side*.062,'handle');lever.rotation.z=Math.PI/2
 }
}
