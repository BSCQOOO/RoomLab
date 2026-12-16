import {test,expect} from '@playwright/test'
import * as T from 'three'
import {setFrustum,positionCamera,topPolar} from '../../src/render3d/camera'
import {buildModel} from '../../src/render3d/scene'
import {sewnCushion,duvetPanel} from '../../src/render3d/upholstery'
import type {Wall,Opening} from '../../src/models/project'

const corners=[{x:-80,y:20},{x:400,y:20},{x:400,y:360},{x:-80,y:360}]
const walls:Wall[]=corners.map((start,i)=>({id:'w'+i,start,end:corners[(i+1)%4],thickness:16}))
const window:Opening={id:'glazing',kind:'floorWindow',wallId:'w0',offset:210,width:180,side:1,open:0}
const plan={walls,openings:[window],furniture:[]}

test('正俯视在宽屏、竖屏和偏移的狭长户型中等比取景',()=>{
 for(const size of [[5,1.8,11],[19,2,2.1],[6,1.3,6]]){
  const min=new T.Vector3(-12,-.12,5),bounds=new T.Box3(min,min.clone().add(new T.Vector3(...size)))
  const center=bounds.getCenter(new T.Vector3()),span=Math.max(...size)
  for(const aspect of [.47,1,1.67,2.4]){
   const camera=new T.OrthographicCamera(-1,1,1,-1,.05,span*20)
   positionCamera(camera,center,span);setFrustum(camera,bounds,aspect)
   expect(new T.Spherical().setFromVector3(camera.position.clone().sub(center)).phi).toBeCloseTo(topPolar,9)
   const ndc=new T.Box3()
   for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])
    ndc.expandByPoint(new T.Vector3(x,y,z).project(camera))
   const extent=ndc.getSize(new T.Vector3())
   expect(Math.max(extent.x,extent.y)/2).toBeCloseTo(1/1.13,6)
   const screenCenter=ndc.getCenter(new T.Vector3())
   expect(screenCenter.x).toBeCloseTo(0,7);expect(screenCenter.y).toBeCloseTo(0,7)
   expect(ndc.min.z).toBeGreaterThan(-1);expect(ndc.max.z).toBeLessThan(1)
   expect((camera.right-camera.left)/(camera.top-camera.bottom)).toBeCloseTo(aspect,8)
  }
 }
})

test('落地窗的两轨、四边框及玻璃按同一开度移动',()=>{
 for(const open of [0,.5,1]){
  const model=buildModel({...plan,openings:[{...window,open}]},'high',false)
  const panes:T.Mesh[]=[]
  model.model.traverse(o=>{if(o instanceof T.Mesh && o.userData.kind==='glass')panes.push(o)})
  expect(panes).toHaveLength(2)
  const [a,b]=panes.map(m=>m.getWorldPosition(new T.Vector3()))
  expect(Math.abs(a.z-b.z)).toBeCloseTo(.046,6)
  expect(b.x-a.x).toBeCloseTo((1.80-2*.035)/2*(1-open),6)
  for(const pane of panes){
   const frame=pane.parent!.children.filter(o=>o.userData.kind==='window-leaf')
   expect(frame).toHaveLength(4);expect(frame.every(o=>o.userData.id===window.id)).toBe(true)
   expect(pane.castShadow).toBe(false)
  }
  model.dispose()
 }
})

test('坐垫的边缝薄于中心，被面包覆床沿并保留实物尺寸',()=>{
 const w=.7,h=.16,d=.6,g=sewnCushion(w,h,d)
 const p=g.getAttribute('position'),v=new T.Vector3()
 let center=-Infinity,edge=-Infinity
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i)
  expect(Math.abs(v.x)).toBeLessThanOrEqual(w/2+1e-6);expect(Math.abs(v.z)).toBeLessThanOrEqual(d/2+1e-6)
  if(Math.abs(v.x)<.02&&Math.abs(v.z)<.02)center=Math.max(center,v.y)
  if(Math.abs(v.x)>w*.49)edge=Math.max(edge,v.y)
 }
 expect(center-edge).toBeGreaterThan(h*.35);g.dispose()
 const body=duvetPanel(1.8,2.1),cuff=duvetPanel(1.8,2.1,true)
 for(const geo of [body,cuff]){
  geo.computeBoundingBox()
  const b=geo.boundingBox!
  expect(b.max.x-b.min.x).toBeLessThan(1.8);expect(b.max.y-b.min.y).toBeGreaterThan(.13)
 }
 expect(cuff.boundingBox!.max.z).toBeLessThan(0)
 body.dispose();cuff.dispose()
})

test('从工作台切换质量及两种视角并导出 PNG，不更改方案',async({page})=>{
 test.setTimeout(120000)
 const saved=JSON.stringify({schemaVersion:1,projects:[{...plan,id:'section-test',name:'窗框验收',snapshots:[],updatedAt:'2026-01-01T00:00:00Z'}]})
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(s=>{localStorage.setItem('roomlab.projects.v1',s);localStorage.setItem('roomlab.welcome.v1','1')},saved)
 await page.goto('/#/editor/section-test')
 await page.getByRole('button',{name:'3D渲染',exact:true}).click()
 const dialog=page.getByRole('dialog',{name:'3D渲染预览'}),canvas=dialog.getByTestId('rendered-plan')
 const button=(name:string)=>dialog.getByRole('button',{name,exact:true})
 await expect(canvas).toBeVisible({timeout:60000})
 await expect(button('自由预览')).toHaveAttribute('aria-pressed','true')
 await expect(button('精细')).toHaveAttribute('aria-pressed','true')
 await expect(button('建筑剖视')).toHaveCount(0)
 await expect(button('光线追踪')).toHaveCount(0)
 const signature=()=>canvas.evaluate(async element=>{
  await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
  const c=element as HTMLCanvasElement, gl=c.getContext('webgl2')!, data=new Uint8Array(c.width*c.height*4)
  gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,data)
  let hash=0;const colors=new Set<number>()
  for(let i=0;i<data.length;i+=92){const rgb=(data[i]<<16)+(data[i+1]<<8)+data[i+2];colors.add(rgb);hash=(Math.imul(hash,31)+rgb)|0}
  return {hash,colors:colors.size,error:gl.getError(),size:[c.width,c.height]}
 })
 const drag=async()=>{
  const box=(await canvas.boundingBox())!
  await page.mouse.move(box.x+box.width*.43,box.y+box.height*.50)
  await page.mouse.down();await page.mouse.move(box.x+box.width*.60,box.y+box.height*.43,{steps:3});await page.mouse.up()
 }
 const first=await signature();expect(first.colors).toBeGreaterThan(20);expect(first.error).toBe(0)
 await button('正俯视').click()
 const top=await signature();expect(top.hash).not.toBe(first.hash)
 await drag();expect((await signature()).hash).toBe(top.hash)
 await button('自由预览').click()
 const free=await signature()
 await drag()
 const spun=await signature()
 expect(spun.hash).not.toBe(free.hash)
 expect(spun.size).toEqual(free.size)
 expect(spun.error).toBe(0)
 await button('流畅').click();await expect(canvas).toBeVisible({timeout:30000})
 const preview=await signature()
 expect(preview.colors).toBeGreaterThan(20)
 const download=page.waitForEvent('download')
 await button('导出 PNG').click()
 const png=await download
 expect(png.suggestedFilename()).toBe('RoomLab-3D-render.png')
 const bytes=await (await import('node:fs/promises')).readFile(await png.path())
 expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)]).toEqual(preview.size)
 await button('关闭渲染').click()
 expect(JSON.parse(await page.evaluate(()=>localStorage.getItem('roomlab.projects.v1')!)).projects[0].openings).toEqual(plan.openings)
 expect(errors).toEqual([])
})
