import {test,expect} from '@playwright/test'
import {snapFurniture} from '../../src/editor/furnitureSnap'
import {wallDimensions} from '../../src/editor/dimensions'
import {newPlacement} from '../../src/editor/furniture'
import {findCollisions} from '../../src/editor/spatialAnalysis'
const desk={id:'desk',name:'桌',category:'书房',width:100,depth:80,color:'#ccbbaa',shape:'desk' as const}
const walls=[{id:'w',start:{x:0,y:0},end:{x:400,y:0},thickness:12}]
test('家具吸附墙面及邻近家具边缘，尺寸按中心线计算',()=>{
 const item=newPlacement(desk,{x:200,y:51}),snap=snapFurniture(item,walls,[],12)
 expect(snap.position.y).toBe(46);expect(snap.kind).toBe('wall')
 expect(findCollisions(walls,[],[{...item,position:snap.position}])).toHaveLength(0)
 const other=newPlacement(desk,{x:200,y:200}),near=newPlacement(desk,{x:306,y:200})
 expect(snapFurniture(near,[],[other],12).position.x).toBe(300)
 expect(wallDimensions(walls)[0].length).toBe(400)
})
test('家具预览在提交之前提示碰撞，尺寸开关可用',async({page})=>{
 await page.setViewportSize({width:1440,height:900})
 await page.addInitScript(data=>{if(!localStorage.getItem('roomlab.projects.v1'))localStorage.setItem('roomlab.projects.v1',JSON.stringify({schemaVersion:1,projects:[data]}))},{id:'live',name:'拖动验证',updatedAt:'2026-12-04T00:00:00Z',walls,openings:[],furniture:[newPlacement(desk,{x:250,y:200})],snapshots:[]})
 await page.goto('/#/projects');await page.getByRole('link',{name:'打开方案'}).click()
 await expect(page.getByTestId('wall-dimension')).toHaveCount(1)
 await page.getByLabel('尺寸标注').uncheck();await expect(page.getByTestId('wall-dimension')).toHaveCount(0)
 await page.getByLabel('智能吸附').uncheck();await page.getByTestId('shelf-sofa-linen').click()
 const canvas=page.getByTestId('plan-canvas')
 const point=await canvas.evaluate(el=>{const p=new DOMPoint(250,200).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}})
 await page.mouse.move(point.x,point.y)
 await expect(page.getByTestId('placement-preview')).toHaveAttribute('data-conflict','true')
 await expect(page.getByTestId('furniture-placement')).toHaveCount(1)
 await page.getByLabel('碰撞提醒').uncheck();await page.mouse.move(point.x,point.y)
 await expect(page.getByTestId('placement-preview')).toHaveAttribute('data-conflict','false')
})
