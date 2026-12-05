import {test,expect} from '@playwright/test'
import * as T from 'three'
import {positionCamera,setFrustum,orbitLimits} from '../../src/render3d/camera'
import {createMaterials} from '../../src/render3d/materials'
import {wallVolume,createWallMesh} from '../../src/render3d/wallMesh'
import type {Wall} from '../../src/models/project'
test('正交相机在全周旋转和不同窗口比例下保持等比例及完整取景',()=>{
 const bounds=new T.Box3(new T.Vector3(-.3,-.12,0),new T.Vector3(8,1.35,4)),center=bounds.getCenter(new T.Vector3())
 const camera=new T.OrthographicCamera(-1,1,1,-1,.05,100)
 for(const aspect of [.65,1,1.78,2.2]){
  for(const view of ['top','iso'] as const){
   setFrustum(camera,bounds,aspect,view);positionCamera(camera,center,8,view)
   expect((camera.right-camera.left)/(camera.top-camera.bottom)).toBeCloseTo(aspect,8)
   for(const polar of view==='top'?[.0001]:[orbitLimits.min,orbitLimits.initial,orbitLimits.max]){
    for(let az=0;az<360;az+=15){
     camera.position.copy(center).add(new T.Vector3().setFromSphericalCoords(28,polar,az*Math.PI/180));camera.lookAt(center);camera.updateMatrixWorld(true)
     if(view==='top'&&az!==0)continue
     for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
      const p=new T.Vector3(x,y,z).project(camera);expect(Math.abs(p.x)).toBeLessThan(1);expect(Math.abs(p.y)).toBeLessThan(1)
     }
    }
   }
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
