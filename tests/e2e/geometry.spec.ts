import {test,expect} from '@playwright/test'
import {normalizeWalls,detectRooms,snapPoint,pointInPolygon} from '../../src/editor/geometry'
import type {Point,Wall} from '../../src/models/project'
let id=0
function wall(a:Point,b:Point):Wall{return {id:String(++id),start:a,end:b,thickness:12}}
function polygon(p:Point[]){return p.map((a,i)=>wall(a,p[(i+1)%p.length]))}
test('任意角度凹多边形识别与面积',()=>{
 const walls=normalizeWalls(polygon([{x:0,y:0},{x:400,y:0},{x:400,y:300},{x:200,y:150},{x:0,y:300}]))
 const rooms=detectRooms(walls)
 expect(rooms).toHaveLength(1);expect(rooms[0].area).toBeCloseTo(9);expect(pointInPolygon(rooms[0].label,rooms[0].points)).toBeTruthy()
})
test('共享墙合并、T 形分割、悬空墙不影响房间',()=>{
 const walls=normalizeWalls([...polygon([{x:0,y:0},{x:400,y:0},{x:400,y:300},{x:0,y:300}]),wall({x:200,y:0},{x:200,y:300}),wall({x:200,y:100},{x:200,y:250}),wall({x:0,y:0},{x:-100,y:-100})])
 expect(detectRooms(walls).map(r=>r.area).sort()).toEqual([6,6])
 expect(new Set(walls.map(w=>[JSON.stringify(w.start),JSON.stringify(w.end)].sort().join('|'))).size).toBe(walls.length)
})
test('交叉墙自动分割与吸附',()=>{
 const walls=normalizeWalls([wall({x:0,y:0},{x:100,y:100}),wall({x:0,y:100},{x:100,y:0})])
 expect(walls).toHaveLength(4)
 expect(snapPoint({x:52,y:49},walls,5)).toMatchObject({kind:'endpoint',point:{x:50,y:50}})
 expect(snapPoint({x:22,y:24},walls,5).kind).toBe('edge')
 expect(snapPoint({x:22,y:24},walls,5,10,false).kind).toBe('free')
})
