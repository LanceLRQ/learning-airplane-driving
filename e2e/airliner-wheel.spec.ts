import { expect, test } from '@playwright/test'

for(const [aircraft,view,x,y,feedback] of [
  ['a320','电源近看',935,621,'EXT PWR · ON'],
  ['737','电源近看',680,236,'护盖已合上 · BAT ON'],
  ['737','启动选择器',1047,485,'ENGINE START 2 · GRD']
] as const) test(aircraft+' 原位微滚后松手不触发 '+feedback+'，再次短按只记录一次',async({page})=>{
  await page.goto('/#/cockpit/'+aircraft)
  const canvas=page.locator('canvas[aria-label*="三维座舱"]')
  await expect(canvas).toBeVisible({timeout:16000})
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  if(view==='启动选择器') {
    await click('双发与关车')
    await page.getByLabel('双发情景').selectOption('ready')
    await expect(page.getByLabel('机长视区')).toHaveAttribute('aria-busy','false')
  }
  await click(view)
  await canvas.hover({position:{x,y}})
  await page.mouse.down()
  await page.mouse.wheel(0,-10)
  await page.mouse.up()
  // 等松手产生的反馈绘制后再检查，避免读到上帧的记录。
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  await expect(page.getByText('操作记录 · 0',{exact:true})).toBeVisible()
  await canvas.click({position:{x,y}})
  await expect(page.getByRole('status')).toContainText(feedback)
  await expect(page.getByText('操作记录 · 1',{exact:true})).toBeVisible()
})
