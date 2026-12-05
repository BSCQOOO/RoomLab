import {test,expect} from '@playwright/test'
import * as T from 'three'
import {handleLayout,addLeverHandles} from '../../src/render3d/doorHardware'
test('门把手距自由边65mm，距地1m，双扇镜像并随门转动',()=>{
 const mat=new T.MeshStandardMaterial(),a=new T.Group(),b=new T.Group()
 expect(handleLayout(.85,1.315,1).x).toBeCloseTo(.785);expect(handleLayout(.85,1.315,-1).x).toBeCloseTo(-.785);expect(handleLayout(.85,1.315,1).y).toBe(1)
 addLeverHandles(a,.85,1.315,1,mat,'a');addLeverHandles(b,.85,1.315,-1,mat,'b')
 const handles=a.children.filter(x=>x.userData.kind==='handle');expect(handles).toHaveLength(2)
 expect(handles[0].position.z).toBeCloseTo(-handles[1].position.z)
 const before=handles[0].getWorldPosition(new T.Vector3());a.rotation.y=Math.PI/2;a.updateMatrixWorld(true);const after=handles[0].getWorldPosition(new T.Vector3());expect(after.x).toBeCloseTo(before.z);expect(after.z).toBeCloseTo(-before.x)
 expect(b.children.filter(x=>x.userData.kind==='handle')[0].position.x).toBeCloseTo(-handles[0].position.x)
 for(const g of [a,b])g.traverse(x=>{if(x instanceof T.Mesh)x.geometry.dispose()});mat.dispose()
})
