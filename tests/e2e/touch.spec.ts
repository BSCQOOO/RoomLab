import {test,expect} from '@playwright/test'
test('双指缩放不误绘墙体，触屏点击正常绘制',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const page=await context.newPage();await page.addInitScript(()=>localStorage.setItem('roomlab.welcome.v1','1'))
 try{
  await page.goto('/#/projects');await page.getByRole('button',{name:'新增方案',exact:true}).click();await page.getByLabel('方案名称',{exact:true}).fill('触屏验证');await page.getByRole('button',{name:'创建方案',exact:true}).click()
  await page.getByRole('button',{name:'收起资源栏'}).click()
  const canvas=page.getByTestId('plan-canvas');await canvas.scrollIntoViewIfNeeded()
  const b=await canvas.boundingBox();if(!b)throw Error('画布未显示')
  const x=b.x+b.width/2,y=b.y+b.height/2,old=await canvas.getAttribute('viewBox')
  const client=await context.newCDPSession(page)
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-30,y,id:1},{x:x+30,y,id:2}]})
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-60,y,id:1},{x:x+60,y,id:2}]})
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await expect(canvas).not.toHaveAttribute('viewBox',old!)
  await expect(page.getByTestId('wall-segment')).toHaveCount(0)
  await page.getByRole('button',{name:'适应视图'}).click()
  await canvas.scrollIntoViewIfNeeded()
  for(const [wx,wy] of [[0,0],[300,0]]){
   const p=await canvas.evaluate((el,xy)=>{const p=new DOMPoint(xy[0],xy[1]).matrixTransform((el as unknown as SVGSVGElement).getScreenCTM()!);return{x:p.x,y:p.y}},[wx,wy])
   await page.touchscreen.tap(p.x,p.y)
  }
  await expect(page.getByTestId('wall-segment')).toHaveCount(1)
 }finally{await context.close()}
})
