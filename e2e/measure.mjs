import { chromium } from '@playwright/test'
import { setTimeout as wait } from 'node:timers/promises'

const browser = await chromium.launch({ channel: 'chrome' })
console.log('Chrome', browser.version())

async function run(width, height, night) {
  const page = await browser.newPage({ viewport: { width, height } })
  const tap = name => page.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
  await page.goto('http://127.0.0.1:15862/#/cockpit')
  const canvas = page.getByLabel('C172 三维座舱')
  await canvas.waitFor()
  const actual = await canvas.evaluate(el => [el.width,el.height])
  if (actual[0] !== width-400 || actual[1] !== height-118) throw Error('画布未达到目标分辨率 '+actual)
  const info = await canvas.evaluate(el => {
    const loadMs = performance.now()
    const gl = el.getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return { loadMs, gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '未知' }
  })
  console.log({ width, height, night, ...info })
  if (/swiftshader|llvmpipe|software/i.test(info.gpu)) throw Error('软件渲染不能用于性能验收')
  await page.evaluate(() => document.fonts.ready.then(() => {}))
  if (night) await tap('夜间')
  await tap('电源面板')
  await wait(700)
  await tap('回正')
  await wait(1000)
  await tap('性能测量')
  await tap('开始测量 60 秒')
  const start = performance.now()
  await wait(20000)
  await page.mouse.move(800, 360)
  await page.mouse.down({ button: 'right' })
  while (performance.now() - start < 40000) {
    const t = performance.now() - start
    await page.mouse.move(800 + 76 * Math.sin(t * Math.PI / 2000), 360 + 22 * Math.sin(t * Math.PI / 1250))
    await wait(8)
  }
  await page.mouse.up({ button: 'right' })
  const slider = page.getByRole('slider',{name:'开关与断路器'})
  for (const [i, name] of ['电源面板', '调暗', 'G1000', '中央台', '开关排', '电源面板', 'BAT', 'BAT', '调亮', '回正'].entries()) {
    if (name === '调暗' || name === '调亮') {
      await page.getByLabel('控件分区').selectOption({label:'面板调光'})
      await slider.press(name === '调暗' ? 'PageDown' : 'PageUp')
    }
    else await tap(name)
    await wait(Math.max(0, start + 42000 + i * 2000 - performance.now()))
  }
  await tap('性能测量')
  const dialog = page.getByRole('dialog')
  const result = dialog.locator('dl')
  await result.or(dialog.getByText(/已取消|重新测量/)).waitFor({ timeout: 5000 })
  if (!await result.count()) throw Error(await dialog.innerText())
  const data = await result.evaluate(el => ({ ...el.dataset }))
  console.log(await result.innerText())
  console.log(data)
  if (+data.duration < 60000 || +data.p95 > 33.3) process.exitCode = 1
  await page.close()
}

try {
  for (const [width, height] of [[1920, 1080], [2320, 1198]]) {
    for (const night of [false, true]) await run(width, height, night)
  }
} finally {
  await browser.close()
}
