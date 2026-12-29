import { expect, test } from '@playwright/test'

for(const [width,height] of [[390,844],[768,1024],[1024,768]]) {
  test(width+' 三档共用原步骤，展开、切档与夜读不修改确认状态',async({page})=>{
    await page.setViewportSize({width,height})
    await page.goto('/companion/#3')
    const mode=page.getByRole('combobox',{name:'阅读详略'})
    await expect(mode).toHaveValue('新手')
    const change=async(value:string)=>{
      await mode.selectOption(value)
      await expect(mode).toHaveValue(value)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
    await page.getByRole('button',{name:/展开详细步骤/}).click()
    for(const value of ['熟练','检查单','新手']) {
      await change(value)
      await expect(page.getByRole('list',{name:'本段操作步骤'}).locator('li')).toHaveCount(10)
      const overview=page.getByRole('region',{name:'本段概览'})
      for (const part of ['START','BOTH','RPM','OIL PRES']) await expect(overview).toContainText(part)
      await expect(page.getByRole('button',{name:/第 3 段，启动，未核对/})).toHaveAttribute('aria-current','step')
    }
    await change('检查单')
    await page.reload()
    await expect(mode).toHaveValue('检查单')
    await page.goto('/companion/#workshop/mfd-b')
    await page.getByRole('button',{name:'展开详细步骤'}).click()
    await change('熟练')
    await expect(page.locator('.steps')).toBeVisible()
    await expect(page.getByText('已核对 0 / 1',{exact:true})).toBeVisible()
    for(const model of ['a320','737']){
      await page.goto('/companion/#'+model+'/guide/power/2')
      const step=page.locator('.guide-step').nth(1)
      await expect(step).toHaveAttribute('open','')
      const confirm=page.getByRole('button',{name:'确认本段'})
      await confirm.click()
      await page.getByRole('button',{name:'大字'}).click()
      await page.getByRole('button',{name:'夜读'}).click()
      for(const value of ['新手','熟练','检查单']){
        await change(value)
        await expect(step).toHaveAttribute('open','')
        await expect(step.locator('dl')).toContainText('原理')
        await expect(page.getByRole('button',{name:'撤销本段确认'})).toHaveAttribute('aria-pressed','true')
      }
    }
  })
}

test('只读存储下仍能切换详略，提示偏好未保存',async({page})=>{
  await page.addInitScript(()=>{Storage.prototype.setItem=()=>{throw Error('只读')}})
  await page.goto('/companion/#4')
  await page.getByLabel('阅读详略').selectOption('检查单')
  await expect(page.getByText(/阅读详略仅本页有效/)).toBeVisible()
  await expect(page.locator('.guide')).toContainText('OIL PRES')
})
