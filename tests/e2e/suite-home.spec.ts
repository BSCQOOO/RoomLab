import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import type {Furniture,Point,Wall} from '../../src/models/project'
import {generateAreaOptions,validHomeRange,type GeneratedHome} from '../../src/editor/parametricHome'
import {detectRooms,distance,pointInRoom} from '../../src/editor/geometry'
import {openingCenter} from '../../src/editor/openings'
import {makeRoomAccess,type RoomPort,type RoomSide} from '../../src/editor/wholeHomeAccess'
import {findCollisions,prepareCollisionCheck} from '../../src/editor/spatialAnalysis'
import {layoutRoomLabels} from '../../src/editor/roomNames'
import {dimensionChains} from '../../src/editor/dimensions'
import {validatePlan} from '../../src/services/projectValidation'

const catalogue=JSON.parse(readFileSync('public/data/furniture.json','utf8')) as Furniture[]

// Reconstruct adjacency from the normalized, saved walls and actual openings,
// independently of the generator's requested neighbours and privateTo metadata.
function inspect(plan:GeneratedHome){
 const rooms=detectRooms(plan.walls)
 const sides=new Map<string,RoomSide[]>(),ports=new Map<string,RoomPort[]>(),windows=new Map<string,RoomPort[]>()
 const graph=new Map<string,string[]>(),entries:string[]=[]
 for(const r of rooms){
  const name=plan.roomNames[r.id]
  sides.set(name,[]);ports.set(name,[]);windows.set(name,[]);graph.set(name,[])
 }
 function adjacent(w:Wall,p:Point,side:number){
  const t=side*2/distance(w.start,w.end)
  const q={x:p.x-(w.end.y-w.start.y)*t,y:p.y+(w.end.x-w.start.x)*t}
  const r=rooms.find(room=>pointInRoom(q,room))
  return r&&plan.roomNames[r.id]
 }
 for(const w of plan.walls){
  const mid={x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2}
  for(const side of [1,-1] as const){
   const room=adjacent(w,mid,side)
   if(room)sides.get(room)!.push({wall:w,side})
  }
 }
 for(const o of plan.openings){
  const w=plan.walls.find(w=>w.id===o.wallId)!,p=openingCenter(w,o)
  const to=adjacent(w,p,o.side)!,from=adjacent(w,p,-o.side)
  const port={wall:w,opening:o,side:o.side}
  if(o.kind==='window'||o.kind==='floorWindow'){
   if(from)throw Error('内墙外窗：'+to)
   windows.get(to)!.push(port);continue
  }
  ports.get(to)!.push(port)
  if(!from){entries.push(to);continue}
  ports.get(from)!.push({...port,side:o.side===1?-1:1})
  graph.get(to)!.push(from);graph.get(from)!.push(to)
 }
 expect(entries).toEqual(['玄关'])
 expect(graph.get('主卫')).toEqual(['主卧'])
 expect(graph.get('衣帽间')).toEqual(['主卧'])
 const seen=new Set(entries),queue=entries.slice()
 for(let i=0;i<queue.length;i++)for(const name of graph.get(queue[i])!){
  if(seen.has(name))continue
  seen.add(name)
  if(['玄关','客餐厅','卧室过厅','客房过厅'].includes(name))queue.push(name)
 }
 expect([...seen]).toEqual(expect.arrayContaining(['公卫','主卧','厨房','洗衣房','阳台']))
 expect([...graph.keys()].filter(n=>!seen.has(n)).sort()).toEqual(['主卫','衣帽间'].sort())
 const blocked:string[]=[],missingWindows:string[]=[],missingFurniture:string[]=[]
 for(const r of rooms){
  const name=plan.roomNames[r.id],items=plan.furniture.filter(f=>pointInRoom(f.position,r))
  if(!/玄关|过厅|客餐厅|衣帽间/.test(name)&&!windows.get(name)!.length)missingWindows.push(name)
  const access=makeRoomAccess(r,sides.get(name)!,ports.get(name)!,windows.get(name)!)
  if(!access.accessible(items)||items.some((f,i)=>!access.fits(f,items.slice(0,i))))blocked.push(name)
  const shapes=items.map(f=>f.resource!.shape)
  if(name==='主卧'&&(!shapes.includes('bed')||shapes.filter(x=>x==='nightstand').length!==2))missingFurniture.push(name)
  if(name==='次卧'&&!shapes.includes('bed'))missingFurniture.push(name)
  if(/卫$/.test(name)&&!['shower','sink','toilet'].every(x=>shapes.some(s=>s===x)))missingFurniture.push(name)
  if(name==='洗衣房'&&!shapes.includes('washer'))missingFurniture.push(name)
  if(name==='衣帽间'&&!shapes.includes('wardrobe'))missingFurniture.push(name)
  if(name==='书房'&&(!shapes.includes('desk')||!shapes.some(x=>x==='chair'||x==='deskchair')))missingFurniture.push(name)
  if(name==='客餐厅'){
   const sofa=items.find(x=>x.resource?.shape==='sofa')!,tv=items.find(x=>x.resource?.shape==='tv')!
   expect(tv.rotation).toBe((sofa.rotation+180)%360)
   expect(tv.position.y).toBeCloseTo(sofa.position.y)
   expect(shapes.filter(s=>s==='chair')).toHaveLength(items.some(f=>f.resourceId==='dining-rect')?6:4)
   expect(shapes).toEqual(expect.arrayContaining(['dining','coffee']))
  }
 }
 expect({blocked,missingWindows,missingFurniture}).toEqual({blocked:[],missingWindows:[],missingFurniture:[]})
 return [...graph.entries()].map(([n,peers])=>n+':'+peers.sort().join('/')).sort().join(';')
}

test('128–220 m² 不同户型：独立主套、公共动线、自然采光、成组家具与通道',()=>{
 for(const area of [128,145.5,160,167.9,168,180,200,220]){
  const options=generateAreaOptions({min:area,max:area},catalogue,true,Math.round(100*area))
  const signatures=new Set<string>()
  for(const p of options){
   expect(()=>validatePlan(p)).not.toThrow()
   expect(detectRooms(p.walls).reduce((n,r)=>n+r.area,0)).toBeCloseTo(area,3)
   expect(p.skipped).toEqual([])
   expect(findCollisions(p.walls,p.openings,p.furniture)).toEqual([])
   signatures.add(inspect(p))
  }
  expect(signatures.size).toBe(3)
 }
 expect(()=>validHomeRange({min:219,max:220.1})).toThrow(/220/)
})

for(const mobile of [false,true])test((mobile?'手机 220':'桌面 180')+' m²：创建、自动布置、保存和重新打开大户型',async({page},testInfo)=>{
 const area=mobile?'220':'180'
 await page.setViewportSize(mobile?{width:390,height:844}:{width:1440,height:1000})
 await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click()
 await page.getByRole('button',{name:'整屋快速生成',exact:true}).click()
 await page.getByLabel('最大面积',{exact:true}).fill(area)
 await page.getByLabel('最小面积',{exact:true}).fill(area)
 const chosen=page.getByRole('button',{name:/四居 · 独立书房/})
 await expect(chosen).toContainText(area+'.0 m²')
 await chosen.click()
 await page.getByText('查看各空间面积').click()
 await expect(page.locator('.area-schedule')).toContainText('主卫')
 const name=area+' 平方米家庭套房'
 await page.getByLabel('整屋方案名称').fill(name)
 await page.getByRole('button',{name:'生成整屋方案'}).click()
 await expect(page.getByRole('heading',{name})).toBeVisible()
 const count=await page.getByTestId('furniture-placement').count()
 expect(count).toBeGreaterThan(30)
 await page.reload()
 await expect(page.getByTestId('furniture-placement')).toHaveCount(count)
 const labels=await page.getByTestId('room-name').allTextContents()
 expect(labels).toEqual(expect.arrayContaining(['公卫','主卫','主卧','衣帽间','洗衣房','书房','第四卧室']))
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 if(mobile)return
 const download=page.waitForEvent('download')
 await page.getByRole('button',{name:'导出户型图（SVG）'}).click()
 const file=testInfo.outputPath('suite-plan.svg')
 await (await download).saveAs(file)
 const xml=readFileSync(file,'utf8')
 expect(xml).toContain('420mm')
 expect(xml).toContain('180.0 m²')
 expect(xml).toContain('空间明细')
 expect(xml).toContain('家具 (件)')
 for(const label of labels)expect(xml).toContain(label)
})


test('大户型的标注留在本房间，紧邻短尺寸排开后仍与总尺寸闭合',()=>{
 for(const plan of generateAreaOptions({min:180,max:180},catalogue,true,98)){
  const rooms=detectRooms(plan.walls)
  const labels=layoutRoomLabels(rooms,plan.walls,plan.openings,plan.furniture)
  expect(labels.every(r=>pointInRoom(r.label,r)&&r.clearWidth>0)).toBe(true)
  const chains=dimensionChains(plan.walls,98,rooms,30)
  for(const chain of chains){
   const parts=chain.segments.filter(s=>!s.total),axis=parts[0].angle===0?'x':'y'
   const total=chain.segments.find(s=>s.total)!
   expect(parts.reduce((sum,s)=>sum+s.length,0)).toBeCloseTo(total.length,5)
   const half=(length:number)=>String(Math.round(length*10)).length*30*.305
   expect(parts.every((part,i)=>!i||part.text[axis]-parts[i-1].text[axis]>half(part.length)+half(parts[i-1].length))).toBe(true)
  }
 }
})

test('拖动只复用不变的墙索引，重新开门后按新洞口计算',()=>{
 const wall:Wall={id:'w',start:{x:0,y:0},end:{x:400,y:0},thickness:12}
 const solid=prepareCollisionCheck([wall],[])
 const open=prepareCollisionCheck([wall],[{id:'d',wallId:'w',offset:200,width:96,kind:'opening',open:1,side:1}])
 const item={id:'a',resourceId:'chair-oak',position:{x:200,y:0},rotation:0,width:48,depth:52}
 expect(solid([item])).toEqual([{id:'a',kind:'wall'}])
 expect(open([item])).toEqual([])
 expect(open([{...item,position:{x:310,y:0}}])).toEqual([{id:'a',kind:'wall'}])
})
