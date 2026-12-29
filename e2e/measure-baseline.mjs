import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import os from 'node:os'
import { setTimeout as wait } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { chromium } from '@playwright/test'

const aircraft = {
  c172: {hash: '#/cockpit', label: 'C172 三维座舱'},
  a320: {hash: '#/cockpit/a320', label: 'A320neo 三维座舱'},
  '737': {hash: '#/cockpit/737', label: '737 MAX 8 三维座舱'}
}
const order = ['c172', 'a320', '737']
const desktop = {width: 1920, height: 1080}
const regressionDesktop = {width: 1280, height: 800}
const tablet = {width: 1024, height: 768}

export function configFrom(args) {
  const {values} = parseArgs({args, options: {
    quick: {type: 'boolean'}, check: {type: 'boolean'}, url: {type: 'string', default: 'http://127.0.0.1:15862'},
    samples: {type: 'string'}, cycles: {type: 'string'}, 'dwell-seconds': {type: 'string'},
    cache: {type: 'boolean'}, output: {type: 'string'}
  }})
  const url = new URL(values.url)
  assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname) && url.protocol === 'http:' &&
    url.href === url.origin + '/', '请提供本机 HTTP 生产预览根地址')
  const quick = values.quick ?? false
  const config = {url: url.origin, quick, check: values.check ?? false, samples: Number(values.samples ?? (quick ? 1 : 3)),
    cycles: Number(values.cycles ?? (quick ? 1 : 3)), dwellSeconds: Number(values['dwell-seconds'] ?? (quick ? 1 : 10)),
    cache: values.cache ?? false, output: values.output ?? null}
  for (const n of [config.samples, config.cycles, config.dwellSeconds]) {
    assert.ok(Number.isSafeInteger(n) && n > 0, '样本数、轮换圈数、驻留秒数必须为正整数')
  }
  return config
}

export function summarize(samples) {
  const groups = Object.groupBy(samples, sample => sample.scenario)
  return Object.fromEntries(Object.entries(groups).map(([scenario, rows]) => {
    const v = rows.map(row => row.readyMs).sort((a,b) => a-b)
    const n = v.length
    return [scenario, {count: n, min: v[0], median: (v[Math.floor((n-1)/2)] + v[Math.floor(n/2)]) / 2,
      p95: v[Math.ceil(.95*n)-1], max: v[n-1]}]
  }))
}

export function checkResourceBudget({scenario, round, modelAndEnvironment, scriptBytes}) {
  const [kind,,target] = scenario.split('.')
  const plane = kind === 'switch' ? target : kind
  if (plane === 'home') {
    assert.ok(scriptBytes > 0 && scriptBytes <= 512 * 1024,
      'home 首屏 JS 解码体积超过 512 KiB 或无法读取：'+scriptBytes)
  }
  const model = '/'+plane+'/cockpit.glb'
  // 同一页先载入 C172。首圈只缺两架客机，HDR 和已进过的座舱不应再次请求。
  const expected = kind === 'switch' ? (round === 1 && plane !== 'c172' ? [model] : [])
    : plane === 'home' ? [] : [model, '/scenery/airfield.hdr']
  assert.deepEqual(modelAndEnvironment.map(resource => resource.path).sort(), expected.sort(),
    scenario+' 的模型或环境请求与入口不符')
  for (const {path, encodedBytes} of modelAndEnvironment) {
    const sky = path.endsWith('.hdr')
    const limit = sky ? 6 : plane === 'c172' ? 20 : 30
    assert.ok(encodedBytes > 0 && encodedBytes <= limit * 1024 ** 2,
      scenario+' 的'+(sky ? '环境贴图' : '模型')+'体积超过 '+limit+' MiB 或无法读取：'+encodedBytes)
  }
}

export function checkRecoveredScene(before, after) {
  const [first, last] = [before, after].map(scene => {
    const live = scene.renderers.filter(renderer => !renderer.lost)
    assert.equal(scene.canvases, 1, '显式 GC 后仍应只有一个座舱画布')
    assert.equal(live.length, 1, '显式 GC 后应只保留当前 WebGL 上下文')
    assert.ok(live[0].attached && live[0].geometries > 0, '当前渲染器应连接座舱画布并含有模型')
    return live[0]
  })
  for (const resource of ['geometries', 'textures']) {
    assert.ok(last[resource] <= first[resource], '回到同一 C172 后 '+resource+' 增长：'+first[resource]+' → '+last[resource])
  }
}

async function pageStats(page) {
  return page.evaluate(() => {
    const resources = performance.getEntriesByType('resource')
    const loaded = resources.filter(entry => /\.(glb|gltf|hdr|exr|ktx2)(?:$|\?)/i.test(entry.name))
    const nav = performance.getEntriesByType('navigation')[0]
    return {viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
      navigation: {domContentLoadedMs: nav.domContentLoadedEventEnd, responseEndMs: nav.responseEnd},
      firstContentfulPaintMs: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
      resourceCount: resources.length, transferBytes: resources.reduce((n, entry) => n + entry.transferSize, 0),
      scriptBytes: resources.filter(r => /\.m?js(?:$|\?)/.test(r.name)).reduce((sum, r) => sum+r.decodedBodySize, 0),
      modelAndEnvironment: loaded.map(r => ({path: new URL(r.name).pathname, durationMs: r.duration,
        transferBytes: r.transferSize, encodedBytes: r.encodedBodySize}))}
  })
}

async function operate(page, plane) {
  const canvas = page.getByLabel(aircraft[plane].label, {exact: true})
  await canvas.waitFor()
  if (plane === 'c172') {
    await page.getByRole('button', {name: 'BAT', exact: true}).click()
    await page.getByText('已断电', {exact: true}).waitFor()
  } else {
    await canvas.press(']')
    await canvas.press('Enter')
    await page.getByText('操作记录 · 1', {exact: true}).waitFor()
  }
  return canvas.evaluate(el => {
    const endMs = performance.now()
    const gl = el.getContext('webgl2')
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null
    return {endMs, gpu, buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      canvasCss: [el.clientWidth, el.clientHeight]}
  })
}

async function companion(page, photos) {
  await page.getByRole('button', {name: '伴学工具'}).click()
  await page.getByText('本任务可离线阅读', {exact: true}).waitFor({timeout: 120000})
  const readyMs = await page.evaluate(() => performance.now())
  const cached = await page.evaluate(async () => {
    const paths = new Set()
    for (const cacheName of await caches.keys()) {
      for (const request of await (await caches.open(cacheName)).keys()) {
        const url = new URL(request.url)
        if (url.origin === location.origin) paths.add(url.pathname)
      }
    }
    return [...paths]
  })
  const missing = photos.filter(photo => !cached.includes('/companion/'+photo))
  assert.deepEqual(missing, [], '全量离线包含缺失图解')
  await page.context().setOffline(true)
  await page.reload({waitUntil: 'domcontentloaded'})
  await page.getByRole('button', {name: '伴学工具'}).click()
  await page.getByText('本任务可离线阅读', {exact: true}).waitFor()
  return {readyMs, cachedPaths: cached.length, companionPhotos: photos.length, offlineReload: true}
}

async function soak(browser, config, record, viewport, setStage) {
  const context = await browser.newContext({viewport, deviceScaleFactor: 1})
  // 弱引用允许旧 renderer 正常回收，探针只在换机这一个页面安装。
  await context.addInitScript(() => {
    const renderers = []
    window.__THREE_DEVTOOLS__ = new EventTarget()
    window.__THREE_DEVTOOLS__.addEventListener('observe', event => {
      if (event.detail.isWebGLRenderer) renderers.push(new WeakRef(event.detail))
    })
    window.readRenderers = () => renderers.flatMap(ref => {
      const r = ref.deref()
      return r ? [{attached: r.domElement.isConnected, lost: r.getContext().isContextLost(),
        geometries: r.info.memory.geometries, textures: r.info.memory.textures, programs: r.info.programs?.length ?? 0}] : []
    })
  })
  context.setDefaultTimeout(config.check ? 90000 : 30000)
  const page = await context.newPage()
  page.on('dialog', dialog => dialog.type() === 'confirm' ? dialog.accept() : dialog.dismiss())
  const session = await context.newCDPSession(page)
  const snapshots = []
  const mark = performance.now()
  async function snapshot(plane, phase, cycle) {
    const [heap, dom, scene] = await Promise.all([session.send('Runtime.getHeapUsage'),
      session.send('Memory.getDOMCounters'), page.evaluate(() => ({
        canvases: document.querySelectorAll('canvas').length, renderers: window.readRenderers()
      }))])
    if (config.check) assert.equal(scene.canvases, 1, plane+' 换机后应只有当前座舱画布')
    assert.ok(scene.renderers.some(r => r.attached && !r.lost && r.geometries > 0), '未观测到当前三维场景')
    snapshots.push({plane, phase, cycle, elapsedMs: Math.round(performance.now()-mark),
      jsHeapUsedBytes: heap.usedSize, jsHeapTotalBytes: heap.totalSize,
      backingStorageBytes: heap.backingStorageSize ?? null, ...dom, ...scene})
  }
  await page.goto(config.url+'/'+aircraft.c172.hash, {waitUntil:'commit'})
  await operate(page, 'c172')
  await session.send('HeapProfiler.collectGarbage')
  await snapshot('c172', 'postGC', 0)
  let from = 'c172'
  for (let cycle = 1; cycle <= config.cycles; cycle++) {
    for (const plane of ['a320','737','c172']) {
      const scenario = 'switch.'+from+'.'+plane
      setStage(scenario)
      const startMs = await page.evaluate(hash => {
        performance.clearResourceTimings()
        const start = performance.now()
        location.hash = hash
        return start
      }, aircraft[plane].hash)
      const {endMs, ...scene} = await operate(page, plane)
      const {modelAndEnvironment, resourceCount, transferBytes} = await pageStats(page)
      record({scenario, round: cycle, readyMs: endMs-startMs, ...scene,
        resourceCount, transferBytes, modelAndEnvironment})
      await snapshot(plane, 'arrival', cycle)
      await wait(config.dwellSeconds * 1000)
      await snapshot(plane, 'dwell', cycle)
      from = plane
    }
  }
  setStage('switch.recovery')
  await session.send('HeapProfiler.collectGarbage')
  await snapshot('c172', 'postGC', config.cycles)
  if (config.check) checkRecoveredScene(snapshots[0], snapshots.at(-1))
  await context.close()
  return snapshots
}

async function run(config) {
  // 核对预览来源。随后用新上下文测冷启动，避免预检替浏览器预热。
  const manifest = await readFile('dist/.vite/manifest.json')
  const sw = await readFile('dist/companion/sw.js')
  for (const [path, bytes] of [['/.vite/manifest.json', manifest], ['/companion/sw.js', sw]]) {
    const response = await fetch(config.url+path)
    assert.ok(response.ok && Buffer.from(await response.arrayBuffer()).equals(bytes), '预览与本地 dist 不一致 '+path)
  }
  const photos = (await readdir('dist/companion')).filter(name => name.endsWith('.webp'))
  assert.ok(photos.length > 0, '缺少生产版伴学图解')
  const digest = bytes => createHash('sha256').update(bytes).digest('hex')
  const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim()
  // 生产快检在独立子进程中运行，父测试无法在浏览器关闭后补拍。
  const screenshot = process.env.BASELINE_FAILURE_SCREENSHOT
  const capture = async context => {
    const page = context?.pages().at(-1)
    if (screenshot && page) await page.screenshot({path:screenshot, timeout:5000})
      .catch(() => console.error('未能截取失败页面'))
  }
  let stage
  const browser = await chromium.launch({channel:'chrome'})
  try {
    const samples = []
    const record = row => {
      assert.ok(Number.isFinite(row.readyMs) && row.readyMs > 0)
      if (config.check && row.modelAndEnvironment) checkResourceBudget(row)
      samples.push(row)
      const sizes = config.cache && row.modelAndEnvironment
        ? row.modelAndEnvironment.map(r => r.path+' '+r.transferBytes+'/'+r.encodedBytes+' B') : []
      console.error(row.scenario, '#'+row.round, Math.round(row.readyMs)+' ms', ...sizes)
    }
    const viewport = config.check ? regressionDesktop : desktop
    async function cockpit(plane, round, disk = false) {
      const context = disk
        ? await chromium.launchPersistentContext('', {channel:'chrome', viewport, deviceScaleFactor:1})
        : await browser.newContext({viewport, deviceScaleFactor:1})
      try {
        context.setDefaultTimeout(config.check ? 90000 : 30000)
        const measure = async (page, phase) => {
          const {endMs, ...scene} = await operate(page, plane)
          const scenario = plane + (disk ? '.disk.' : '.') + phase
          record({scenario,round,readyMs:endMs,...scene,...await pageStats(page)})
        }
        for (const path of ['cold','warm']) {
          stage = plane+'.'+path
          const page = await context.newPage()
          await page.goto(config.url+'/'+aircraft[plane].hash, {waitUntil:'commit'})
          await measure(page, path)
          if (config.cache && path === 'cold') {
            await page.reload({waitUntil:'commit'})
            await measure(page, 'reload')
          }
          await page.close()
        }
      } catch (error) {
        await capture(context)
        throw error
      } finally {
        await context.close()
      }
    }
    const cpu = os.cpus()
    const environment = {date: new Date().toISOString(), platform: os.platform(), osRelease: os.release(),
      arch: os.arch(), cpu: cpu[0]?.model, logicalCores: cpu.length, ramBytes: os.totalmem(),
      node: process.version, chrome: browser.version(), headless: true, desktop: viewport, tablet,
      deviceScaleFactor: 1, network: 'loopback', networkThrottling: false, cpuThrottling: false,
      gitHead: git('rev-parse','HEAD'), trackedChanges: Boolean(git('status','--porcelain','--untracked-files=no')),
      manifestSHA256: digest(manifest), workerSHA256: digest(sw)}
    for (let round=1; round<=config.samples; round++) {
      stage = 'home'
      const home = await browser.newPage({viewport, deviceScaleFactor: 1})
      home.setDefaultTimeout(30000)
      await home.goto(config.url, {waitUntil:'commit'})
      await home.getByRole('button', {name:'学习记录',exact:true}).click()
      await home.getByRole('dialog',{name:'学习记录'}).waitFor()
      const homeMs = await home.evaluate(() => performance.now())
      // Chrome 可能在操作已响应后才发布首帧的 Paint Timing 条目。
      await home.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0)
      record({scenario:'home',round,readyMs:homeMs,...await pageStats(home)})
      await home.close()
      for (const plane of order) {
        await cockpit(plane, round)
        if (config.cache) await cockpit(plane, round, true)
      }
      stage = 'companion.fullOffline'
      const page = await browser.newPage({viewport:tablet, deviceScaleFactor:1, hasTouch:true})
      page.setDefaultTimeout(30000)
      await page.goto(config.url+'/companion/', {waitUntil:'commit'})
      record({scenario:'companion.fullOffline',round,...await companion(page, photos)})
      await page.close()
    }
    stage = 'switch.start'
    const snapshots = await soak(browser, config, record, viewport, name => { stage = name })
    stage = undefined
    const report = {schemaVersion:1,config,environment,samples,summary:summarize(samples),soak:snapshots}
    const json = JSON.stringify(report, null, 2)+'\n'
    if (config.output) await writeFile(config.output,json)
    else process.stdout.write(json)
  } catch (error) {
    if (screenshot && stage) console.error('baseline-failure', stage)
    await capture(browser.contexts().at(-1))
    throw error
  } finally {
    await browser.close()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run(configFrom(process.argv.slice(2)))
