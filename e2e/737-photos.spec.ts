import { expect, test } from '@playwright/test'

test('737 从 LEGS 深链查词返回，断网对照气路、启动、改航、截获和断开',async({page,context})=>{
  await page.setViewportSize({width:820,height:1080})
  await page.goto('/companion/#737/guide/plan/2')
  const step=page.locator('.guide-step[open]')
  const image=step.getByRole('img')
  await expect(image).toBeVisible()
  await expect(step.getByRole('button',{name:'仪表反馈'})).toBeVisible()
  await step.getByRole('link').click()
  await page.getByRole('button',{name:'回到本步'}).click()
  await expect(image).toHaveAttribute('src','/companion/air-737-legs.webp')
  await page.getByRole('button',{name:'伴学工具'}).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
  await page.keyboard.press('Escape')
  await context.setOffline(true)
  for(const [path,file,text] of [
    ['plan/2','original','RINAX'],['plan/4','legs','ACT'],['plan/5','route','NEROT'],
    ['recover/1','leftair','左管'],['recover/2','rightair','右管'],
    ['start/2','spool','START VALVE OPEN'],['start/3','first','FF'],['start/4','engine','OIL PRESS'],
    ['nav/1','armed','HDG SEL'],['nav/2','nav','LNAV'],['vertical/3','hold','10300'],
    ['ap/1','ap','FD'],['ap/2','apclear','A/P'],['at/1','at','CMD'],['at/2','apclear','A/T'],
    ['bar/2','restored','CMD']
  ]) {
    await page.goto('/companion/#737/guide/'+path)
    await step.getByRole('button',{name:'仪表反馈'}).click()
    await expect(image).toHaveAttribute('src','/companion/air-737-'+file+'.webp')
    await expect(image).toHaveJSProperty('naturalWidth',1520)
    await expect(step.locator('figcaption').first()).toContainText(text)
  }
  await expect(page.getByRole('button',{name:'确认本段'})).toHaveAttribute('aria-pressed','false')
})

test('737 手机横屏放大图标避开反馈读数、方式旋钮和横杆',async({page})=>{
  await page.setViewportSize({width:540,height:390})
  for(const [path,view] of [
    ['power/4','仪表反馈'],['radio/1','局部特写'],['code/2','局部特写'],['code/2','仪表反馈'],
    ['nav/2','局部特写'],['bar/1','周围位置'],['bar/2','局部特写']
  ]) {
    await page.goto('/companion/#737/guide/'+path)
    const step=page.locator('.guide-step[open]')
    await step.getByRole('button',{name:view}).click()
    const target=await step.locator('.target').first().boundingBox()
    const icon=await step.getByRole('button',{name:/放大图解/}).locator('svg').boundingBox()
    expect(target!.x+target!.width<=icon!.x || target!.y>=icon!.y+icon!.height,path+view).toBe(true)
  }
})
