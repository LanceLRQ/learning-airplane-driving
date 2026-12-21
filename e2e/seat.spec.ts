import { test, expect, type Page } from '@playwright/test'

async function cockpit(page: Page) {
  await page.goto('/')
  await expect(page.getByLabel('左座模型')).toBeVisible()
  return (name: string) => page.getByRole('button', { name, exact: true }).click()
}

test('上电、断电，换光与转头不拨动开关', async ({ page }) => {
  const tap = await cockpit(page)
  const bat = page.getByRole('button', { name: 'BAT' })
  await tap('BAT')
  await expect(page.getByText('已断电')).toBeVisible()
  await expect(page.getByText('背光 0% · 旋钮 70%')).toBeVisible()
  await tap('夜间')
  await tap('G1000')
  await tap('1080')
  await expect(bat).toHaveAttribute('aria-pressed', 'false')
  await tap('电源面板')
  await expect(page.getByLabel('视野定位图，点击回正')).toBeVisible()
  await tap('回正')
  await expect(page.getByLabel('视野定位图，点击回正')).toHaveCount(0)
  await tap('BAT')
  await expect(page.getByText('电池供电', { exact: true })).toBeVisible()
  await tap('隐藏驾驶盘')
  await tap('显示驾驶盘')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('夜间的实际屏幕在断电后不显示转速样例，重新供电能看到不同读数', async ({ page }) => {
  const tap = await cockpit(page)
  await tap('夜间')
  await tap('G1000')
  const display = page.getByLabel('左座模型')
  const snapshot = () => display.screenshot({ animations: 'disabled' })
  const zero = await snapshot()
  await tap('BAT')
  const dark = await snapshot()
  expect(dark.equals(zero)).toBe(false)
  await tap('1080')
  expect((await snapshot()).equals(dark)).toBe(true)
  await tap('BAT')
  const running = await snapshot()
  expect(running.equals(dark)).toBe(false)
  expect(running.equals(zero)).toBe(false)
})

test('从真实模型拾取两个相邻半片，按住空格和右键时只移动镜头', async ({ page }) => {
  // 此窗口下画布 1600 × 900，坐标来自电源面板预设的三角形投影。
  await page.setViewportSize({ width: 2000, height: 1018 })
  const tap = await cockpit(page)
  await tap('电源面板')
  const canvas = page.getByLabel('左座模型')
  const bat = page.getByRole('button', { name: 'BAT' })
  const alt = page.getByRole('button', { name: 'ALT', exact: true })
  await canvas.click({ position: { x: 816, y: 350 } })
  await expect(bat).toHaveAttribute('aria-pressed', 'false')
  await canvas.click({ position: { x: 790, y: 350 } })
  await expect(alt).toHaveAttribute('aria-pressed', 'true')
  const area = (await canvas.boundingBox())!
  const row = area.y + 350
  await page.mouse.move(area.x + 801, row)
  await page.mouse.down()
  await page.mouse.move(area.x + 803, row)
  await page.mouse.up()
  await expect(bat).toHaveAttribute('aria-pressed', 'false')
  await expect(alt).toHaveAttribute('aria-pressed', 'true')
  for (const button of ['left','right'] as const) {
    await tap('电源面板')
    await page.getByLabel('左座视区').focus()
    if (button === 'left') await page.keyboard.down('Space')
    await page.mouse.move(area.x + 816, row)
    await page.mouse.down({ button })
    await page.mouse.move(area.x + 856, row, { steps: 4 })
    await page.mouse.up({ button })
    await page.keyboard.up('Space')
    await expect(bat).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByRole('button', { name: '电源面板' })).toHaveAttribute('aria-pressed', 'false')
  }
  await bat.press('Space')
  await expect(bat).toHaveAttribute('aria-pressed', 'true')
})

test('旋钮跨网格拖动只调光，航电两半片和灯光可单独拨动', async ({ page }) => {
  await page.setViewportSize({ width: 2000, height: 1018 })
  const tap = await cockpit(page)
  await tap('电源面板')
  const canvas = page.getByLabel('左座模型')
  const area = (await canvas.boundingBox())!
  await page.mouse.move(area.x + 786, area.y + 543)
  await page.mouse.down()
  await page.mouse.move(area.x + 786, area.y + 343, { steps: 10 })
  await page.mouse.up()
  await expect(page.getByRole('slider')).toHaveValue('1')
  await expect(page.getByRole('button', { name: 'ALT', exact: true })).toHaveAttribute('aria-pressed', 'false')
  for (const [x, y, name] of [
    [901, 359, '航电总线 1 ON'], [930, 362, '航电总线 2 ON'],
    [1000, 542, '防撞信标灯 ON'], [1001, 513, '防撞信标灯 OFF']
  ] as const) {
    await canvas.click({ position: { x, y } })
    await expect(page.getByText(name)).toBeVisible()
  }
})

test('驾驶盘遮挡点火钥匙，隐藏后可用，松手退回 BOTH', async ({ page }) => {
  await page.setViewportSize({ width: 2000, height: 1018 })
  const tap = await cockpit(page)
  await tap('电源面板')
  const canvas = page.getByLabel('左座模型')
  const position = { x: 800, y: 857 }
  await canvas.click({ position })
  await expect(page.getByText(/点火钥匙/)).toHaveCount(0)
  await tap('隐藏驾驶盘')
  for (const name of ['R', 'L', 'BOTH']) {
    await canvas.click({ position })
    await expect(page.getByText('点火钥匙 ' + name)).toBeVisible()
  }
  await page.mouse.down()
  await expect(page.getByText('点火钥匙 START')).toBeVisible()
  await page.mouse.move(100, 200)
  await page.mouse.up()
  await expect(page.getByText('点火钥匙 BOTH')).toBeVisible()
  await canvas.click({ position, modifiers: ['Shift'] })
  await expect(page.getByText('点火钥匙 L')).toBeVisible()
})

test('测量中切换光照会使本轮作废', async ({ page }) => {
  const tap = await cockpit(page)
  await tap('性能测量')
  await tap('开始测量 60 秒')
  await tap('夜间')
  await tap('性能测量')
  await expect(page.getByRole('dialog')).toContainText('分辨率或光照已改变')
})

for (const [url, asset] of [['**/left-seat.glb', '座舱模型'], ['**/airfield.hdr', '环境贴图']]) {
  test(asset + '缺失时给出具体原因，恢复后重新加载', async ({ page }) => {
    await page.route(url, route => route.abort())
    await page.goto('/')
    await expect(page.getByRole('alert')).toContainText('无法加载' + asset)
    await page.unroute(url)
    await page.getByRole('button', { name: '重试' }).click()
    await expect(page.getByLabel('左座模型')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  })
}
