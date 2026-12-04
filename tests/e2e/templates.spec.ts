import {test,expect} from '@playwright/test'
import {mergeTemplate,placePreview,type RoomTemplate} from '../../src/editor/templates'
import {detectRooms} from '../../src/editor/geometry'
const t:RoomTemplate={id:'a',name:'单间',points:[{x:0,y:0},{x:400,y:0},{x:400,y:300},{x:0,y:300}]}
test('模块边缘吸附与公共墙自动合并',()=>{
 const a=mergeTemplate([],placePreview(t,{x:0,y:0},0,[],10,true),12)
 const b=mergeTemplate(a,placePreview(t,{x:403,y:2},0,a,10,true),12)
 expect(b).toHaveLength(7);expect(detectRooms(b).map(r=>r.area).sort()).toEqual([12,12])
})
test('模块旋转后保持房间面积',()=>{
 const rooms=detectRooms(mergeTemplate([],placePreview(t,{x:50,y:90},37,[],10,false),12))
 expect(rooms).toHaveLength(1);expect(rooms[0].area).toBeCloseTo(12,3)
})
test('画布放置模块与跨页面面积分析',async({page},testInfo)=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('模块拼接');await page.getByRole('button',{name:'创建方案'}).click()
 await page.getByRole('button',{name:'户型与门窗',exact:true}).click();await page.getByLabel('户型模块').selectOption('room-rect')
 const canvas=page.getByTestId('plan-canvas')
 async function click(x:number,y:number){const p=await canvas.evaluate((el,xy)=>{const p=new DOMPoint(xy[0],xy[1]).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}},[x,y]);await page.mouse.click(p.x,p.y)}
 await click(0,0);await click(400,0)
 await expect(page.getByTestId('room-face')).toHaveCount(2)
 await expect(page.getByTestId('wall-segment')).toHaveCount(7)
 await expect(page.getByTestId('room-summary')).toContainText('24.00 m²')
 await page.screenshot({path:testInfo.outputPath('v0.2.0-module-assembly.png')})
 await page.getByRole('link',{name:'空间分析',exact:true}).click()
 await page.getByLabel('选择方案').selectOption({label:'模块拼接'})
 await expect(page.getByTestId('analysis-area')).toHaveText('24.00 m²')
})
