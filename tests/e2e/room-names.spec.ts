import {test,expect} from '@playwright/test'
import {detectRooms} from '../../src/editor/geometry'
import {remapRoomNames} from '../../src/editor/roomNames'
import type {Wall} from '../../src/models/project'
const points=[{x:0,y:0},{x:400,y:0},{x:400,y:300},{x:0,y:300}],walls:Wall[]=points.map((start,i)=>({id:'w'+i,start,end:points[(i+1)%4],thickness:12}))
test('房间名称与布局一致，空白方案兼容',()=>{
 const room=detectRooms(walls)[0]
 expect(remapRoomNames(walls,walls,{[room.id]:'客厅'})).toEqual({[room.id]:'客厅'})
 expect(remapRoomNames(walls,[],{[room.id]:'客厅'})).toEqual({})
})
test('命名房间、撤销重做、重开及窗户开合',async({page})=>{
 await page.setViewportSize({width:1440,height:900})
 await page.addInitScript(w=>{if(!localStorage.getItem('roomlab.projects.v1'))localStorage.setItem('roomlab.projects.v1',JSON.stringify({schemaVersion:1,projects:[{id:'names',name:'命名测试',updatedAt:'2026-12-04T00:00:00Z',walls:w,openings:[],furniture:[],snapshots:[]}]}))},walls)
 await page.goto('/#/projects');await page.getByRole('link',{name:'打开方案'}).click()
 await page.getByRole('button',{name:'户型与门窗',exact:true}).click();await page.getByLabel('命名房间').selectOption({index:1});await page.getByLabel('房间名称',{exact:true}).fill('客厅');await page.getByRole('button',{name:'保存房间名称'}).click()
 await expect(page.getByTestId('room-name')).toHaveText('客厅')
 await page.getByRole('button',{name:'撤销',exact:true}).click();await expect(page.getByTestId('room-name')).toHaveText('房间 1')
 await page.getByRole('button',{name:'重做',exact:true}).click();await expect(page.getByTestId('room-name')).toHaveText('客厅')
 await page.getByRole('button',{name:'户型与门窗',exact:true}).click();await page.getByLabel('门窗类型').selectOption('window');await page.getByRole('button',{name:'放置门窗'}).click()
 const canvas=page.getByTestId('plan-canvas');const p=await canvas.evaluate(el=>{const p=new DOMPoint(200,0).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}})
 await page.mouse.click(p.x,p.y);await page.getByRole('button',{name:'切换开合'}).click();await expect(page.getByTestId('window-leaf')).toHaveCount(1)
 await page.reload();await expect(page.getByTestId('room-name')).toHaveText('客厅');await expect(page.getByTestId('window-leaf')).toHaveCount(1)
})
