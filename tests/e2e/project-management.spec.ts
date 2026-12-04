import {test,expect} from '@playwright/test'
import {parseProjectFile,exportProjectText} from '../../src/services/projectValidation'
import type {Project} from '../../src/models/project'
const project:Project={id:'original',name:'原始方案',updatedAt:'2026-12-04T00:00:00Z',walls:[{id:'wall',start:{x:0,y:0},end:{x:300,y:0},thickness:12}],openings:[],furniture:[],snapshots:[]}
test('导入导出往返与无效数据拒绝',()=>{
 expect(parseProjectFile(exportProjectText(project))).toEqual(project)
 expect(()=>parseProjectFile('{"schemaVersion":99}')).toThrow()
 expect(()=>parseProjectFile(exportProjectText({...project,walls:[{...project.walls[0],thickness:0}]}))).toThrow()
})
test('方案复制、快照恢复、文件导入与导出',async({page})=>{
 await page.addInitScript(p=>{if(!localStorage.getItem('roomlab.projects.v1'))localStorage.setItem('roomlab.projects.v1',JSON.stringify({schemaVersion:1,projects:[p]}))},project)
 await page.goto('/#/projects')
 const original=page.locator('article.project-card').filter({has:page.getByRole('heading',{name:'原始方案',exact:true})})
 await original.getByRole('button',{name:'复制方案'}).click()
 await expect(page.getByRole('heading',{name:'原始方案 副本',exact:true})).toBeVisible()
 await original.getByRole('button',{name:/历史版本/}).click()
 await page.getByLabel('快照名称').fill('初版');await page.getByRole('button',{name:'保存快照'}).click()
 await expect(page.getByText('初版',{exact:true})).toBeVisible()
 const download=page.waitForEvent('download');await original.getByRole('button',{name:'导出 JSON'}).click();expect((await download).suggestedFilename()).toContain('.roomlab.json')
 await original.getByRole('link',{name:'打开方案'}).click();await expect(page.getByTestId('wall-segment')).toHaveCount(1)
 await page.getByRole('button',{name:'选择',exact:true}).click()
 const p=await page.getByTestId('plan-canvas').evaluate(el=>{const p=new DOMPoint(150,0).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}})
 await page.mouse.click(p.x,p.y);await page.getByRole('button',{name:'删除墙体'}).click();await expect(page.getByTestId('wall-segment')).toHaveCount(0)
 await page.getByRole('link',{name:'← 我的方案'}).click()
 await original.getByRole('button',{name:/历史版本/}).click();page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'恢复',exact:true}).click()
 await original.getByRole('link',{name:'打开方案'}).click();await expect(page.getByTestId('wall-segment')).toHaveCount(1)
 await page.getByRole('link',{name:'← 我的方案'}).click()
 await page.getByTestId('project-import').setInputFiles({name:'import.roomlab.json',mimeType:'application/json',buffer:Buffer.from(exportProjectText({...project,name:'导入方案'}))})
 await expect(page.getByRole('heading',{name:'导入方案',exact:true})).toBeVisible()
 await page.getByTestId('project-import').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')})
 await expect(page.getByRole('alert')).toContainText('不支持')
})
