import {test,expect} from '@playwright/test'
import {wallDimensions,dimensionPath} from '../../src/editor/dimensions'
test('工字标注有独立端帽且不延伸到墙面',()=>{
 const wall={id:'w',start:{x:0,y:0},end:{x:400,y:0},thickness:12}
 const d=wallDimensions([wall],48)[0],path=dimensionPath(d,6)
 expect(path.match(/M/g)).toHaveLength(3);const ys=path.match(/[-+]?\d+(?:\.\d+)?/g)!.map(Number).filter((_,i)=>i%2===1);expect(Math.min(...ys)).toBeGreaterThan(wall.thickness/2)
})
test('画布模式胶囊、默认墙厚及右键限制，R 每次一度与重复键',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('RC11 交互');await page.getByRole('button',{name:'创建方案',exact:true}).click()
 const dock=page.getByTestId('workspace-tools'),inspector=page.getByTestId('workspace-inspector'),canvas=page.getByTestId('plan-canvas'),modes=page.getByRole('group',{name:'画布模式'})
 await expect(dock.getByLabel('新建墙体厚度')).toBeVisible()
 await expect(inspector.getByLabel('新建墙体厚度')).toHaveCount(0)
 await expect(dock.getByRole('button',{name:'布局建议',exact:true})).toHaveCount(0)
 await expect(modes.getByTestId('liquid-pill')).toBeVisible()
 const pos=await canvas.boundingBox(),target={x:Math.round(pos!.width*.4),y:Math.round(pos!.height*.4)}
 await canvas.click({button:'right',position:target});await expect(page.getByRole('menu')).toHaveCount(0)
 await modes.getByRole('button',{name:'平移',exact:true}).click();await canvas.click({button:'right',position:target});await expect(page.getByRole('menu')).toHaveCount(0)
 await modes.getByRole('button',{name:'选择',exact:true}).click();await canvas.click({button:'right',position:target});await expect(page.getByRole('menu',{name:'画布编辑菜单'})).toBeVisible();await page.keyboard.press('Escape')
 await page.getByTestId('shelf-sofa-linen').dragTo(canvas,{targetPosition:target})
 const item=page.getByTestId('furniture-placement');await expect(item).toHaveCount(1)
 await page.keyboard.press('r');await expect(item).toHaveAttribute('transform',/rotate\(1\)/)
 await page.keyboard.down('r');await page.keyboard.down('r');await page.keyboard.down('r');await page.keyboard.up('r')
 await expect(item).toHaveAttribute('transform',/rotate\(4\)/)
 await page.reload();await expect(item).toHaveAttribute('transform',/rotate\(4\)/)
})
test('三处搜索框统一胶囊聚焦反馈',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/library')
 async function verify(label:string){const input=page.getByLabel(label,{exact:true});await input.click();expect(await input.evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('none');expect(await input.evaluate(el=>getComputedStyle(el.parentElement!).borderRadius)).toBe('999px');await expect.poll(()=>input.evaluate(el=>getComputedStyle(el.parentElement!).boxShadow)).not.toBe('none');expect(await input.evaluate(el=>getComputedStyle(el.parentElement!).borderColor)).toBe('rgb(228, 228, 233)')}
 await verify('搜索家具')
 await page.goto('/#/projects');await verify('查找方案')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('搜索验证');await page.getByRole('button',{name:'创建方案',exact:true}).click();await verify('筛选工作台家具')
})
