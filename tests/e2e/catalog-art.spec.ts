import {test,expect} from '@playwright/test'
test('扩展家具库及独立材质 SVG 渲染',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/library')
 await expect(page.locator('.resource-card')).toHaveCount(126)
 await page.getByRole('button',{name:'厨房',exact:true}).click();await expect(page.getByRole('link',{name:/双开门冰箱/})).toBeVisible()
 await expect(page.getByRole('link',{name:/四眼燃气灶/})).toBeVisible()
 await expect.poll(()=>page.locator('.resource-card svg linearGradient').count()).toBeGreaterThan(0)
 await page.getByRole('link',{name:/双开门冰箱/}).click()
 await expect(page.getByRole('heading',{name:'双开门冰箱'})).toBeVisible()
})
