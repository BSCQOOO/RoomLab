import {test,expect} from '@playwright/test'
import {liquidDuration,liquidFrames} from '../../src/services/liquidMotion'
import {wallDimensions} from '../../src/editor/dimensions'
test('胶囊只向目标连续移动，无停顿与回弹',()=>{
 expect(liquidDuration).toBeLessThanOrEqual(240)
 for(const [a,b] of [[{x:0,y:0,width:76,height:38},{x:320,y:0,width:102,height:38}],[{x:320,y:0,width:102,height:38},{x:0,y:0,width:76,height:38}]]){
  const frames=liquidFrames(a,b),centers=frames.map(f=>{
   expect(f).not.toHaveProperty('left')
   expect(f).not.toHaveProperty('width')
   return b.x+b.width/2+parseFloat(String(f.transform).replace('translate3d(',''))
  })
  const direction=Math.sign(b.x-a.x)
  for(let i=1;i<centers.length;i++)expect((centers[i]-centers[i-1])*direction).toBeGreaterThan(0)
  expect(centers[0]).toBeCloseTo(a.x+a.width/2)
  expect(centers.at(-1)).toBeCloseTo(b.x+b.width/2)
 }
})
test('墙长和墙厚来自同一真实墙段',()=>{
 const walls=[{id:'a',start:{x:0,y:0},end:{x:400,y:0},thickness:12},{id:'b',start:{x:400,y:0},end:{x:400,y:300},thickness:24}]
 const dims=wallDimensions(walls)
 expect(dims.map(d=>[d.length*10,d.thickness*10])).toEqual([[4000,120],[3000,240]])
})
test('1280×720 与 1440×900 门窗所有设置无内部滚动，墙厚可见',async({page},testInfo)=>{
 await page.setViewportSize({width:1280,height:720});await page.goto('/')
 await page.getByRole('button',{name:'体验示例'}).click()
 await expect(page.getByTestId('wall-thickness-dimension').first()).toBeVisible();await expect(page.getByTestId('dimension-total')).toHaveCount(4)
 await page.getByRole('button',{name:'户型与门窗',exact:true}).click()
 await page.getByLabel('户型模块').selectOption('room-rect')
 await page.getByLabel('命名房间').selectOption({index:1})
 const section=page.locator('[data-tool-group=structure]')
 for(const viewport of [{width:1280,height:720},{width:1440,height:900}]){
  await page.setViewportSize(viewport)
  const b=await section.boundingBox();expect(b).not.toBeNull()
  for(const label of ['放置模块','放置门窗','保存房间名称']){
   const button=section.getByRole('button',{name:label,exact:true});await expect(button).toBeVisible();const r=await button.boundingBox();expect(r!.y+r!.height).toBeLessThanOrEqual(b!.y+b!.height+1)
  }
  expect(await section.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThanOrEqual(1)
 }
 const fit=page.getByRole('button',{name:'适应视图'});await fit.hover()
 expect(await fit.evaluate(el=>getComputedStyle(el).borderRadius)).toBe('999px')
 await page.screenshot({path:testInfo.outputPath('rc12-structure.png'),animations:'disabled'})
})
test('返回首页重用同一预览 DOM，避免反复生成和首次入场动画',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/')
 const preview=page.getByTestId('plan-preview')
 await expect(preview).toBeVisible();await expect(page.getByRole('button',{name:'体验示例'})).toBeEnabled()
 await preview.evaluate(el=>el.setAttribute('data-cache-probe','retained'))
 const nav=page.getByRole('navigation',{name:'主导航'})
 await nav.getByRole('link',{name:'家具库',exact:true}).click();await expect(page.getByRole('heading',{name:'家具资源库'})).toBeVisible()
 await nav.getByRole('link',{name:'首页',exact:true}).click()
 await expect(preview).toHaveAttribute('data-cache-probe','retained')
 expect(await page.locator('.home-studio').evaluate(el=>getComputedStyle(el).animationName)).toBe('none')
})
