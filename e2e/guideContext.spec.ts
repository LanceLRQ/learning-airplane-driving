import { expect, test, type Page } from '@playwright/test'

async function card(page:Page,name:string,href='/companion/') {
  await page.getByRole('button',{name:'查找控件'}).click()
  const search=page.getByRole('dialog',{name:'查找控件'})
  await search.getByRole('searchbox').fill(name)
  await search.getByTitle(name,{exact:true}).click()
  const selected=page.locator('.selected')
  await expect(selected.locator('h2')).toHaveText(name)
  await selected.getByRole('button',{name:'带到游戏练'}).click()
  const dialog=page.getByRole('dialog',{name:'带到游戏练'})
  await expect(dialog.getByRole('link')).toHaveAttribute('href',href)
  await page.keyboard.press('Escape')
  if(href==='/companion/') await expect(selected.locator('.practice-link')).toHaveCount(0)
}

for(const [scene,...names] of [
  ['nearest','通信待用频率','最近机场','飞行管理旋钮','确认'],
  ['nearest-alt','通信换频','监听第一台','清除'],
  ['map','右屏确认','通信换频'],
  ['map-alt','二号发话台','右屏飞行管理旋钮','右屏频率栏'],
  ['com2-alt','通信待用频率','通信换频'],
  ['com1','通信换频'],
  ['com1-alt','通信换频'],
  ['transmit','二号发话台','左座通话键'],
  ['monitor','二号发话台','通信待用频率','通信换频']
]) test(scene+' 查卡不带到相反任务',async({page})=>{
  await page.goto('/#/cockpit/practice/'+scene)
  await expect(page.getByLabel('地面练习')).toHaveValue(scene)
  for(const name of names) await card(page,name)
  if(scene==='nearest') await card(page,'点火钥匙','/companion/#3/7')
})

test('右屏启动时 ENT 仍可查自检确认，常规 COM2 手调保留综合步骤',async({page})=>{
  await page.goto('/#/cockpit/practice/map-start')
  await card(page,'通信换频')
  await card(page,'右屏确认','/companion/#workshop/mfd-b/step/3')
  await page.getByLabel('地面练习').selectOption('com2')
  await card(page,'通信待用频率','/companion/#workshop/turnaround/setup/step/1')
  await expect(page.locator('.selected .practice-link')).toHaveCount(0)
})

test('通电查监听第一台可看通信 B 卷，不引到锁定监听的 MIC 1 练习',async({page})=>{
  await page.goto('/#/cockpit')
  await card(page,'监听第一台','/companion/#workshop/radio-b/step/3')
  await expect(page.locator('.selected .practice-link')).toHaveCount(0)
  await card(page,'监听第二台','/companion/#workshop/turnaround/setup/step/3')
  await expect(page.locator('.selected .practice-link')).toHaveAttribute('href','#/cockpit/practice/monitor')
})

test('从旧校表 B 错项定位备用表后不发 29.96 的准备段',async({page})=>{
  await page.goto('/#/cockpit/locate/'+encodeURIComponent('备用高度表')+'?paper=altB')
  const selected=page.locator('.selected')
  await selected.getByRole('button',{name:'带到游戏练'}).click()
  await expect(page.getByRole('dialog',{name:'带到游戏练'}).getByRole('link')).toHaveAttribute('href','/companion/')
  await expect(selected.locator('.practice-link')).toHaveCount(0)
})
