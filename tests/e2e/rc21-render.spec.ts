import {test,expect} from '@playwright/test'
import * as T from 'three'
import {fitPerspective,perspectiveDistance,perspectiveFov,orbitLimits} from '../../src/render3d/camera'
import {floorOcclusion} from '../../src/render3d/floorOcclusion'
import {detailedModelIds} from '../../src/render3d/catalogModels'
test('32度透视相机不同窗口与完整方位取景不裁切',()=>{
 const bounds=new T.Box3(new T.Vector3(-.3,-.12,0),new T.Vector3(8,1.35,4)),center=bounds.getCenter(new T.Vector3()),camera=new T.PerspectiveCamera()
 for(const aspect of [.65,1,1.78,2.2]){
  fitPerspective(camera,bounds,aspect);expect(camera.fov).toBe(perspectiveFov);expect(camera.aspect).toBe(aspect)
  for(const polar of [orbitLimits.min,orbitLimits.max])for(let az=0;az<360;az+=30){
   camera.position.copy(center).add(new T.Vector3().setFromSphericalCoords(perspectiveDistance(bounds,aspect),polar,az*Math.PI/180));camera.lookAt(center);camera.updateMatrixWorld(true)
   for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const p=new T.Vector3(x,y,z).project(camera);expect(Math.abs(p.x)).toBeLessThan(1);expect(Math.abs(p.y)).toBeLessThan(1)}
  }
 }
})
test('墙边环境遮蔽强于室内且门洞保持开放',()=>{
 const ao=floorOcclusion([{id:'w',start:{x:0,y:0},end:{x:400,y:0},thickness:16}],[{id:'d',wallId:'w',kind:'swing',offset:200,width:90,open:0,side:1}])!
 const data=ao.map.image.data as Uint8Array,n=ao.map.image.width
 const at=(x:number,z:number)=>{const [u,v]=ao.uv(x,z);return data[(Math.floor(v*n)*n+Math.floor(u*n))*4]}
 expect(at(.5,.1)).toBeLessThan(at(2,.1));expect(at(.5,.1)).toBeLessThan(at(.5,.22));ao.map.dispose()
})
test('常用沙发床桌椅与柜体均注册独立模型',()=>{
 for(const id of ['sofa-linen','sofa-sand','bed-oak','bed-single','chair-green','table-round','coffee-oak','cabinet-oak','cabinet-wardrobe'])expect(detailedModelIds).toContain(id)
})
