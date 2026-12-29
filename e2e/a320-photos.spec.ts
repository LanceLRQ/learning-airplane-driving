import { expect, test } from '@playwright/test'

test('空客从右发启动深链查词返回，再断网对照供气、双发、改航和接管',async({page,context})=>{
  await page.setViewportSize({width:820,height:1080})
  await page.goto('/companion/#a320/guide/start/2')
  const step=page.locator('.guide-step[open]')
  const image=step.getByRole('img')
  await expect(image).toBeVisible()
  await expect(step.getByRole('button',{name:'仪表反馈'})).toBeVisible()
  await step.getByRole('link').click()
  await page.getByRole('button',{name:'回到本步'}).click()
  await expect(image).toHaveAttribute('src','/companion/air-a320-ign.webp')
  await page.getByRole('button',{name:'伴学工具'}).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
  await page.keyboard.press('Escape')
  await context.setOffline(true)
  for(const [path,file,text] of [
    ['start/2','first','右列'],
    ['start/3','engines','左列'],
    ['apu/4','air','35'],
    ['plan/2','erased','CEDAR1'],
    ['plan/3','route','RIVER'],
    ['handover/2','hand','1 FD 2'],
    ['handover/3','disc','- FD 2']
  ]) {
    await page.goto('/companion/#a320/guide/'+path)
    await step.getByRole('button',{name:'仪表反馈'}).click()
    await expect(image).toHaveAttribute('src','/companion/air-a320-'+file+'.webp')
    await expect(image).toHaveJSProperty('naturalWidth',1520)
    await expect(step.locator('figcaption').first()).toContainText(text)
  }
  await expect(page.getByRole('button',{name:'确认本段'})).toHaveAttribute('aria-pressed','false')
})

test('手机位置图中放大按钮不遮住 FCU 右侧旋钮',async({page})=>{
  await page.setViewportSize({width:320,height:680})
  for(const path of ['profile/1','level/2']) {
    await page.goto('/companion/#a320/guide/'+path)
    const step=page.locator('.guide-step[open]')
    await step.getByRole('button',{name:'周围位置'}).click()
    const target=await step.locator('.target').first().boundingBox()
    const icon=await step.getByRole('button',{name:/放大图解/}).locator('svg').boundingBox()
    expect(target!.x+target!.width<=icon!.x || target!.y>=icon!.y+icon!.height).toBe(true)
  }
})
