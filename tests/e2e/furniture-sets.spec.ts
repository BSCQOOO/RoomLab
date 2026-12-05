import {test,expect} from '@playwright/test'
import {instantiateSet} from '../../src/editor/furnitureSets'
test('套装旋转与独立家具坐标',()=>{
 const items=instantiateSet({id:'s',name:'组合',items:[{resourceId:'r',x:100,y:0,rotation:0}]},[{id:'r',name:'桌',category:'餐厅',width:100,depth:100,color:'#ccbbaa',shape:'table'}],{x:10,y:20},90)
 expect(items[0].position.x).toBeCloseTo(10);expect(items[0].position.y).toBeCloseTo(120);expect(items[0].rotation).toBe(90)
})
test('套装分类整体撤销并保留旧方案自定义实例',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('套装验证');await page.getByRole('button',{name:'创建方案'}).click()
 await page.getByRole('button',{name:'家具与套装',exact:true}).click()
 await page.getByRole('button',{name:'家具套装',exact:true}).click();await page.getByTestId('shelf-set-study').click()
 const canvas=page.getByTestId('plan-canvas')
 const p=await canvas.evaluate(el=>{const p=new DOMPoint(250,200).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}})
 await page.mouse.click(p.x,p.y);await expect(page.getByTestId('furniture-placement')).toHaveCount(4)
 await page.getByRole('button',{name:'撤销',exact:true}).click();await expect(page.getByTestId('furniture-placement')).toHaveCount(0)
 await expect(page.getByRole('button',{name:'自定义家具',exact:true})).toHaveCount(0)
 await page.getByRole('button',{name:'重做',exact:true}).click();await expect(page.getByTestId('furniture-placement')).toHaveCount(4)
 await page.reload();await expect(page.getByTestId('furniture-placement')).toHaveCount(4)
})
