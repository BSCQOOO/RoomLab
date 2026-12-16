import {test,expect} from '@playwright/test'
import * as T from 'three'
import {fitPerspective,resizePerspective} from '../../src/render3d/camera'
import {floorOcclusion} from '../../src/render3d/floorOcclusion'
import {batchStaticMeshes} from '../../src/render3d/staticMeshes'
import {buildModel} from '../../src/render3d/scene'
import {detectRooms} from '../../src/editor/geometry'
import type {Wall,Opening} from '../../src/models/project'

const polygon=[{x:0,y:0},{x:500,y:0},{x:500,y:350},{x:0,y:350}]
const walls:Wall[]=polygon.map((start,i)=>({id:'w'+i,start,end:polygon[(i+1)%4],thickness:14}))

test('旋转、平移并缩放后往返横竖屏不丢失取景',()=>{
 const box=new T.Box3(new T.Vector3(-4,0,3),new T.Vector3(14,2,15))
 const camera=new T.PerspectiveCamera()
 fitPerspective(camera,box,1.7)
 const pivot=box.getCenter(new T.Vector3()).add(new T.Vector3(2,1,-1))
 camera.position.sub(pivot).multiplyScalar(.76).applyAxisAngle(new T.Vector3(0,1,0),.4).add(pivot)
 camera.lookAt(pivot)
 const start=camera.position.clone(),orientation=camera.quaternion.clone()
 resizePerspective(camera,box,.43,pivot)
 expect(camera.position.distanceTo(pivot)).toBeGreaterThan(start.distanceTo(pivot))
 resizePerspective(camera,box,1.7,pivot)
 expect(camera.position.distanceTo(start)).toBeLessThan(1e-7)
 expect(camera.quaternion.angleTo(orientation)).toBeLessThan(1e-6)
})

test('门窗不混用：阳台推拉门有通透双扇，卫生间推拉门不改为玻璃',()=>{
 const slider:Opening={id:'s',kind:'sliding',offset:220,width:205,side:1,open:.6,wallId:'w2'}
 const id=detectRooms(walls)[0].id
 for(const name of ['阳台','卫生间']){
  const b=buildModel({walls,openings:[slider],roomNames:{[id]:name},furniture:[]},'high',false)
  const parts:T.Mesh[]=[]
  b.model.traverse(o=>{if(o instanceof T.Mesh&&o.userData.id===slider.id)parts.push(o)})
  const glass=parts.filter(o=>o.userData.kind==='glass')
  expect(glass).toHaveLength(name==='阳台'?2:0)
  expect(glass.every(o=>!o.castShadow)).toBe(true)
  expect(parts.filter(o=>o.userData.kind==='door-track')).toHaveLength(1)
  expect(parts.filter(o=>o.userData.kind==='handle')).toHaveLength(2)
  b.dispose()
 }
})

test('地面接触遮蔽沿家具长轴旋转，近壁和房间中心不混淆',()=>{
 for(const rotation of [0,45,90,135]){
  const ao=floorOcclusion(walls,[],[{id:'bench',resourceId:'bench',width:185,depth:45,position:{x:250,y:175},rotation}])!
  const data=ao.map.image.data as Uint8Array,n=ao.map.image.width
  const at=(theta:number)=>{
   const t=theta*Math.PI/180
   const [u,v]=ao.uv(2.5+.7*Math.cos(t),1.75+.7*Math.sin(t))
   return data[(Math.floor(v*n)*n+Math.floor(u*n))*4]
  }
  expect(at(rotation)).toBeLessThan(at(rotation+90)-90)
  ao.map.dispose()
 }
})

test('门窗合批跳过隐藏节点，保留仍被引用的几何体',()=>{
 const root=new T.Group(),hidden=new T.Group(),material=new T.MeshStandardMaterial()
 const shared=new T.BoxGeometry(1,1,.04)
 let disposed=0
 shared.addEventListener('dispose',()=>disposed++)
 hidden.visible=false;root.add(hidden);hidden.add(new T.Mesh(shared,material))
 for(let i=0;i<4;i++){
  const frame=new T.Mesh(shared,material)
  frame.position.x=i*2;root.add(frame)
 }
 expect(batchStaticMeshes(root)).toBe(3)
 expect(hidden.children).toHaveLength(1)
 expect(disposed).toBe(0)
 root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
 material.dispose()
})
