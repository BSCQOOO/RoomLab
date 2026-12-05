import {test,expect} from '@playwright/test'
test('切换导航与刷新后恢复最后打开的方案，删除后不再恢复',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 async function create(name:string){await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill(name);await page.getByRole('button',{name:'创建方案',exact:true}).click();await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();return page.url()}
 await create('方案 A')
 await page.getByRole('link',{name:'← 我的方案'}).click()
 const url=await create('方案 B')
 const canvas=page.getByTestId('plan-canvas')
 for(const xy of [[0,0],[300,0]]){
  const p=await canvas.evaluate((el,xy)=>{const p=new DOMPoint(xy[0],xy[1]).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}},xy)
  await page.mouse.click(p.x,p.y)
 }
 await expect(page.getByTestId('wall-segment')).toHaveCount(1)
 const nav=page.getByRole('navigation',{name:'主导航'})
 await nav.getByRole('link',{name:'家具库',exact:true}).click()
 await nav.getByRole('link',{name:'工作台',exact:true}).click()
 await expect(page).toHaveURL(url);await expect(page.getByTestId('wall-segment')).toHaveCount(1)
 await page.goto('/#/editor');await expect(page).toHaveURL(url)
 await nav.getByRole('link',{name:'我的方案',exact:true}).click()
 const card=page.locator('.project-card').filter({has:page.getByRole('heading',{name:'方案 B',exact:true})})
 page.once('dialog',d=>d.accept());await card.getByRole('button',{name:'删除',exact:true}).click()
 await nav.getByRole('link',{name:'工作台',exact:true}).click()
 await expect(page.getByRole('heading',{name:'设计工作台',exact:true})).toBeVisible()
 await expect(page.getByTestId('plan-canvas')).toHaveCount(0)
})
