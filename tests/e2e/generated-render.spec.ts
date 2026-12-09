import {readFileSync} from 'node:fs'
import {expect,test} from '@playwright/test'
import * as T from 'three'
import type {Furniture} from '../../src/models/project'
import {generateWholeHome,homeArea,homeTemplates} from '../../src/editor/wholeHome'
import {detectRooms} from '../../src/editor/geometry'
import {validatePlan} from '../../src/services/projectValidation'
import {buildModel} from '../../src/render3d/scene'
import {fitPerspective,setFrustum,positionCamera} from '../../src/render3d/camera'

const catalog=JSON.parse(readFileSync('public/data/furniture.json','utf8')) as Furniture[]
const windows=new Set(['window','floorWindow','bay'])

for(const template of homeTemplates){
 test(`整屋生成与三维网格联动 · ${template.name}`,()=>{
  const plan=generateWholeHome(template.id,homeArea(template),catalog)
  expect(()=>validatePlan(plan)).not.toThrow()
  const rooms=detectRooms(plan.walls)
  const {model,bounds,size,roomLabels,dispose}=buildModel(plan,'preview',false)
  try{
   expect(Object.values(plan.roomNames).sort()).toEqual(roomLabels.map(room=>room.name).sort())
   const floors=new Set<string>(),glazing=new Set<string>()
   model.traverse(node=>{
    if(!(node instanceof T.Mesh))return
    if(node.userData.kind==='floor')floors.add(node.userData.id)
    if(node.userData.kind==='glass')glazing.add(node.userData.id)
   })
   expect([...floors].sort()).toEqual(rooms.map(room=>room.id).sort())
   for(const opening of plan.openings.filter(x=>windows.has(x.kind)))expect(glazing.has(opening.id)).toBe(true)
   for(const item of plan.furniture)expect(model.getObjectByName(`furniture:${item.id}`)).toBeDefined()
   expect(bounds.isEmpty()).toBe(false)
   expect(size.x).toBeGreaterThan(3)
   expect(size.z).toBeGreaterThan(3)
   for(const aspect of [1.6,.65]){
    const camera=new T.PerspectiveCamera(),top=new T.OrthographicCamera(-1,1,1,-1,.01,1000)
    const center=bounds.getCenter(new T.Vector3()),span=Math.max(size.x,size.y,size.z)
    fitPerspective(camera,bounds,aspect)
    setFrustum(top,bounds,aspect,'top');positionCamera(top,center,span,'top')
    for(const view of [camera,top])for(const x of [bounds.min.x,bounds.max.x])for(const z of [bounds.min.z,bounds.max.z])for(const y of [bounds.min.y,bounds.max.y]){
     const p=new T.Vector3(x,y,z).project(view)
     expect(Math.abs(p.x)).toBeLessThan(1)
     expect(Math.abs(p.y)).toBeLessThan(1)
    }
   }
  }finally{dispose()}
 })
}

test('生成斜角两居后可从工作台导出带尺寸与比例的 A3 图纸',async({page},testInfo)=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.setViewportSize({width:1440,height:1000})
 await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click()
 await page.getByRole('button',{name:'整屋快速生成',exact:true}).click()
 await page.getByRole('button',{name:/两居 · 斜角户型/}).click()
 await page.getByLabel('整屋方案名称').fill('两居 & 斜角方案')
 await page.getByRole('button',{name:'生成整屋方案'}).click()
 await expect(page.getByRole('heading',{name:'两居 & 斜角方案'})).toBeVisible()
 const pending=page.waitForEvent('download')
 await page.getByRole('button',{name:'导出户型图（SVG）'}).click()
 const result=await pending
 expect(result.suggestedFilename()).toBe('两居 & 斜角方案-户型图.svg')
 const file=testInfo.outputPath('generated-floor-plan.svg')
 await result.saveAs(file)
 const xml=readFileSync(file,'utf8')
 const info=await page.evaluate(svg=>{
  const parsed=new DOMParser().parseFromString(svg,'image/svg+xml')
  const root=parsed.documentElement,plan=root.querySelector('svg')
  return {error:parsed.querySelector('parsererror')?.textContent,width:root.getAttribute('width'),height:root.getAttribute('height'),
   name:root.querySelector('title')?.textContent,notation:root.textContent,viewBox:plan?.getAttribute('viewBox'),
   planWidth:Number(plan?.getAttribute('width')),ruler:Number(root.querySelector('g[transform="translate(15 275)"] rect')?.getAttribute('width'))}
 },xml)
 expect(info.error).toBeUndefined()
 expect(info.width).toBe('420mm')
 expect(info.height).toBe('297mm')
 expect(info.name).toContain('两居 & 斜角方案')
 expect(info.notation).toContain('尺寸单位 mm')
 expect(info.notation).toContain('非现场测绘或施工图')
 const denominator=Number(info.notation?.match(/1:(\d+)（按 A3 原尺寸打印）/)?.[1])
 const viewWidth=Number(info.viewBox?.split(' ')[2])
 expect(info.planWidth).toBeCloseTo(viewWidth*10/denominator,5)
 expect(info.ruler).toBeGreaterThan(10)
 for(const name of ['主卧','次卧','玄关','厨房','卫浴','客餐厅'])expect(info.notation).toContain(name)
})
