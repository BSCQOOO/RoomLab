import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {afternoonLight,daylightSource,fitDaylightShadow} from '../../src/render3d/daylight'
import {textureCandidates,surfaceKinds,mapSlots} from '../../src/render3d/textureAssets'
import {detectRooms} from '../../src/editor/geometry'
import {applyBoxTexelDensity,alignGroundShadow} from '../../src/render3d/mapping'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {Wall,Opening} from '../../src/models/project'

test('干净安装的十八张扫描图均在包内，可在浏览器本地解码',async({page})=>{
 const root='public/render-assets/'
 const metadata=JSON.parse(readFileSync(root+'core-sources.json','utf8'))
 expect(metadata.license).toBe('CC0-1.0')
 let bytes=0
 const names: string[]=[]
 for(const kind of surfaceKinds)for(const slot of mapSlots){
  const source=metadata.materials[kind].maps[slot]
  const filename=textureCandidates(kind,slot)[0],file=readFileSync(root+filename)
  expect(source.file).toBe(filename)
  expect(createHash('sha256').update(file).digest('hex')).toBe(source.sha256)
  if(slot==='normal')expect(source.upstreamUrl).toContain('_nor_gl_')
  names.push(filename);bytes+=file.length
 }
 expect(bytes).toBeLessThan(1024*1024)
 await page.goto('/')
 const dimensions=await page.evaluate(async files=>Promise.all(files.map(async f=>{
  const image=new Image();image.src=new URL('render-assets/'+f,document.baseURI).href
  await image.decode();return Math.max(image.naturalWidth,image.naturalHeight)
 })),names)
 expect(dimensions).toEqual(names.map(n=>n.includes('-color.')?512:256))
})

test('缺损的本地高精图先降级到同通道扫描图，不加载外部 URL',()=>{
 expect(textureCandidates('wood','normal','upgraded.png')).toEqual(['upgraded.png','core-wood-normal.webp'])
 for(const invalid of ['https://example.org/external.jpg','../file.png','core-wood-normal.webp'])
  expect(textureCandidates('wood','normal',invalid)).toEqual(['core-wood-normal.webp'])
})

const p=[{x:0,y:0},{x:300,y:0},{x:600,y:0},{x:600,y:300},{x:300,y:300},{x:0,y:300}]
const walls:Wall[]=[...p.map((start,i)=>({id:'w'+i,start,end:p[(i+1)%p.length],thickness:12})),{id:'inside',start:p[1],end:p[4],thickness:12}]
const op=(wallId:string,width:number,kind:Opening['kind']='window'):Opening=>({id:wallId,wallId,kind,width,offset:150,open:0,side:1})

test('按外窗采光：不计内墙窗，不随墙端点顺序或窗口开合翻转',()=>{
 const rooms=detectRooms(walls)
 expect(rooms).toHaveLength(2)
 const right=daylightSource(walls,[op('w2',120)],rooms)
 expect(right.x).toBeGreaterThan(.65);expect(right.y).toBeGreaterThan(.45);expect(right.y).toBeLessThan(.60);expect(right.length()).toBeCloseTo(1,8)
 const reverse=walls.map(w=>({...w,start:w.end,end:w.start}))
 const mostlyRight=daylightSource(reverse,[op('inside',290),op('w0',25),{...op('w2',120),open:1}],rooms)
 expect(right.distanceTo(mostlyRight)).toBeLessThan(1e-10)
 const noWindow=daylightSource(walls,[],rooms)
 expect(daylightSource(walls,[op('inside',190),op('w2',120,'swing')],rooms).distanceTo(noWindow)).toBeLessThan(1e-10)
 expect(afternoonLight.skyIntensity+afternoonLight.fillIntensity).toBeLessThan(afternoonLight.sunIntensity*.32)
 const north=daylightSource(walls,[op('w0',120)],rooms)
 expect(north.z).toBeLessThan(-.65)
})

test('狭长斜向户型的光源投影覆盖所有建筑边角且保留接触精度',()=>{
 const bounds=new T.Box3(new T.Vector3(-18,-.12,15),new T.Vector3(0,2.50,18))
 const center=bounds.getCenter(new T.Vector3()),sun=new T.DirectionalLight()
 sun.position.copy(center).add(new T.Vector3(-9,22,13));sun.target.position.copy(center)
 fitDaylightShadow(sun,bounds,1024)
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
  const point=new T.Vector3(x,y,z).project(sun.shadow.camera)
  expect(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))).toBeLessThan(1)
 }
 const roof=new T.Vector3(bounds.max.x,bounds.max.y,bounds.min.z)
 const sunward=sun.position.clone().sub(sun.target.position).normalize()
 const castOnGround=roof.clone().addScaledVector(sunward,-(roof.y-bounds.min.y+.025)/sunward.y)
 expect(castOnGround.project(sun.shadow.camera).z).toBeLessThan(1)
 expect(sun.shadow.camera.right-sun.shadow.camera.left).toBeLessThan(25)
 expect(sun.shadow.normalBias).toBeGreaterThan(0);expect(sun.shadow.normalBias).toBeLessThanOrEqual(.012)
})

test('不同宽度柜板纹理重复量随实体长度变化，旋转阴影与家具轴对齐',()=>{
 const material=new T.MeshPhysicalMaterial();material.userData.textureMetres=.5
 for(const width of [.5,2])for(const rounded of [false,true]){
  const geo=rounded?new RoundedBoxGeometry(width,.5,.4,2,.015):new T.BoxGeometry(width,.5,.4)
  const panel=new T.Mesh(geo,material);applyBoxTexelDensity(panel)
  const uv=geo.getAttribute('uv'),g=geo.groups[4],values=[]
  for(let i=g.start;i<g.start+g.count;i++)values.push(uv.getX(geo.index?geo.index.getX(i):i))
  expect(Math.max(...values)-Math.min(...values)).toBeCloseTo(width/.5,2);geo.dispose()
 }
 const sofa=new T.Group(),shadow=new T.Object3D()
 for(const deg of [0,23,48,90,145]){
  sofa.rotation.y=-deg*Math.PI/180;alignGroundShadow(shadow,sofa)
  const x=new T.Vector3(1,0,0)
  expect(x.clone().applyQuaternion(shadow.quaternion).distanceTo(x.applyQuaternion(sofa.quaternion))).toBeLessThan(1e-8)
  expect(new T.Vector3(0,0,1).applyQuaternion(shadow.quaternion).y).toBeCloseTo(1,8)
 }
 material.dispose()
})
