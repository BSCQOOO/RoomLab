import {test,expect} from '@playwright/test'
import {detectRooms,pointInRoom,normalizeWalls,roomPath} from '../../src/editor/geometry'
import {analyzeSpace} from '../../src/editor/spatialAnalysis'
import {newPlacement} from '../../src/editor/furniture'
import type {Wall} from '../../src/models/project'
function rect(x:number,y:number,w:number,h:number,prefix:string):Wall[]{
 const p=[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}]
 return p.map((start,i)=>({id:prefix+i,start,end:p[(i+1)%4],thickness:12}))
}
test('独立内环与三层嵌套面积不重复累计',()=>{
 const walls=normalizeWalls([...rect(0,0,600,600,'outer'),...rect(100,100,400,400,'inner'),...rect(200,200,200,200,'core')])
 const rooms=detectRooms(walls)
 expect(rooms.map(r=>r.area).sort((a,b)=>a-b)).toEqual([4,12,20])
 expect(rooms.every(r=>pointInRoom(r.label,r))).toBeTruthy()
 expect(rooms.filter(r=>pointInRoom({x:300,y:300},r))).toHaveLength(1)
 expect(rooms.filter(r=>pointInRoom({x:150,y:150},r))).toHaveLength(1)
 expect(rooms.filter(r=>r.holes.length===1)).toHaveLength(2)
 const outer=rooms.find(r=>r.area===20)!
 expect(roomPath(outer).match(/M/g)).toHaveLength(2)
 const desk=newPlacement({id:'desk',name:'桌',category:'书房',width:100,depth:100,color:'#ccbbaa',shape:'desk'},{x:300,y:300})
 const m=analyzeSpace(walls,[],[desk]);expect(m.area).toBe(36);expect(m.occupied).toBeCloseTo(1,1)
})
test('局域网 HTTP 无 randomUUID 时可以创建编辑和保存',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(Crypto.prototype,'randomUUID',{value:undefined,configurable:true})})
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('局域网兼容');await page.getByRole('button',{name:'创建方案',exact:true}).click()
 const canvas=page.getByTestId('plan-canvas')
 for(const [x,y] of [[0,0],[300,0]]){
  const p=await canvas.evaluate((el,xy)=>{const p=new DOMPoint(xy[0],xy[1]).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}},[x,y])
  await page.mouse.click(p.x,p.y)
 }
 await expect(page.getByTestId('wall-segment')).toHaveCount(1)
 await page.reload();await expect(page.getByTestId('wall-segment')).toHaveCount(1)
})
