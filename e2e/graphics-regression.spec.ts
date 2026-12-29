import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { promisify } from 'node:util'
import { expect, test, type Locator } from '@playwright/test'
import reference from './cockpit-lighting.json' with {type:'json'}

// 从 Chrome 合成后的画布截图采样，兼容不保留 WebGL 绘制缓冲区的模式。
async function lighting(canvas: Locator) {
  const png = await canvas.screenshot()
  return canvas.page().evaluate(async data => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    const sample = document.createElement('canvas')
    sample.width = 64
    sample.height = 48
    const ctx = sample.getContext('2d')!
    ctx.drawImage(image, image.width * .15, image.height * .15, image.width * .70, image.height * .70, 0, 0, 64, 48)
    const pixels = ctx.getImageData(0, 0, 64, 48).data
    const shades = []
    for (let i = 0; i < pixels.length; i += 4) {
      shades.push(.2126 * pixels[i] + .7152 * pixels[i+1] + .0722 * pixels[i+2])
    }
    // 中央画面分为 6 行 8 列，每格取 8 × 8 个样点的平均亮度。
    const regions = Array.from({length:6}, () => Array<number>(8).fill(0))
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 64; x++) regions[Math.floor(y/8)][Math.floor(x/8)] += shades[y*64+x] / 64
    }
    const low = Math.min(...regions.flat()), span = Math.max(...regions.flat()) - low
    shades.sort((a, b) => a - b)
    return {
      regions: regions.map(row => row.map(value => Math.round(100 * (value-low) / (span || 1)))),
      mean: shades.reduce((a, b) => a + b, 0) / shades.length,
      spread: shades[Math.floor(.95 * shades.length)] - shades[Math.floor(.05 * shades.length)]
    }
  }, png.toString('base64'))
}

// 比较参考机位与镜像、左右各偏一格时的误差。位移只使用双方都有数据的列。
function matchesView(view: number[][], expected: number[][]) {
  function error(column: (x: number) => number) {
    let sum = 0, count = 0
    for (const [y, row] of expected.entries()) {
      for (const [x, value] of row.entries()) {
        const other = view[y][column(x)]
        if (other === undefined) continue
        sum += Math.abs(other - value)
        count++
      }
    }
    return sum / count
  }
  const aligned = error(x => x)
  return aligned < 12 && aligned < .8 * Math.min(error(x => 7-x), error(x => x-1), error(x => x+1))
}

for (const suffix of ['', '/a320', '/737']) {
  test((suffix.slice(1) || 'c172')+' 座舱具备可见细节，夜间确实变暗', async ({page}) => {
    test.setTimeout(90000)
    await page.setViewportSize({width:1280, height:800})
    await page.goto('/#/cockpit' + suffix)
    const canvas = page.locator('canvas[aria-label$="三维座舱"]')
    await expect(canvas).toBeVisible({timeout:30000})
    await expect(page.locator('.cockpit-loading')).toHaveCount(0)
    const aircraft = (suffix.slice(1) || 'c172') as keyof typeof reference
    const day = await lighting(canvas)
    expect(matchesView(day.regions, reference[aircraft].day), '日间机位分区偏离参考 '+JSON.stringify(day.regions)).toBe(true)
    expect(day.spread, '日间画面缺少明暗细节').toBeGreaterThan(20)
    await page.getByRole('button', {name:'画面设置'}).click()
    await page.getByRole('radio', {name:'夜间'}).check()
    await page.keyboard.press('Escape')
    await expect(async () => {
      const night = await lighting(canvas)
      expect(matchesView(night.regions, reference[aircraft].night), '夜间机位分区偏离参考 '+JSON.stringify(night.regions)).toBe(true)
      expect(night.spread, '夜间画面缺少明暗细节').toBeGreaterThan(6)
      expect(night.mean, '夜间画面应比同一机位的日间更暗').toBeLessThan(day.mean * .9)
    }).toPass({timeout:15000})
  })
}

test('六组机位参考拒绝其他机型或光照、镜像和横移一格', () => {
  const views = Object.values(reference).flatMap(settings => Object.values(settings))
  for (const view of views) {
    for (const other of views) expect(matchesView(other, view)).toBe(other === view)
    expect(matchesView(view.map(row => [...row].reverse()), view)).toBe(false)
    expect(matchesView(view.map(row => [row[0], ...row.slice(0,-1)]), view)).toBe(false)
    expect(matchesView(view.map(row => [...row.slice(1), row[7]]), view)).toBe(false)
  }
})

test('生产快检覆盖首页、三机冷暖与换机、伴学断网重开', async ({baseURL}, info) => {
  test.setTimeout(10 * 60 * 1000)
  const screenshot = process.env.CI ? info.outputPath('baseline-failure.png') : undefined
  try {
    const {stderr} = await promisify(execFile)(process.execPath, [
      'e2e/measure-baseline.mjs', '--url', baseURL!, '--quick', '--check', '--output', info.outputPath('baseline.json')
    ], {env:{...process.env, BASELINE_FAILURE_SCREENSHOT:screenshot}})
    process.stdout.write(stderr)
  } catch (error) {
    if (screenshot && existsSync(screenshot)) {
      await info.attach('baseline-failure', {body:readFileSync(screenshot), contentType:'image/png'})
    }
    throw error
  }
})
