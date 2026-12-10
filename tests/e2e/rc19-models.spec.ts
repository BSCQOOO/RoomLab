import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {detailedModelIds} from '../../src/render3d/catalogModels'
import {createFurniture} from '../../src/render3d/furnitureModels'
import {createMaterials} from '../../src/render3d/materials'
import type {Furniture} from '../../src/models/project'
test('专用目录模型匹配资源ID及尺寸，转角沙发空区不被实体填满',()=>{
 const items=JSON.parse(readFileSync(new URL('../../public/data/furniture.json',import.meta.url),'utf8')) as Furniture[],m=createMaterials(false)
 expect(new Set(detailedModelIds).size).toBe(detailedModelIds.length)
 expect(detailedModelIds.length).toBeGreaterThanOrEqual(40)
 for(const id of detailedModelIds){const item=items.find(x=>x.id===id)!;expect(item).toBeTruthy();const g=createFurniture({id,resourceId:id,resource:item,width:item.width,depth:item.depth,position:{x:0,y:0},rotation:0},m,true)
 expect(g.userData.detailModel).toBe(true);const bounds=new T.Box3().setFromObject(g),size=bounds.getSize(new T.Vector3())
 expect(size.x).toBeLessThanOrEqual(item.width/100+.03);expect(size.z).toBeLessThanOrEqual(item.depth/100+.03)
 if(id.startsWith('sectional')){g.updateMatrixWorld(true);const ray=new T.Raycaster(new T.Vector3(-item.width/400,3,item.depth/400),new T.Vector3(0,-1,0));expect(ray.intersectObject(g,true)).toHaveLength(0)}
 g.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})}
 m.dispose()
})
