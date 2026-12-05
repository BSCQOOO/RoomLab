import {test,expect} from '@playwright/test'
test('家具详情直接选择方案并放置',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('资源联动');await page.getByRole('button',{name:'创建方案',exact:true}).click()
 await page.getByRole('navigation',{name:'主导航'}).getByRole('link',{name:'家具库',exact:true}).click()
 await page.getByRole('link',{name:/亚麻三人沙发/}).click()
 await page.getByLabel('添加到方案').selectOption({label:'资源联动'});await page.getByRole('button',{name:'前往放置'}).click()
 await expect(page.getByTestId('shelf-sofa-linen')).toHaveAttribute('aria-pressed','true')
 const canvas=page.getByTestId('plan-canvas');const p=await canvas.evaluate(el=>{const p=new DOMPoint(250,200).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}})
 await page.mouse.click(p.x,p.y);await expect(page.getByTestId('furniture-placement')).toHaveCount(1)
})
