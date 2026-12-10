import {test,expect} from '@playwright/test'
import {buildModel} from '../../src/render3d/scene'
import * as T from 'three'
import {newPlacement} from '../../src/editor/furniture'
import {detectRooms} from '../../src/editor/geometry'
import type {Wall,Opening} from '../../src/models/project'
const p=[{x:0,y:0},{x:400,y:0},{x:400,y:300},{x:0,y:300}]
const walls:Wall[]=p.map((start,i)=>({id:'w'+i,start,end:p[(i+1)%4],thickness:12}))
const openings:Opening[]=[{id:'window',wallId:'w0',kind:'window',offset:200,width:100,open:0,side:1},{id:'door',wallId:'w2',kind:'swing',offset:200,width:90,open:1,side:1}]
const furniture=[{...newPlacement({id:'sofa-linen',name:'亚麻三人沙发',category:'客厅',width:220,depth:88,color:'#a5b59c',shape:'sofa'},{x:200,y:130}),id:'sofa'}]
const plan={walls,openings,furniture,roomNames:{[detectRooms(walls)[0].id]:'客厅'}}
test('三维网格真实保留墙体、门洞、窗框与家具旋转',()=>{
 const a=buildModel(plan,'high',false);const meshes:T.Mesh[]=[]
 a.model.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)})
 expect(a.roomLabels).toHaveLength(1)
 expect(meshes.filter(m=>m.userData.kind==='floor')).toHaveLength(1)
 expect(meshes.some(m=>m.userData.kind==='glass')).toBeTruthy()
 expect(meshes.filter(m=>m.userData.kind==='frame').length).toBeGreaterThan(5)
 expect(meshes.some(m=>m.userData.kind==='door')).toBeTruthy()
 const sofa=a.model.getObjectByName('furniture:sofa')!
 expect(sofa.children.length).toBeGreaterThan(8)
 expect(sofa.position.x).toBeCloseTo(2)
 const b=buildModel({...plan,furniture:[{...furniture[0],rotation:90,position:{x:220,y:150}}]},'preview',false)
 expect(b.model.getObjectByName('furniture:sofa')!.rotation.y).toBeCloseTo(-Math.PI/2)
 expect(b.model.getObjectByName('furniture:sofa')!.position.x).toBeCloseTo(2.2)
 a.dispose();b.dispose()
})
test('房间悬停高亮、真实渲染与方案卡片独立切换',async({page},testInfo)=>{
 test.setTimeout(150000)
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
 await expect(dialog.getByTestId('rendered-plan').or(dialog.getByTestId('render-error-detail'))).toBeVisible({timeout:60000})
 expect(await dialog.getByTestId('render-error-detail').allTextContents(),'真实渲染初始化异常').toEqual([])
 await expect(dialog.getByTestId('rendered-plan')).toBeVisible()
 const rendered=dialog.getByTestId('rendered-plan');await expect(rendered).toHaveJSProperty('tagName','CANVAS')
 const pixels=await rendered.evaluate(el=>{const c=el as HTMLCanvasElement,gl=c.getContext('webgl2')!;const data=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,data);const colors=new Set<string>();for(let i=0;i<data.length;i+=128)colors.add(data.slice(i,i+3).join(','));return colors.size})
 expect(pixels).toBeGreaterThan(10)
 const bounds=await rendered.boundingBox();await page.mouse.move(bounds!.x+bounds!.width*.48,bounds!.y+bounds!.height*.5);await page.mouse.down();await page.mouse.move(bounds!.x+bounds!.width*.65,bounds!.y+bounds!.height*.46,{steps:6});await page.mouse.up();await expect(rendered).toBeVisible();await page.screenshot({path:testInfo.outputPath('rc18-orbit.png'),animations:'disabled'})
 await dialog.getByRole('button',{name:'流畅',exact:true}).click()
 await expect(dialog.getByTestId('rendered-plan')).toBeVisible({timeout:30000})
 await dialog.getByRole('button',{name:'正俯视',exact:true}).click()
 const download=page.waitForEvent('download');await dialog.getByRole('button',{name:'导出 PNG',exact:true}).click();expect((await download).suggestedFilename()).toMatch(/\.png$/)
 await page.screenshot({path:testInfo.outputPath('rc15-render.png'),animations:'disabled'})
 await dialog.getByRole('button',{name:'关闭渲染'}).click()
 await page.goto('/#/projects')
 const group=page.getByRole('group',{name:'预览样式 渲染验证'})
 await group.getByRole('button',{name:'渲染',exact:true}).click()
 await expect(page.getByTestId('rendered-plan')).toBeVisible({timeout:30000})
 await expect(page.getByTestId('rendered-plan')).toHaveJSProperty('tagName','IMG')
 await group.getByRole('button',{name:'2D',exact:true}).click()
 await expect(page.getByTestId('plan-preview')).toBeVisible()
})
test('家具首屏只挂载可视区图形',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/library')
 await expect(page.locator('.resource-card')).toHaveCount(126)
 await expect(page.locator('.resource-card svg.furniture-art').first()).toBeVisible()
 expect(await page.locator('.resource-card svg.furniture-art').count()).toBeLessThan(40)
 await page.locator('.resource-card').last().scrollIntoViewIfNeeded()
 await expect(page.locator('.resource-card').last().locator('svg.furniture-art')).toBeVisible()
})

test('家具库往返保留目录 DOM 与成功资源缓存',async({page})=>{
 await page.setViewportSize({width:1440,height:900});let requests=0
 await page.route('**/data/furniture.json',route=>{requests++;return route.continue()})
 await page.goto('/#/library');const cards=page.locator('.resource-card')
 await expect(cards).toHaveCount(126)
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
