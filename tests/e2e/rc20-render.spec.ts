import {test,expect} from '@playwright/test'
import * as T from 'three'
import {positionCamera,setFrustum,fitPerspective,orbitLimits} from '../../src/render3d/camera'
import {createMaterials} from '../../src/render3d/materials'
import {wallVolume,createWallMesh} from '../../src/render3d/wallMesh'
import type {Wall} from '../../src/models/project'
test('俯视正交和自由透视在不同窗口比例下保持等比例及完整取景',()=>{
 const bounds=new T.Box3(new T.Vector3(-.3,-.12,0),new T.Vector3(8,1.35,4)),center=bounds.getCenter(new T.Vector3())
 for(const aspect of [.65,1,1.78,2.2]){
  const top=new T.OrthographicCamera(-1,1,1,-1,.05,100)
  setFrustum(top,bounds,aspect);positionCamera(top,center,8)
  expect((top.right-top.left)/(top.top-top.bottom)).toBeCloseTo(aspect,8)
  const free=new T.PerspectiveCamera()
  fitPerspective(free,bounds,aspect)
  function check(camera:T.Camera){
   for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    const p=new T.Vector3(x,y,z).project(camera);expect(Math.abs(p.x)).toBeLessThan(1);expect(Math.abs(p.y)).toBeLessThan(1)
   }
  }
  check(top)
  const distance=free.position.distanceTo(center)
  for(const polar of [orbitLimits.min,orbitLimits.initial,orbitLimits.max])for(let az=0;az<360;az+=15){
   free.position.copy(center).add(new T.Vector3().setFromSphericalCoords(distance,polar,az*Math.PI/180))
   free.lookAt(center);free.updateMatrixWorld(true);check(free)
  }
 }
})
test('无需下载的六类PBR材质均拥有独立颜色、法线、粗糙度贴图',()=>{
 const m=createMaterials(true)
 for(const k of ['wall','wood','floor','fabric','stone','tile'] as const){
  const mat=m.mat(k);expect(mat.map).toBeTruthy();expect(mat.normalMap).toBeTruthy();expect(mat.roughnessMap).toBeTruthy()
  expect(mat.map).not.toBe(mat.normalMap);expect(mat.normalMap).not.toBe(mat.roughnessMap)
  expect(mat.map!.colorSpace).toBe(T.SRGBColorSpace);expect(mat.normalMap!.colorSpace).toBe(T.NoColorSpace)
  const data=(mat.roughnessMap as T.DataTexture).image.data as Uint8Array;expect(new Set(data).size).toBeGreaterThan(5)
 }
 m.dispose()
})
test('分层相交斜墙的顶面及底面三角形朝向与法线一致',()=>{
 const w:Wall={id:'a',start:{x:0,y:0},end:{x:400,y:0},thickness:16},v:Wall={id:'b',start:{x:200,y:0},end:{x:320,y:280},thickness:20}
 const mat=new T.MeshStandardMaterial(),g=createWallMesh([wallVolume(w,-.08,4.08,0,1.35),wallVolume(v,-.1,3.15,0,.65)],mat,mat)
 let count=0
 g.traverse(o=>{if(!(o instanceof T.Mesh)||!['wall-cap','wall-bottom'].includes(o.userData.kind))return;const p=o.geometry.getAttribute('position'),n=o.geometry.getAttribute('normal'),ix=o.geometry.index!;const vert=(i:number)=>new T.Vector3().fromBufferAttribute(p,i)
  for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2),cross=vert(b).sub(vert(a)).cross(vert(c).sub(vert(a)));if(cross.length()<1e-9)continue
   expect(cross.normalize().dot(new T.Vector3().fromBufferAttribute(n,a))).toBeGreaterThan(.999);count++
  }
  o.geometry.dispose()
 });expect(count).toBeGreaterThan(4);mat.dispose()
})
