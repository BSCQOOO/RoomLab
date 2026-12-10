import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {generateWholeHome,homeArea,homeTemplates} from '../../src/editor/wholeHome'
import {makeRoomAccess,type RoomSide,type RoomPort} from '../../src/editor/wholeHomeAccess'
import {detectRooms,distance,pointInRoom} from '../../src/editor/geometry'
import {openingCenter} from '../../src/editor/openings'
import {findCollisions} from '../../src/editor/spatialAnalysis'
import {validatePlan} from '../../src/services/projectValidation'
import type {Furniture,Opening,Point,Wall} from '../../src/models/project'
const catalogue: Furniture[]=JSON.parse(readFileSync('public/data/furniture.json','utf8'))
const passage=(o:Opening)=>['swing','sliding','opening','double'].includes(o.kind)
const probe=(w:Wall,p:Point,side:number)=>{
 const length=distance(w.start,w.end)
 return {x:p.x+(w.start.y-w.end.y)/length*side,y:p.y+(w.end.x-w.start.x)/length*side}
}

for(const template of homeTemplates)test(template.name+'：墙侧、真实尺寸、家具使用面、入口通达性',()=>{
 const base=homeArea(template)
 for(const ratio of [.9,1,1.143,1.5]){
  const plan=generateWholeHome(template.id,base*ratio,catalogue),rooms=detectRooms(plan.walls)
  const roomAt=(p:Point)=>{const r=rooms.find(r=>pointInRoom(p,r));return r&&plan.roomNames[r.id]}
  const entryRooms:string[]=[],adj=new Map<string,string[]>(),daylight=new Set<string>()
  const sides=new Map<string,RoomSide[]>(),ports=new Map<string,RoomPort[]>()
  for(const r of template.rooms){sides.set(r.name,[]);ports.set(r.name,[])}
  for(const w of plan.walls){
   const mid={x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2},a=roomAt(probe(w,mid,2)),b=roomAt(probe(w,mid,-2))
   expect(a).not.toBe(b);expect(w.thickness).toBe(a&&b?12:22)
   if(a)sides.get(a)!.push({wall:w,side:1})
   if(b)sides.get(b)!.push({wall:w,side:-1})
  }
  for(const o of plan.openings){
   const w=plan.walls.find(w=>w.id===o.wallId)!,p=openingCenter(w,o)
   const a=roomAt(probe(w,p,o.side*14)),b=roomAt(probe(w,p,-o.side*14))
   expect(Math.min(o.offset,distance(w.start,w.end)-o.offset)-o.width/2).toBeGreaterThanOrEqual(7.99)
   if(!passage(o)){expect(a).toBeTruthy();expect(b).toBeUndefined();daylight.add(a!);continue}
   expect(a).toBeTruthy()
   ports.get(a!)!.push({opening:o,wall:w,side:o.side})
   if(!b){expect(o.width).toBe(96);entryRooms.push(a!);continue}
   ports.get(b)!.push({opening:o,wall:w,side:o.side===1?-1:1})
   expect(a).not.toBe(b);for(const [u,v] of [[a!,b],[b,a!]])adj.set(u,[...adj.get(u)??[],v])
   if(o.kind==='swing')expect(a).not.toBe('玄关')
  }
  expect(entryRooms).toEqual(['玄关'])
  const seen=new Set(entryRooms),q=[...entryRooms]
  for(let i=0;i<q.length;i++)for(const n of adj.get(q[i])??[]){if(!seen.has(n)){seen.add(n);if(n==='客餐厅'||n==='玄关')q.push(n)}}
  expect(seen.size).toBe(rooms.length)
  for(const r of rooms){
   const name=plan.roomNames[r.id],use=template.rooms.find(s=>s.name===name)!.use
   if(['bedroom','living','kitchen','bathroom'].includes(use))expect(daylight.has(name)).toBe(true)
   const furniture=plan.furniture.filter(f=>pointInRoom(f.position,r))
   const access=makeRoomAccess(r,sides.get(name)!,ports.get(name)!)
   expect(access.accessible(furniture),name+' 的门及家具应能步行抵达').toBe(true)
   const shapes=furniture.map(f=>f.resource!.shape)
   if(use==='bedroom')expect(shapes.some(s=>s==='bed'||s==='singlebed')).toBe(true)
   if(use==='kitchen')expect(shapes).toEqual(expect.arrayContaining(['counter','fridge','stove']))
   if(use==='bathroom')expect(shapes).toEqual(expect.arrayContaining(['toilet','sink','shower']))
   if(use==='living')expect(shapes.filter(s=>s==='chair')).toHaveLength(2)
  }
  expect(plan.skipped).toEqual([])
  expect(findCollisions(plan.walls,plan.openings,plan.furniture)).toEqual([])
  for(const f of plan.furniture){const asset=catalogue.find(a=>a.id===f.resourceId)!;expect([f.width,f.depth]).toEqual([asset.width,asset.depth])}
  expect(()=>validatePlan(plan)).not.toThrow()
 }
})

test('无碰撞不等于可通行：阻断两门之间 60 cm 通路的柜体被拒绝',()=>{
 const p=[{x:0,y:0},{x:400,y:0},{x:400,y:180},{x:0,y:180}],walls=p.map((start,i)=>({id:'w'+i,start,end:p[(i+1)%4],thickness:12}))
 const room=detectRooms(walls)[0],ports=[1,3].map((i):RoomPort=>({wall:walls[i],side:1,opening:{id:'o'+i,wallId:walls[i].id,kind:'opening',offset:90,width:100,side:1,open:0}}))
 const access=makeRoomAccess(room,walls.map(wall=>({wall,side:1})),ports)
 const cabinet={id:'cab',resourceId:'cab',position:{x:200,y:90},width:40,depth:100,rotation:0}
 expect(access.accessible([])).toBe(true)
 expect(access.fits(cabinet,[])).toBe(true)
 expect(access.accessible([cabinet])).toBe(false)
})
test('整屋对话框按填写面积更新空间表，无家具方案仍能进入工作台',async({page})=>{
 await page.goto('/#/projects');await page.getByRole('button',{name:'新增方案',exact:true}).click()
 await page.getByRole('button',{name:'整屋快速生成',exact:true}).click()
 await page.getByLabel('最大面积',{exact:true}).fill('100')
 await page.getByLabel('最小面积',{exact:true}).fill('100')
 await page.getByLabel('自动布置家具').uncheck()
 await expect(page.getByRole('button',{name:/三居 ·/}).first()).toContainText('100.0 m²')
 await page.getByText('查看各空间面积').click()
 await expect(page.locator('.area-schedule dl div').filter({has:page.getByText('主卧',{exact:true})})).toContainText('m²')
 await page.getByLabel('整屋方案名称').fill('三居核对')
 await page.getByRole('button',{name:'生成整屋方案'}).click()
 await expect(page.getByRole('heading',{name:'三居核对'})).toBeVisible()
 await expect(page.getByTestId('room-face').nth(6)).toBeVisible()
 await expect(page.getByTestId('furniture-placement')).toHaveCount(0)
 await page.reload()
 await expect(page.getByTestId('room-name').filter({hasText:'玄关'})).toHaveCount(1)
})

