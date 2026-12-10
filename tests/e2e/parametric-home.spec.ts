import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import type {Furniture} from '../../src/models/project'
import {generateAreaOptions,validHomeRange} from '../../src/editor/parametricHome'
import {detectRooms,pointInRoom,distance} from '../../src/editor/geometry'
import {corners,findCollisions} from '../../src/editor/spatialAnalysis'
import {validOpening,openingCenter} from '../../src/editor/openings'
import {validatePlan} from '../../src/services/projectValidation'
const catalogue=JSON.parse(readFileSync('public/data/furniture.json','utf8')) as Furniture[]

test('面积区间生成不同的真实墙网，门窗与家具约束成立',()=>{
 const seen=new Set<string>()
 for(const [min,max] of [[38,38],[44,57],[57,65],[82,95],[103,125],[131,145],[170,180]]){
  for(const seed of [21,42,101]){
   const plans=generateAreaOptions({min,max},catalogue,true,seed)
   expect(plans).toHaveLength(3)
   for(const p of plans){
    const rooms=detectRooms(p.walls),sum=rooms.reduce((sum,r)=>sum+r.area,0)
    expect(p.area).toBeGreaterThanOrEqual(min);expect(p.area).toBeLessThanOrEqual(max)
    expect(sum).toBeCloseTo(p.area,2)
    expect(rooms.length).toBeGreaterThanOrEqual(p.bedrooms+4)
    expect(p.furniture.length).toBeGreaterThanOrEqual(p.bedrooms*2+8)
    expect(p.skipped.filter(name=>/卧|卫浴|客餐厅/.test(name))).toEqual([])
    expect(findCollisions(p.walls,p.openings,p.furniture)).toEqual([])
    for(const item of p.furniture){
     expect(rooms.some(r=>pointInRoom(item.position,r)&&corners(item).every(c=>pointInRoom(c,r)))).toBe(true)
    }
    const exterior=new Set<string>(),glazed=new Set<string>();let entry=0
    for(const o of p.openings){
     validOpening(o,p.walls,p.openings)
     const w=p.walls.find(w=>w.id===o.wallId)!,m=openingCenter(w,o),n=distance(w.start,w.end)
     const adjacent=[-2,2].map(side=>rooms.find(r=>pointInRoom({x:m.x-(w.end.y-w.start.y)*side/n,y:m.y+(w.end.x-w.start.x)*side/n},r))).filter(r=>!!r)
     if(o.kind==='window'||o.kind==='floorWindow'){expect(adjacent).toHaveLength(1);exterior.add(p.roomNames[adjacent[0].id])}
     else if(adjacent.length===1){expect(p.roomNames[adjacent[0].id]).toBe('玄关');entry++}
     else if(o.kind==='sliding')for(const r of adjacent)if(adjacent.some(a=>p.roomNames[a.id]==='阳台'))glazed.add(p.roomNames[r.id])
    }
    expect(entry).toBe(1)
    for(const name of Object.values(p.roomNames))if(/卧$|卧室|^厨房$|^卫浴$|^阳台$/.test(name)&&name!=='卧室过厅')expect(exterior.has(name),name).toBe(true)
    expect(exterior.has('客餐厅')||glazed.has('客餐厅')).toBe(true)
    for(const r of rooms)if(exterior.has('阳台'))expect(p.roomNames[r.id]!=='阳台'||r.area<9).toBe(true)
    expect(()=>validatePlan(p)).not.toThrow()
    seen.add(p.walls.map(w=>w.start.x+'/'+w.start.y+'/'+w.end.x+'/'+w.end.y).sort().join('|'))
   }
  }
 }
 expect(seen.size).toBeGreaterThan(55)
 expect(()=>validHomeRange({min:75,max:54})).toThrow()
 expect(()=>validHomeRange({min:0,max:500})).toThrow()
})

test('在同一面积下换批、可取消布置并保存所选方案',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click()
 await page.getByRole('button',{name:'整屋快速生成',exact:true}).click()
 const choices=page.getByRole('group',{name:'按面积生成的整屋户型'})
 await page.getByLabel('最小面积',{exact:true}).fill('71')
 await page.getByLabel('最大面积',{exact:true}).fill('71')
 await expect(choices.getByRole('button').first()).toContainText('71.0 m²')
 const signature=()=>choices.getByRole('button').first().locator('svg > line').evaluateAll(lines=>lines.map(line=>line.outerHTML).join(''))
 const before=await signature()
 await page.getByRole('button',{name:'换一批',exact:true}).click()
 await expect(choices.getByRole('button').first()).toContainText('71.0 m²')
 await expect.poll(signature).not.toBe(before)
 await page.getByLabel('自动布置家具').uncheck()
 await choices.getByRole('button').last().click()
 await page.getByLabel('整屋方案名称').fill('等面积复核')
 await page.getByRole('button',{name:'生成整屋方案'}).click()
 await expect(page.getByRole('heading',{name:'等面积复核'})).toBeVisible()
 await expect(page.getByTestId('furniture-placement')).toHaveCount(0)
})

test('同为 89 m² 的方案有不同动线，不是镜像或比例变化',()=>{
 const variants=generateAreaOptions({min:89,max:89},catalogue,false,1243)
 const signatures=variants.map(p=>{
  const rooms=detectRooms(p.walls)
  return p.openings.filter(o=>['swing','sliding','opening'].includes(o.kind)).map(o=>{
   const w=p.walls.find(w=>w.id===o.wallId)!,m=openingCenter(w,o),n=distance(w.start,w.end)
   return [-2,2].map(side=>rooms.find(r=>pointInRoom({x:m.x-(w.end.y-w.start.y)*side/n,y:m.y+(w.end.x-w.start.x)*side/n},r))).map(r=>r?p.roomNames[r.id]:'室外').sort().join('|')
  }).sort().join(';')
 })
 expect(new Set(signatures).size).toBe(3)
 expect(signatures.some(s=>s.includes('厨房|玄关'))).toBe(true)
 expect(signatures.some(s=>s.includes('卫生间|卧室过厅')||s.includes('卧室过厅|卫浴'))).toBe(true)
})
