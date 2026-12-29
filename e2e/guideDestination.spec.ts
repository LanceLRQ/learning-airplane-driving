import { expect, test } from '@playwright/test'

test('从本机控件卡按目录找到步骤，关闭分享后仍留在原卡片',async({page})=>{
  await page.goto('/#/cockpit/locate/33')
  const send=page.getByRole('button',{name:'带到游戏练'})
  await send.click({timeout:4000})
  const dialog=page.getByRole('dialog',{name:'带到游戏练'})
  await expect(dialog).toContainText('本机地址')
  await expect(dialog).toContainText('第 3 段 · 启动 → 第 7 步')
  await expect(dialog.getByRole('img')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(send).toBeVisible()
})

test('非回环地址提供二维码，链接仅含已核实的段步',async({page})=>{
  await page.route('http://companion.test/**',async route=>{
    await route.fulfill({response:await page.request.get(new URL(route.request().url()).pathname)})
  })
  await page.goto('http://companion.test/?progress=private#/cockpit/locate/33')
  await page.getByRole('button',{name:'带到游戏练'}).click({timeout:5500})
  const dialog=page.getByRole('dialog',{name:'带到游戏练'})
  await expect(dialog.getByRole('img')).toBeVisible()
  const link=dialog.getByRole('link')
  await expect(link).toHaveAttribute('href','/companion/#3/7')
  await link.click()
  await expect(page).toHaveURL('http://companion.test/companion/')
  await page.getByRole('button',{name:'伴学工具'}).click()
  await expect(page.getByRole('dialog').getByRole('link')).toHaveAttribute('href','http://companion.test/companion/#3/7')
  await page.goto('about:blank')
  await page.unrouteAll({behavior:'wait'})
})

for(const [hash,label] of [['3/7','第 7 步'],['workshop/mfd-b/step/2','第 2 步'],['a320/guide/power/3','第 3 步'],['737/guide/power/3','第 3 步']]){
  test('本机伴学工具显示目录路径 '+hash,async({page})=>{
    await page.goto('/companion/#'+hash)
    await page.getByRole('button',{name:'伴学工具'}).click()
    await expect(page.getByRole('dialog')).toContainText('→ '+label)
  })
}
