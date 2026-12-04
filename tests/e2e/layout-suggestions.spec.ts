import {test,expect} from '@playwright/test'
import {quickRoom} from '../../src/editor/layoutSuggestions'
import {findCollisions} from '../../src/editor/spatialAnalysis'
import type {Furniture} from '../../src/models/project'
const resources:Furniture[]=[{id:'bed-oak',name:'床',category:'卧室',width:180,depth:210,color:'#ccbbaa',shape:'bed'},{id:'cabinet-tall',name:'柜',category:'卧室',width:160,depth:60,color:'#ccbbaa',shape:'cabinet'},{id:'table-small',name:'桌',category:'客厅',width:50,depth:50,color:'#ccbbaa',shape:'table'}]
test('快速布局不产生家具实体碰撞',()=>{
 const plan=quickRoom(500,450,resources,'bedroom')
 expect(plan.walls).toHaveLength(4);expect(plan.openings).toHaveLength(1);expect(plan.furniture.length).toBeGreaterThan(0)
 expect(findCollisions(plan.walls,plan.openings,plan.furniture)).toHaveLength(0)
})
test('快速设计生成真实可编辑方案',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByRole('button',{name:'单间快速设计',exact:true}).click();await page.getByLabel('快速方案名称').fill('快速卧室');await page.getByRole('button',{name:'生成快速方案'}).click()
 await expect(page.getByRole('heading',{name:'快速卧室'})).toBeVisible()
 await expect(page.getByTestId('wall-segment')).toHaveCount(4)
 await expect(page.getByTestId('opening-symbol')).toHaveCount(1)
 await expect(page.getByTestId('furniture-placement').first()).toBeVisible()
 await page.reload();await expect(page.getByTestId('wall-segment')).toHaveCount(4)
})
