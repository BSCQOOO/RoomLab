import {test,expect} from '@playwright/test'
test('工具分组与移动端基础编辑',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('移动工作台');await page.getByRole('button',{name:'创建方案',exact:true}).click()
 const canvas=page.getByTestId('plan-canvas');await expect(canvas).toBeVisible()
 await expect(page.getByTestId('furniture-shelf')).toBeHidden()
 await page.getByRole('button',{name:'家具与套装',exact:true}).click();await expect(page.getByTestId('furniture-shelf')).toBeVisible()
 await page.getByRole('button',{name:'收起资源栏'}).click();await expect(page.getByTestId('furniture-shelf')).toBeHidden()
 await page.getByRole('button',{name:'绘制墙体',exact:true}).click()
 await canvas.scrollIntoViewIfNeeded()
 for(const [x,y] of [[0,0],[400,0],[400,300],[0,300],[0,0]]){
  const p=await canvas.evaluate((el,xy)=>{const p=new DOMPoint(xy[0],xy[1]).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}},[x,y]);await page.mouse.click(p.x,p.y)
 }
 await expect(page.getByTestId('room-face')).toHaveCount(1)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
 await page.getByRole('button',{name:'项目设置'}).click();await expect(page.getByLabel('快照名称')).toBeVisible()
})
