import {test,expect} from '@playwright/test'
import {containsFurniture,newPlacement} from '../../src/editor/furniture'
test('旋转家具的命中检测',()=>{
 const f=newPlacement({id:'desk',name:'书桌',category:'书房',width:120,depth:60,color:'#cbb393',shape:'desk'},{x:100,y:100})
 f.rotation=90;expect(containsFurniture(f,{x:100,y:150})).toBeTruthy();expect(containsFurniture(f,{x:150,y:100})).toBeFalsy()
})
test('放置、拖动、旋转、尺寸和持久化',async({page},testInfo)=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('家具验证');await page.getByRole('button',{name:'创建方案'}).click()
 await page.getByRole('button',{name:'家具与套装',exact:true}).click()
 await page.getByTestId('shelf-sofa-linen').click()
 const canvas=page.getByTestId('plan-canvas')
 async function coord(x:number,y:number){return canvas.evaluate((el,xy)=>{const p=new DOMPoint(xy[0],xy[1]).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}},[x,y])}
 const a=await coord(200,150);await page.mouse.click(a.x,a.y)
 const item=page.getByTestId('furniture-placement');await expect(item).toHaveCount(1)
 await page.getByRole('button',{name:'旋转 90°'}).click()
 await expect(page.getByLabel('家具旋转')).toHaveValue('90')
 await page.getByLabel('家具宽度').fill('240');await page.getByLabel('家具宽度').press('Tab')
 await expect(page.getByLabel('家具宽度')).toHaveValue('240')
 const start=await coord(200,150),b=await coord(300,200);await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:5});await page.mouse.up()
 await expect(item).toHaveAttribute('transform',/translate\(300 200\) rotate\(90\)/)
 await page.screenshot({path:testInfo.outputPath('v0.3.0-furniture.png')})
 await page.reload();await expect(item).toHaveCount(1);await expect(item).toHaveAttribute('transform',/translate\(300 200\) rotate\(90\)/)
})
