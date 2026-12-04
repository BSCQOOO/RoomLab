import {test,expect} from '@playwright/test'
import {analyzeSpace,findCollisions,overlaps} from '../../src/editor/spatialAnalysis'
import {newPlacement} from '../../src/editor/furniture'
import type {Wall} from '../../src/models/project'
const p=[{x:0,y:0},{x:400,y:0},{x:400,y:300},{x:0,y:300}],walls:Wall[]=p.map((start,i)=>({id:String(i),start,end:p[(i+1)%4],thickness:12}))
const desk={id:'d',name:'桌',category:'书房',width:100,depth:100,color:'#ccbbaa',shape:'desk' as const}
test('家具并集面积、非强制碰撞与旋转检测',()=>{
 const a=newPlacement(desk,{x:150,y:150}),b=newPlacement(desk,{x:150,y:150})
 const m=analyzeSpace(walls,[],[a,b])
 expect(m.area).toBe(12);expect(m.occupied).toBeCloseTo(1,2);expect(m.free).toBeCloseTo(11,2);expect(m.collisions).toHaveLength(1)
 expect(findCollisions(walls,[],[{...a,position:{x:0,y:100}}])).toHaveLength(1)
 expect(overlaps(a,{...b,position:{x:300,y:150},rotation:45})).toBeFalsy()
 expect(findCollisions(walls,[],[a,{...b,resource:{...desk,shape:'rug'}}])).toHaveLength(0)
})
test('碰撞提示不阻止保存，分析显示真实碰撞',async({page})=>{
 await page.setViewportSize({width:1440,height:900})
 const a=newPlacement(desk,{x:150,y:150}),b=newPlacement(desk,{x:150,y:150})
 await page.addInitScript(data=>{if(!localStorage.getItem('roomlab.projects.v1'))localStorage.setItem('roomlab.projects.v1',JSON.stringify({schemaVersion:1,projects:[data]}))},{id:'collision',name:'碰撞方案',updatedAt:'2026-12-04T00:00:00Z',walls,openings:[],furniture:[a,b],snapshots:[]})
 await page.goto('/#/projects');await page.getByRole('link',{name:'打开方案'}).click()
 await expect(page.getByTestId('collision-mark')).toHaveCount(2)
 await page.getByLabel('碰撞提醒').uncheck();await expect(page.getByTestId('collision-mark')).toHaveCount(0)
 await page.getByRole('link',{name:'空间分析',exact:true}).click();await page.getByLabel('选择方案').selectOption('collision')
 await expect(page.getByTestId('analysis-collisions')).toHaveText('1')
 await expect(page.getByTestId('occupied-area')).toHaveText('1.00 m²')
})
