import {test,expect} from '@playwright/test'
test('画布背景选择与重开保留',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('背景验证');await page.getByRole('button',{name:'创建方案',exact:true}).click()
 await page.getByRole('button',{name:'画布背景',exact:true}).click()
 const pop=page.getByRole('dialog',{name:'画布背景设置'}),button=page.getByRole('button',{name:'画布背景',exact:true})
 await expect(pop).toBeVisible();expect((await pop.boundingBox())!.y).toBeGreaterThan((await button.boundingBox())!.y+(await button.boundingBox())!.height-1)
 await expect(page.getByTestId('workspace-inspector').getByLabel('背景样式')).toHaveCount(0)
 await page.getByLabel('背景样式').selectOption('dots');await expect(page.getByTestId('canvas-background')).toHaveAttribute('fill','url(#dot-grid)')
 await page.reload();await expect(page.getByTestId('canvas-background')).toHaveAttribute('fill','url(#dot-grid)')
 await page.getByRole('button',{name:'画布背景',exact:true}).click();await page.getByRole('button',{name:'恢复默认背景'}).click()
 await expect(page.getByTestId('canvas-background')).toHaveAttribute('fill','url(#major-grid)')
})
