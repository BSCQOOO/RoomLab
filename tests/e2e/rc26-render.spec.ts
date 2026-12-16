import {test,expect} from '@playwright/test'
import * as T from 'three'
import {groundFurniture,floorSurface} from '../../src/render3d/furnitureGrounding'
import {batchStaticMeshes} from '../../src/render3d/staticMeshes'
import type {Furniture,FurniturePlacement} from '../../src/models/project'
const placement=(shape:Furniture['shape'],id:string,x:number,width:number,depth:number):FurniturePlacement=>({id,resourceId:id,position:{x,y:0},rotation:0,width,depth,resource:{id,name:id,shape,width,depth,category:'测试',color:'#ffffff'}})
test('摆件使用网格真实顶面，桌缘悬空时不自动挂上去',()=>{
 const mat=new T.MeshStandardMaterial()
 const object=(geo:T.BufferGeometry,x:number,y:number)=>{
  const mesh=new T.Mesh(geo,mat),g=new T.Group();mesh.position.y=y;g.position.x=x;g.add(mesh);return g
 }
 const desk={placement:placement('desk','d',0,100,70),object:object(new T.BoxGeometry(1,.40,.70),0,.47)}
 const lamp={placement:placement('lamp','lamp-milk',0,20,20),object:object(new T.BoxGeometry(.20,.18,.20),0,.03)}
 const edge={placement:placement('books','edge',46,24,18),object:object(new T.BoxGeometry(.24,.08,.18),.46,.04)}
 groundFurniture([lamp,desk,edge])
 const box=(g:T.Group)=>new T.Box3().setFromObject(g)
 expect(box(desk.object).min.y).toBeCloseTo(floorSurface)
 expect(box(lamp.object).min.y).toBeCloseTo(box(desk.object).max.y+.001)
 expect(box(edge.object).min.y).toBeCloseTo(floorSurface)
 for(const o of [desk,lamp,edge])o.object.traverse(n=>{if(n instanceof T.Mesh)n.geometry.dispose()})
 mat.dispose()
})
test('不透明部件合批保留坐标和透明件，显著减少 draw call 数',()=>{
 const root=new T.Group(),mat=new T.MeshStandardMaterial(),glass=new T.MeshBasicMaterial({transparent:true,opacity:.5})
 for(let i=0;i<5;i++){
  const g=new T.Group();g.userData.kind='furniture';g.position.set(i*.5,0,1);g.rotation.y=i*.21;root.add(g)
  const base=new T.Mesh(new T.BoxGeometry(.44,.65,.35),mat);base.position.y=.32;g.add(base)
  const pane=new T.Mesh(new T.PlaneGeometry(.25,.31),glass);pane.position.y=.38;g.add(pane)
 }
 const box1=new T.Box3().setFromObject(root,true)
 expect(batchStaticMeshes(root)).toBe(4)
 let opaque=0,transparent=0;root.traverse(n=>{if(n instanceof T.Mesh){n.geometry.dispose();if(n.material===glass)transparent++;else opaque++}})
 expect([opaque,transparent]).toEqual([1,5])
 const box2=new T.Box3().setFromObject(root,true)
 expect(box1.min.distanceTo(box2.min)).toBeLessThan(1e-6)
 expect(box1.max.distanceTo(box2.max)).toBeLessThan(1e-6)
 mat.dispose();glass.dispose()
})
