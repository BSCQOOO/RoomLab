import {expect,test,type Locator} from '@playwright/test'

const groupName='按面积生成的整屋户型'
function shape(whole:Locator){
 return whole.evaluate(el=>{
  const box=(node:Element)=>{const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}
  return [el.closest('dialog')!,el.querySelector('.whole-form')!,...el.querySelectorAll('.home-preview-frame')].flatMap(box)
 })
}
for(const width of [1440,390])for(const source of ['空白方案','单间快速设计']){
 test(width+'px 从'+source+'切入，异步预览不会让弹窗或表单二次移动',async({page})=>{
  await page.setViewportSize({width,height:width===390?844:1000})
  await page.emulateMedia({reducedMotion:'no-preference'})
  // Hold only the catalogue response, not the animation. The assertion uses
  // actual geometry in the two states, never a CPU-specific time threshold.
  let release!:()=>void
  const gate=new Promise<void>(resolve=>{release=resolve})
  await page.route('**/data/furniture.json',async route=>{await gate;await route.continue()})
  try{
   await page.goto('/#/projects')
   await page.getByRole('button',{name:'新增方案',exact:true}).click()
   const dialog=page.getByRole('dialog'),whole=dialog.locator('.whole-home')
   if(source==='单间快速设计')await dialog.getByRole('button',{name:source,exact:true}).click()
   await dialog.getByRole('button',{name:'整屋快速生成',exact:true}).click()
   const choices=whole.getByRole('group',{name:groupName})
   await expect(choices).toHaveAttribute('aria-busy','true')
   await expect(dialog).not.toHaveAttribute('data-resizing','true')
   const before=await shape(whole)
   await expect(whole.getByRole('button',{name:'正在计算…'})).toBeDisabled()
   release()
   await expect(choices.locator('svg.plan-preview')).toHaveCount(3)
   await expect(whole.getByRole('button',{name:'生成整屋方案'})).toBeEnabled()
   const after=await shape(whole)
   after.forEach((v,i)=>expect(Math.abs(v-before[i])).toBeLessThanOrEqual(1))
   // The thumbnail references must resolve to real vector artwork; the
   // regular editor and export previews continue to be standalone SVGs.
   const refs=await choices.locator('use').evaluateAll(xs=>xs.map(x=>Boolean(document.getElementById(x.getAttribute('href')!.slice(1))?.querySelector('path, rect'))))
   expect(refs.length).toBeGreaterThan(0);expect(refs.every(Boolean)).toBe(true)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }finally{release()}
 })
}
test('返回整屋复用原预览；换面积时不创建旧方案，关闭弹窗后不保留草稿',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('/#/projects')
 await page.getByRole('button',{name:'新增方案',exact:true}).click()
 const dialog=page.getByRole('dialog'),tab=(n:string)=>dialog.getByRole('button',{name:n,exact:true})
 await tab('整屋快速生成').click()
 const choices=dialog.getByRole('group',{name:groupName})
 await expect(choices.locator('svg.plan-preview')).toHaveCount(3)
 await choices.locator('button').last().click()
 const before=await choices.locator('svg.plan-preview').last().innerHTML()
 await tab('单间快速设计').click();await tab('整屋快速生成').click()
 await expect(choices).toHaveAttribute('aria-busy','false')
 await expect(choices.locator('button').last()).toHaveAttribute('aria-pressed','true')
 expect(await choices.locator('svg.plan-preview').last().innerHTML()).toBe(before)
 await dialog.getByLabel('最大面积',{exact:true}).fill('180')
 await dialog.getByLabel('最小面积',{exact:true}).fill('180')
 await expect(choices.locator('button').first()).toContainText('180.0 m²')
 await expect(choices.locator('.plan-preview')).toHaveCount(3)
 await dialog.getByLabel('最小面积',{exact:true}).fill('181')
 await expect(dialog.getByRole('alert')).toBeVisible()
 await expect(tab('生成整屋方案')).toBeDisabled()
 await tab('关闭新增弹窗').click();await page.getByRole('button',{name:'新增方案',exact:true}).click()
 await tab('整屋快速生成').click()
 await expect(dialog.getByLabel('最小面积',{exact:true})).toHaveValue('62')
})
