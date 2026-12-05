import {test,expect} from '@playwright/test'
import {buildRenderScene,projectPoint3} from '../../src/editor/renderScene'
import {newPlacement} from '../../src/editor/furniture'
import {detectRooms} from '../../src/editor/geometry'
import type {Wall,Opening} from '../../src/models/project'
const p=[{x:0,y:0},{x:400,y:0},{x:400,y:300},{x:0,y:300}]
const walls:Wall[]=p.map((start,i)=>({id:'w'+i,start,end:p[(i+1)%4],thickness:12}))
const openings:Opening[]=[{id:'window',wallId:'w0',kind:'window',offset:200,width:100,open:0,side:1},{id:'door',wallId:'w2',kind:'swing',offset:200,width:90,open:1,side:1}]
const furniture=[{...newPlacement({id:'sofa-linen',name:'亚麻三人沙发',category:'客厅',width:220,depth:88,color:'#a5b59c',shape:'sofa'},{x:200,y:130}),id:'sofa'}]
const plan={walls,openings,furniture,roomNames:{[detectRooms(walls)[0].id]:'客厅'}}
test('渲染由实际几何驱动，保留门窗、旋转、地面和窗光',()=>{
 const a=buildRenderScene(plan)
 expect(a.floors).toHaveLength(1);expect(a.floors[0].name).toBe('客厅')
 expect(a.floors[0].light).toHaveLength(1)
 expect(a.solids.some(s=>s.kind==='glass')).toBeTruthy()
 expect(a.solids.filter(s=>s.kind==='frame').length).toBeGreaterThanOrEqual(5)
 expect(a.solids.some(s=>s.kind==='door'&&s.id.includes('leaf-door'))).toBeTruthy()
 expect(a.solids.some(s=>s.id==='sofa-back'&&s.kind==='detail')).toBeTruthy()
 expect(a.solids.filter(s=>s.id.startsWith('w2-')&&s.kind==='wall')).toHaveLength(2)
 expect(a.solids.find(s=>s.id==='sofa')!.sides.length).toBeGreaterThan(0)
 const b=buildRenderScene({...plan,furniture:[{...furniture[0],rotation:90,position:{x:220,y:150}}]})
 expect(b.solids.find(s=>s.id==='sofa')!.matrix).not.toBe(a.solids.find(s=>s.id==='sofa')!.matrix)
 expect(projectPoint3({x:0,y:0},100).y).toBe(-49)
})
test('房间悬停高亮、真实渲染与方案卡片独立切换',async({page},testInfo)=>{
 await page.setViewportSize({width:1440,height:900})
 await page.addInitScript(p=>{localStorage.setItem('roomlab.welcome.v1','1');localStorage.setItem('roomlab.projects.v1',JSON.stringify({schemaVersion:1,projects:[{...p,id:'render-a',name:'渲染验证',updatedAt:'2026-12-05T00:00:00Z',snapshots:[]}]}))},plan)
 await page.goto('/#/editor/render-a')
 const canvas=page.getByTestId('plan-canvas')
 await page.getByRole('button',{name:'户型与门窗',exact:true}).click()
 await page.getByRole('button',{name:'在画布选择房间'}).click()
 const q=await canvas.evaluate(el=>{const v=new DOMPoint(100,100).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return {x:v.x,y:v.y}})
 await page.mouse.move(q.x,q.y)
 await expect(canvas.locator('[data-room-hover=true]')).toHaveCount(1)
 await expect(canvas.locator('[data-room-hover=true]')).toHaveAttribute('fill','#cfe9d3')
 await page.getByRole('button',{name:'3D渲染',exact:true}).click()
 const dialog=page.getByRole('dialog',{name:'3D渲染预览'})
 await expect(dialog.getByTestId('rendered-plan')).toBeVisible()
 await expect(dialog.getByTestId('render-floor')).toHaveCount(1)
 await expect(dialog.locator('[data-object-id=sofa]')).toHaveCount(1)
 await page.screenshot({path:testInfo.outputPath('rc15-render.png'),animations:'disabled'})
 await dialog.getByRole('button',{name:'关闭渲染'}).click()
 await page.goto('/#/projects')
 const group=page.getByRole('group',{name:'预览样式 渲染验证'})
 await group.getByRole('button',{name:'渲染',exact:true}).click()
 await expect(page.getByTestId('rendered-plan')).toBeVisible()
 await group.getByRole('button',{name:'2D',exact:true}).click()
 await expect(page.getByTestId('plan-preview')).toBeVisible()
})
test('家具首屏只挂载可视区图形',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/library')
 await expect(page.locator('.resource-card')).toHaveCount(110)
 await expect(page.locator('.resource-card svg.furniture-art').first()).toBeVisible()
 expect(await page.locator('.resource-card svg.furniture-art').count()).toBeLessThan(40)
 await page.locator('.resource-card').last().scrollIntoViewIfNeeded()
 await expect(page.locator('.resource-card').last().locator('svg.furniture-art')).toBeVisible()
})

test('家具库往返保留目录 DOM 与成功资源缓存',async({page})=>{
 await page.setViewportSize({width:1440,height:900});let requests=0
 await page.route('**/data/furniture.json',route=>{requests++;return route.continue()})
 await page.goto('/#/library');const cards=page.locator('.resource-card')
 await expect(cards).toHaveCount(110)
 await expect(cards.first().locator('svg.furniture-art')).toBeVisible()
 await cards.first().evaluate(el=>el.setAttribute('data-retained-probe','yes'))
 const nav=page.getByRole('navigation',{name:'主导航'})
 await nav.getByRole('link',{name:'我的方案',exact:true}).click()
 await nav.getByRole('link',{name:'家具库',exact:true}).click()
 await expect(cards.first()).toHaveAttribute('data-retained-probe','yes')
 await expect(cards.first().locator('svg.furniture-art')).toBeVisible()
 await page.getByRole('button',{name:'卧室',exact:true}).click();await expect(cards.first()).toHaveClass(/row-visible/)
 await page.getByRole('button',{name:'全部',exact:true}).click();await expect(cards.first()).toHaveClass(/row-visible/)
 await expect.poll(()=>cards.first().evaluate(el=>getComputedStyle(el).opacity)).toBe('1')
 expect(requests).toBe(1)
})
