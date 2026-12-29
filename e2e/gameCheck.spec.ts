import { expect, test } from '@playwright/test'

test('九处对照按段打开，分清网页位置、本局输入和读数，不代为确认',async({page})=>{
  await page.setViewportSize({width:1024,height:768})
  const check=page.locator('.game-check')
  for(const [hash,marks,scope] of [
    ['3',/BOTH.*MIXTURE/,/RPM.*OIL PRES/],
    ['4',/BOTH.*MIXTURE/,/松手.*维持/],
    ['workshop/mfd-a',/BUS 2.*MFD/,/全黑.*自检/],
    ['workshop/mfd-b',/BUS 2.*MFD/,/地图.*VOLTS/],
    ['a320/guide/power',/BAT 1.*BAT 2.*EXT PWR/,/AVAIL.*ON.*ELEC/],
    ['a320/guide/apu',/APU BLEED/,/AVAIL.*供气/],
    ['a320/guide/start',/ENG MODE/,/N2.*EGT.*FF/],
    ['737/guide/power',/GRD POWER AVAILABLE/,/已亮.*GPU/],
    ['737/guide/radio',/RTP.*ACP/,/接收.*已亮.*保留/]
  ] as const) {
    await page.goto('/companion/#'+hash)
    const summary=check.locator('summary')
    await expect(summary).toHaveText('游戏里怎么对照')
    await expect(check.locator('dl')).toBeHidden()
    await summary.click()
    await expect(check.locator('dt')).toHaveText(['网页示意','游戏里找','输入方式','看结果','差异'])
    await expect(check).toContainText(marks)
    await expect(check).toContainText(scope)
    await expect(check).toContainText('控制设置')
    await expect(check).toContainText('游戏待核')
    await expect(check.getByRole('link').first()).toHaveAttribute('href',/^https:/)
    await expect(page.getByText(/已(确认|核对) 0 \//).first()).toBeVisible()
  }
  await page.goto('/companion/#3')
  await page.getByRole('button',{name:/展开详细步骤/}).click()
  const bindings=page.locator('.bindings')
  await bindings.locator('summary').click()
  await expect(bindings).toContainText(/锁定式.*传统式/)
  await expect(bindings).not.toContainText('按住拖动')
  await page.goto('/companion/#737/guide/apu')
  await expect(page.getByRole('combobox',{name:'伴学段落'})).toHaveValue('apu')
  await expect(check).toHaveCount(0)
})

test('手机大字夜读缺图时，断网重开仍可读对照和版本页码',async({page,context})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/companion/?offline=choose')
  await page.getByRole('button',{name:'A320neo',exact:true}).click()
  await page.getByRole('button',{name:'伴学工具'}).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
  await context.setOffline(true)
  await page.goto('/companion/#737/guide/radio')
  await page.reload()
  for(const name of ['夜读','大字']) await page.getByRole('button',{name}).click()
  const check=page.locator('.game-check')
  await check.locator('summary').click()
  await expect(check.getByRole('link',{name:/MMEL 7a.*PDF 138/})).toBeVisible()
  await expect(check).toContainText('ACTIVE')
  await expect(page.getByRole('button',{name:'确认本段'})).toHaveAttribute('aria-pressed','false')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0)
})
