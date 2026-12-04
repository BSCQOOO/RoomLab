import {test,expect} from '@playwright/test'
import {corners,overlaps,findCollisions} from '../../src/editor/spatialAnalysis'
import {newPlacement} from '../../src/editor/furniture'
import type {FurniturePlacement} from '../../src/models/project'
const desk={id:'desk',name:'书桌',category:'书房',width:100,depth:80,color:'#ccbbaa',shape:'desk' as const}
function reference(a:FurniturePlacement,b:FurniturePlacement){
 const p=corners(a),q=corners(b)
 for(const r of [p,q])for(let i=0;i<2;i++){
  const dx=r[i+1].x-r[i].x,dy=r[i+1].y-r[i].y,l=Math.hypot(dx,dy),dot=(v:{x:number;y:number})=>(v.x*dx+v.y*dy)/l
  const x=p.map(dot),y=q.map(dot)
  if(Math.min(Math.max(...x),Math.max(...y))-Math.max(Math.min(...x),Math.min(...y))<=.01)return false
 }
 return true
}
test('缓存投影检测与原始分离轴算法一致',()=>{
 const a=newPlacement(desk,{x:0,y:0})
 for(let i=0;i<180;i++){const b={...newPlacement(desk,{x:(i*73)%260-130,y:(i*47)%240-120}),rotation:i*29%360,width:20+i%100,depth:30+i%90};expect(overlaps({...a,rotation:i*11%360},b)).toBe(reference({...a,rotation:i*11%360},b))}
})
test('大量分散家具及单组重叠不漏报',()=>{
 const items=Array.from({length:350},(_,i)=>newPlacement(desk,{x:i%25*200,y:Math.floor(i/25)*200}))
 const duplicate=newPlacement(desk,{...items[0].position})
 expect(findCollisions([],[],items)).toHaveLength(0)
 expect(findCollisions([],[],[...items,duplicate])).toHaveLength(1)
})
