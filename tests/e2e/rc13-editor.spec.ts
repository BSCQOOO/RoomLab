import {test,expect} from '@playwright/test'
import {dimensionChains} from '../../src/editor/dimensions'
import {selectRegion,commitRegion,handlePoint,resizeFurniture,rotateFurniture} from '../../src/editor/selection'
import {newPlacement} from '../../src/editor/furniture'
import {detectRooms} from '../../src/editor/geometry'
import type {Wall,Point} from '../../src/models/project'
const pts=[{x:0,y:0},{x:400,y:0},{x:400,y:300},{x:0,y:300}]
const walls:Wall[]=pts.map((start,i)=>({id:'w'+i,start,end:pts[(i+1)%4],thickness:12}))
const item={...newPlacement({id:'old-custom',name:'旧自定义桌',category:'自定义',width:80,depth:60,color:'#ccbbaa',shape:'desk'},{x:200,y:150}),id:'table'}
test('外围尺寸链净尺寸、墙厚与总长严格闭合',()=>{
 const chains=dimensionChains(walls)
 expect(chains).toHaveLength(4)
 for(const chain of chains){const total=chain.segments.find(s=>s.total)!,segments=chain.segments.filter(s=>!s.total)
  expect(segments.reduce((sum,s)=>sum+s.length,0)).toBeCloseTo(total.length)
  expect(segments.filter(s=>s.thickness).map(s=>s.length)).toEqual([12,12])
  expect(total.length).toBe(chain.id==='top'||chain.id==='bottom'?412:312)
 }
})
test('框选移动保持闭合房间、门窗与家具相对位置',()=>{
 const s=selectRegion(walls,[item],{x:-10,y:-10},{x:410,y:310}),room=detectRooms(walls)[0]
 const next=commitRegion({walls,openings:[{id:'door',wallId:'w0',kind:'swing',width:80,offset:200,open:1,side:1}],furniture:[item],roomNames:{[room.id]:'卧室'}},s,{x:500,y:100})
 expect(s.walls).toHaveLength(4);expect(s.furniture).toEqual(['table'])
 expect(next.furniture[0].position).toEqual({x:700,y:250});expect(next.openings[0].offset).toBeCloseTo(200)
 expect(detectRooms(next.walls)[0].area).toBeCloseTo(12);expect(Object.values(next.roomNames!)).toContain('卧室')
})
test('家具边缘缩放固定对边、旋转自动吸附直角',()=>{
 const f=resizeFurniture(item,{x:1,y:0},{x:260,y:150})
 expect(f.width).toBe(100);expect(f.depth).toBe(60);expect(f.position.x).toBe(210)
 expect(handlePoint(f,{x:-1,y:0})).toEqual(handlePoint(item,{x:-1,y:0}))
 const q=rotateFurniture(item,{x:200,y:100},{x:250,y:147})
 expect(q.rotation).toBe(90)
})
test('画布命名、框选平移、撤销、家具手柄与资源栏收起',async({page},testInfo)=>{
 await page.setViewportSize({width:1440,height:900})
 await page.addInitScript(data=>{localStorage.setItem('roomlab.welcome.v1','1');if(!localStorage.getItem('roomlab.projects.v1'))localStorage.setItem('roomlab.projects.v1',JSON.stringify({schemaVersion:1,projects:[data]}))},{id:'rc13',name:'编辑验证',updatedAt:'2026-12-05T00:00:00Z',walls,openings:[],furniture:[item],snapshots:[]})
 await page.goto('/#/editor/rc13');const canvas=page.getByTestId('plan-canvas')
 const coord=async(p:Point)=>canvas.evaluate((el,p)=>{const q=new DOMPoint(p.x,p.y).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:q.x,y:q.y}},p)
 const click=async(p:Point)=>{const q=await coord(p);await page.mouse.click(q.x,q.y)}
 const drag=async(a:Point,b:Point)=>{const p=await coord(a),q=await coord(b);await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(q.x,q.y,{steps:6});await page.mouse.up()}
 await page.getByRole('button',{name:'户型与门窗',exact:true}).click();await page.getByRole('button',{name:'在画布选择房间'}).click();await click({x:100,y:100})
 await page.getByLabel('房间名称',{exact:true}).fill('客厅');await page.getByRole('button',{name:'保存房间名称'}).click();await expect(page.getByTestId('room-name')).toHaveText('客厅')
 await page.getByRole('button',{name:'选择',exact:true}).click()
 await drag({x:-30,y:-30},{x:430,y:330});await expect(page.getByTestId('region-inspector')).toContainText('4 墙段 · 1 家具')
 await drag({x:100,y:100},{x:150,y:150});await expect(page.getByTestId('furniture-placement')).toHaveAttribute('transform',/translate\(250 200\)/)
 await page.getByRole('button',{name:'撤销',exact:true}).click();await expect(page.getByTestId('furniture-placement')).toHaveAttribute('transform',/translate\(200 150\)/)
 await page.getByRole('button',{name:'选择',exact:true}).click();await click({x:200,y:150})
 const handle=page.getByTestId('resize-1-0');await expect(handle).toBeVisible();await drag({x:240,y:150},{x:260,y:150})
 await expect(page.getByLabel('家具宽度')).toHaveValue('100')
 await expect(page.getByTestId('rotate-handle')).toBeVisible()
 const before=await canvas.boundingBox();await page.getByRole('button',{name:'收起资源栏'}).click();await expect(page.getByRole('button',{name:'展开资源栏'})).toBeVisible();await expect.poll(async()=>(await canvas.boundingBox())!.height).toBeGreaterThan(before!.height)
 await page.reload();await expect(page.getByTestId('furniture-placement')).toHaveCount(1);await expect(page.getByTestId('room-name')).toHaveText('客厅')
 await page.screenshot({path:testInfo.outputPath('rc13-dimension-chains.png'),animations:'disabled'})
})
test('三处搜索框内层无边框及阴影，帮助包含完整指南',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 const check=async(label:string)=>{const input=page.getByLabel(label,{exact:true});await input.click();expect(await input.evaluate(el=>{const s=getComputedStyle(el);return [s.borderTopWidth,s.boxShadow,s.outlineStyle]})).toEqual(['0px','none','none']);expect(await input.evaluate(el=>getComputedStyle(el.parentElement!).boxShadow)).not.toBe('none')}
 await check('查找方案');await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('搜索验收');await page.getByRole('button',{name:'创建方案',exact:true}).click();await check('筛选工作台家具')
 await page.goto('/#/library');await check('搜索家具');await expect(page.getByRole('link',{name:'设计指南',exact:true})).toHaveCount(0);await page.getByRole('button',{name:'使用帮助'}).click();await expect(page.getByRole('link',{name:'完整设计指南'})).toBeVisible()
})
