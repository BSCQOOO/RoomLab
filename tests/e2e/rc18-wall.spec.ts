import {test,expect} from '@playwright/test'
import * as T from 'three'
import {boundaryGeometry,wallVolume,wallLayers} from '../../src/render3d/wallMesh'
import {buildModel} from '../../src/render3d/scene'
import {createMaterials} from '../../src/render3d/materials'
import type {Wall,Opening} from '../../src/models/project'
const points=[{x:0,y:0},{x:420,y:0},{x:420,y:260},{x:270,y:380},{x:0,y:380}]
const walls:Wall[]=points.map((start,i)=>({id:'w'+i,start,end:points[(i+1)%points.length],thickness:16}))
const openings:Opening[]=[{id:'door',wallId:'w0',kind:'swing',offset:180,width:90,open:.7,side:1},{id:'window',wallId:'w2',kind:'window',offset:90,width:80,open:0,side:1}]
test('墙体边界三角面与外法线严格一致，不包含斜跨墙面',()=>{
 const volumes=walls.map(w=>wallVolume(w,-.08,Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y)/100+.08,0,1.35))
 const l=wallLayers(volumes)[0],g=boundaryGeometry(l.area,0,1.35),p=g.getAttribute('position'),n=g.getAttribute('normal')
 expect(p.count).toBeGreaterThan(12);expect(p.count%3).toBe(0)
 const v=(i:number)=>new T.Vector3().fromBufferAttribute(p,i)
 for(let i=0;i<p.count;i+=3){const a=v(i),b=v(i+1),c=v(i+2),normal=new T.Vector3().fromBufferAttribute(n,i)
  expect(normal.y).toBe(0);expect(normal.length()).toBeCloseTo(1,5)
  expect(b.clone().sub(a).cross(c.clone().sub(a)).normalize().dot(normal)).toBeGreaterThan(.999)
  expect([a.y,b.y,c.y].every(y=>Math.abs(y)<.00001||Math.abs(y-1.35)<.00001)).toBeTruthy()
 }
 g.dispose()
})
test('非规则户型不同相机方向保持同一世界空间几何及正确材质',()=>{
 const b=buildModel({walls,openings,furniture:[]},'high',false),shell=b.model.getObjectByName('unified-wall-shell')!
 const before=new T.Box3().setFromObject(shell),positions=shell.children.map(o=>Array.from((o as T.Mesh).geometry.getAttribute('position').array))
 expect(shell.children.some(o=>o.userData.kind==='baseboard')).toBeTruthy()
 expect(shell.children.some(o=>o.userData.kind==='wall-bottom')).toBeTruthy()
 const camera=new T.OrthographicCamera(-4,4,4,-4,.1,100)
 for(const degree of [0,45,90,180,270,315]){const a=degree*Math.PI/180;camera.position.set(8*Math.cos(a),8,8*Math.sin(a));camera.lookAt(b.center);camera.updateMatrixWorld(true);b.model.updateMatrixWorld(true);expect(new T.Box3().setFromObject(shell).equals(before)).toBeTruthy()}
 expect(shell.children.map(o=>Array.from((o as T.Mesh).geometry.getAttribute('position').array))).toEqual(positions)
 const materials=createMaterials(false),paint=materials.mat('wall','#f4f1ec');expect(paint.map).toBeNull();expect(paint.normalMap).toBeNull();expect(paint.roughness).toBeGreaterThan(.8)
 materials.dispose();b.dispose()
})
