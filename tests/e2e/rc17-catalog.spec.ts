import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {createFurniture} from '../../src/render3d/furnitureModels'
import {createMaterials} from '../../src/render3d/materials'
import type {Furniture} from '../../src/models/project'
test('126件目录均有有限有效的三维网格和资源ID',()=>{
 const items=JSON.parse(readFileSync(new URL('../../public/data/furniture.json',import.meta.url),'utf8')) as Furniture[]
 expect(items).toHaveLength(126)
 const materials=createMaterials(false)
 for(const item of items){
  const g=createFurniture({id:item.id,resourceId:item.id,resource:item,width:item.width,depth:item.depth,position:{x:0,y:0},rotation:37},materials,true)
  expect(g.userData.modelId).toBe(item.id)
  let count=0;g.traverse(o=>{if(o instanceof T.Mesh){count++;const a=o.geometry.getAttribute('position');expect(a.count).toBeGreaterThan(0);expect(Number.isFinite(a.getX(0))).toBeTruthy();o.geometry.dispose()}})
  expect(count,item.id).toBeGreaterThan(0)
  const b=new T.Box3().setFromObject(g);expect(Number.isFinite(b.max.y),item.id).toBeTruthy();expect(b.max.y,item.id).toBeGreaterThan(0)
 }
 materials.dispose()
})
