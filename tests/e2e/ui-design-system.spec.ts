import {test,expect} from '@playwright/test'
const ratio=(a:string,b:string)=>{
 const l=(hex:string)=>{const x=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return x[0]*.2126+x[1]*.7152+x[2]*.0722}
 const x=l(a),y=l(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
test('设计系统核心文本色与背景的对比度',async({page})=>{
 await page.goto('/')
 const t=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return Object.fromEntries(['--ink','--muted','--paper','--panel','--sage','--sage-light'].map(k=>[k,s.getPropertyValue(k).trim()]))})
 expect(ratio(t['--ink'],t['--paper'])).toBeGreaterThanOrEqual(4.5)
 expect(ratio(t['--muted'],t['--panel'])).toBeGreaterThanOrEqual(4.5)
 expect(ratio(t['--sage'],t['--sage-light'])).toBeGreaterThanOrEqual(4.5)
 expect(ratio('#ffffff',t['--sage'])).toBeGreaterThanOrEqual(4.5)
})
test('375px与横屏、减少动画、键盘焦点',async({page},testInfo)=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 for(const viewport of [{width:375,height:812},{width:812,height:375}]){
  await page.setViewportSize(viewport)
  for(const route of ['/#/projects','/#/library','/#/analysis','/#/compare','/#/guide','/#/editor']){
   await page.goto(route);await expect(page.getByRole('heading',{level:1})).toBeVisible()
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
  }
 }
 await page.setViewportSize({width:1440,height:900});await page.goto('/')
 const nav=page.getByRole('navigation',{name:'主导航'}),link=nav.getByRole('link',{name:'我的方案'})
 await link.focus()
 expect(await link.evaluate(e=>getComputedStyle(e).outlineStyle)).not.toBe('none')
 await page.keyboard.press('Enter')
 await expect(page.getByRole('heading',{name:'我的方案',exact:true})).toBeVisible()
 await expect(link).toHaveAttribute('aria-current','page')
 await page.screenshot({path:testInfo.outputPath('rc3-projects-desktop.png'),fullPage:true,animations:'disabled'})
 await page.goto('/#/library');await expect(page.getByRole('link',{name:/亚麻三人沙发/})).toBeVisible()
 await page.screenshot({path:testInfo.outputPath('rc3-library-desktop.png'),fullPage:true,animations:'disabled'})
})
