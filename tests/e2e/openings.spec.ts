import {test,expect} from '@playwright/test'
import {openingAt,validOpening,remapOpenings} from '../../src/editor/openings'
import {normalizeWalls} from '../../src/editor/geometry'
import type {Wall} from '../../src/models/project'
test('斜墙门窗边界、重叠及分割迁移',()=>{
 const w:Wall={id:'w',start:{x:0,y:0},end:{x:400,y:400},thickness:12}
 const o=openingAt({x:300,y:300},w,'swing',90)
 expect(()=>validOpening(o,[w],[])).not.toThrow()
 expect(()=>validOpening({...o,id:'other'},[w],[o])).toThrow()
 const next=normalizeWalls([w,{id:'t',start:{x:100,y:100},end:{x:100,y:0},thickness:12}])
 const migrated=remapOpenings([w],next,[o])
 expect(migrated[0].wallId).not.toBe('w')
 expect(()=>validOpening(migrated[0],next,[])).not.toThrow()
 expect(()=>remapOpenings([w],[],[o])).toThrow()
})
test('门窗放置、开合、撤销与重开',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('门窗验证');await page.getByRole('button',{name:'创建方案'}).click()
 const canvas=page.getByTestId('plan-canvas')
 async function click(x:number,y:number){const p=await canvas.evaluate((el,xy)=>{const p=new DOMPoint(xy[0],xy[1]).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}},[x,y]);await page.mouse.click(p.x,p.y)}
 await click(0,0);await click(400,0)
 await page.getByRole('button',{name:'结束绘制'}).click()
 await page.getByRole('button',{name:'户型与门窗',exact:true}).click();await page.getByLabel('门窗类型').selectOption('swing');await page.getByRole('button',{name:'放置门窗'}).click()
 await click(200,0);await expect(page.getByTestId('opening-symbol')).toHaveCount(1)
 await page.getByRole('button',{name:'切换开合'}).click();await expect(page.getByLabel('开合比例')).toHaveValue('0')
 await page.getByRole('button',{name:'撤销',exact:true}).click();await expect(page.getByTestId('opening-symbol')).toHaveCount(1)
 await page.reload();await expect(page.getByTestId('opening-symbol')).toHaveCount(1)
})
