import {test,expect} from '@playwright/test'
test('中央无文字收起按钮、连续抽屉与不变画布比例',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('抽屉验证');await page.getByRole('button',{name:'创建方案',exact:true}).click()
 const canvas=page.getByTestId('plan-canvas'),dock=page.getByTestId('workspace-tools'),toggle=page.getByRole('button',{name:'收起资源栏'})
 await expect(canvas).toBeVisible();await expect(toggle).toBeVisible();await expect(toggle).toHaveText('')
 const matrix=()=>canvas.evaluate(el=>{const m=(el as unknown as SVGSVGElement).getScreenCTM()!;return {scale:m.a,x:m.e,y:m.f}})
 const before=await matrix(),b=await canvas.boundingBox(),db=await dock.boundingBox(),tb=await toggle.boundingBox()
 expect(tb!.x+tb!.width/2).toBeCloseTo(db!.x+db!.width/2,0)
 await expect(page.locator('.plan-status')).toHaveCount(0)
 await expect(dock.locator('.dock-stats')).toContainText('房间 0')
 await expect(dock.locator('.dock-stats')).toContainText('墙段 0')
 // Sample the actual CSS transition, not a wall-clock timer started before
 // Playwright even clicks. Slow CI frames must not silently skip the middle.
 await toggle.evaluate(button=>{
  button.addEventListener('click',()=>{
   const root=button.closest('.workspace-v4')!
   queueMicrotask(()=>queueMicrotask(()=>{
    const transition=root.getAnimations().find(a=>a instanceof CSSTransition&&a.transitionProperty==='grid-template-rows')
    if(transition)transition.pause()
   }))
  },{once:true})
 })
 await toggle.click()
 const samples=await canvas.evaluate(el=>{
  const root=el.closest('.workspace-v4')!,drawer=root.querySelector('.workspace-tools')!
  const transition=root.getAnimations().find(a=>a instanceof CSSTransition&&a.transitionProperty==='grid-template-rows')
  if(!transition)throw Error('没有真实的资源栏收起过渡')
  const duration=Number(transition.effect!.getComputedTiming().duration)
  const result=[0,.20,.4,.6,.8].map(t=>{
   transition.currentTime=t*duration
   const m=(el as unknown as SVGSVGElement).getScreenCTM()!
   return {scale:m.a,x:m.e,y:m.f,height:drawer.getBoundingClientRect().height}
  })
  transition.play()
  return result
 })
 expect(new Set(samples.map(s=>s.height)).size).toBeGreaterThan(2)
 for(let i=1;i<samples.length;i++)expect(samples[i].height).toBeLessThan(samples[i-1].height)
 await expect.poll(async()=>(await dock.boundingBox())!.height).toBeLessThan(2)
 const after=await matrix()
 expect(after.scale).toBeCloseTo(before.scale,3);expect(after.x).toBeCloseTo(before.x,0);expect(after.y).toBeCloseTo(before.y,0)
 expect((await canvas.boundingBox())!.height).toBeGreaterThan(b!.height+100)
 await page.getByRole('button',{name:'展开资源栏'}).click()
 await expect.poll(async()=>(await dock.boundingBox())!.height).toBeGreaterThan(210)
 await expect.poll(async()=>(await matrix()).scale).toBeCloseTo(before.scale,3)
 const reopened=await matrix();expect(reopened.x).toBeCloseTo(before.x,0);expect(reopened.y).toBeCloseTo(before.y,0)
 expect(samples.length).toBeGreaterThan(2)
 for(const sample of samples){expect(sample.scale).toBeCloseTo(before.scale,3);expect(sample.x).toBeCloseTo(before.x,0);expect(sample.y).toBeCloseTo(before.y,0)}
})
test('家具库按行渐入与126件实际资源',async({page},testInfo)=>{
 await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/#/library')
 const cards=page.locator('.resource-card');await expect(cards).toHaveCount(126)
 await expect(cards.first()).toHaveClass(/row-visible/)
 await expect.poll(()=>cards.first().evaluate(el=>getComputedStyle(el).opacity)).toBe('1')
 const rows=await cards.evaluateAll(els=>els.slice(0,12).map(e=>({y:(e as HTMLElement).offsetTop,delay:(e as HTMLElement).style.getPropertyValue('--row-delay')})))
 expect(new Set(rows.map(r=>r.y)).size).toBeGreaterThan(1)
 expect(new Set(rows.map(r=>r.delay)).size).toBeGreaterThan(1)
 await cards.last().scrollIntoViewIfNeeded()
 await expect(cards.last().locator('svg.furniture-art')).toBeVisible()
 await expect(cards.first().locator('svg.furniture-art')).toHaveCount(0)
 expect(await cards.locator('svg.furniture-art').count()).toBeLessThan(40)
 await page.getByRole('button',{name:'小摆件',exact:false}).click()
 await expect(page.getByRole('link',{name:/白陶花瓶/})).toBeVisible()
 await expect(page.getByRole('link',{name:/银色笔记本电脑/})).toBeVisible()
 await expect(page.getByRole('link',{name:/叠放书籍/})).toBeVisible()
 await page.screenshot({path:testInfo.outputPath('rc14-decor.png'),animations:'disabled'})
})
