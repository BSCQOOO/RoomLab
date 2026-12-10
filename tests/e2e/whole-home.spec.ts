import {test,expect} from '@playwright/test'
import {homeTemplates,homeArea,generateWholeHome} from '../../src/editor/wholeHome'
import {detectRooms} from '../../src/editor/geometry'
import {validOpening} from '../../src/editor/openings'
import {validatePlan} from '../../src/services/projectValidation'
import {findCollisions} from '../../src/editor/spatialAnalysis'
import {readFileSync} from 'node:fs'
import type {Furniture} from '../../src/models/project'
const resources=JSON.parse(readFileSync('public/data/furniture.json','utf8')) as Furniture[]
test('三类不规则整屋模板真实拓扑、面积、门窗及家具',()=>{
 for(const t of homeTemplates){
  const area=homeArea(t),plan=generateWholeHome(t.id,area,resources)
  const rooms=detectRooms(plan.walls)
  expect(rooms.length).toBe(t.rooms.length)
  expect(rooms.reduce((s,r)=>s+r.area,0)).toBeCloseTo(area,2)
  expect(Object.values(plan.roomNames).sort()).toEqual(t.rooms.map(r=>r.name).sort())
  expect(plan.openings.length).toBe(t.openings.length)
  for(const o of plan.openings)validOpening(o,plan.walls,plan.openings)
  expect(plan.furniture.length).toBeGreaterThan(0)
  expect(findCollisions(plan.walls,plan.openings,plan.furniture)).toHaveLength(0)
  expect(()=>validatePlan(plan)).not.toThrow()
  for(const scale of [.9,1.5]){const empty=generateWholeHome(t.id,area*scale,[],false);expect(detectRooms(empty.walls).reduce((s,r)=>s+r.area,0)).toBeCloseTo(area*scale,1);expect(empty.furniture).toHaveLength(0);expect(()=>validatePlan(empty)).not.toThrow()}
 }
})
test('我的方案紧凑入口、整屋生成、可编辑及刷新保存',async({page},testInfo)=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 await expect(page.getByLabel('方案名称',{exact:true})).toBeHidden()
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await expect(page.getByLabel('方案名称',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'关闭新增弹窗'}).click()
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByRole('button',{name:'整屋快速生成',exact:true}).click()
 await page.getByRole('button',{name:/两居 ·/}).first().click()
 await page.getByLabel('整屋方案名称').fill('斜角整屋')
 await page.getByRole('button',{name:'生成整屋方案'}).click()
 await expect(page.getByRole('heading',{name:'斜角整屋'})).toBeVisible()
 await expect(page.getByTestId('room-face').nth(5)).toBeVisible()
 await expect(page.getByTestId('room-name').filter({hasText:'主卧'})).toHaveCount(1)
 await expect(page.getByTestId('furniture-placement').first()).toBeVisible()
 const aboveFurniture=await page.getByTestId('room-name').first().evaluate(label=>{
  const lastFurniture=label.ownerDocument.querySelectorAll('[data-testid="furniture-placement"]')
  return Boolean(lastFurniture[lastFurniture.length-1].compareDocumentPosition(label)&Node.DOCUMENT_POSITION_FOLLOWING)
 })
 expect(aboveFurniture).toBe(true)
 await page.screenshot({path:testInfo.outputPath('whole-home-workspace.png')})
 await page.reload();await expect(page.getByTestId('room-face').nth(5)).toBeVisible()
 await page.getByRole('link',{name:'← 我的方案'}).click()
 await expect(page.getByRole('heading',{name:'斜角整屋'})).toBeVisible()
 await page.screenshot({path:testInfo.outputPath('compact-projects.png')})
})
