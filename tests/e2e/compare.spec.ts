import {test,expect} from '@playwright/test'
test('双方案共用比例尺并导出 PNG 海报',async({page})=>{
 const mk=(id:string,name:string,w:number)=>({id,name,updatedAt:'2026-12-04T00:00:00Z',walls:[{id:'w',start:{x:0,y:0},end:{x:w,y:0},thickness:12}],openings:[],furniture:[],snapshots:[]})
 await page.addInitScript(projects=>localStorage.setItem('roomlab.projects.v1',JSON.stringify({schemaVersion:1,projects})),[mk('a','方案甲',400),mk('b','方案乙',600)])
 await page.goto('/#/compare');await page.getByLabel('方案 A').selectOption('a');await page.getByLabel('方案 B').selectOption('b')
 const chart=page.getByTestId('butterfly-chart');await expect(chart).toBeVisible();const lengthRow=chart.getByRole('row').filter({has:chart.getByRole('rowheader').filter({hasText:'墙体总长度'})});await expect(lengthRow).toContainText('4.00 m');await expect(lengthRow).toContainText('6.00 m');expect(await lengthRow.locator('.wing-a i').evaluate(el=>parseFloat((el as HTMLElement).style.width))).toBeCloseTo(100*4/6);expect(await lengthRow.locator('.wing-b i').evaluate(el=>parseFloat((el as HTMLElement).style.width))).toBe(100)
 const previews=page.getByTestId('plan-preview');await expect(previews).toHaveCount(2)
 expect(await previews.nth(0).getAttribute('viewBox')).toBe(await previews.nth(1).getAttribute('viewBox'))
 await page.getByLabel('统一坐标与比例尺').uncheck()
 expect(await previews.nth(0).getAttribute('viewBox')).not.toBe(await previews.nth(1).getAttribute('viewBox'))
 const d=page.waitForEvent('download');await page.getByRole('button',{name:'导出分享海报'}).first().click();const file=await d;expect(file.suggestedFilename()).toMatch(/\.png$/);expect(await file.failure()).toBeNull()
})
