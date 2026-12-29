import test from 'node:test'
import assert from 'node:assert/strict'
import { checkRecoveredScene, checkResourceBudget, configFrom, summarize } from '../e2e/measure-baseline.mjs'

test('快检覆盖完整工作负载，参数覆盖快检，常规档有重复样本和驻留', () => {
  const quick = configFrom(['--samples', '2', '--quick', '--url', 'http://127.0.0.1:15868/'])
  assert.equal(configFrom(['--check']).check, true)
  assert.equal(quick.check, false)
  assert.equal(quick.samples, 2)
  assert.equal(quick.cycles, 1)
  assert.equal(quick.url, 'http://127.0.0.1:15868')
  const full = configFrom([])
  assert.ok(full.samples >= 3 && full.cycles >= 3 && full.dwellSeconds >= 10)
})

test('缓存对照需显式启用，可与快检、资源检查和重复采样组合', () => {
  assert.equal(configFrom([]).cache, false)
  assert.equal(configFrom(['--quick','--check']).cache, false)
  const config = configFrom(['--cache','--quick','--check','--samples','2'])
  assert.equal(config.cache, true)
  assert.equal(config.check, true)
  assert.equal(config.samples, 2)
  assert.equal(config.cycles, 1)
})

test('拒绝不完整和无效参数，拒绝非本机预览', () => {
  for (const args of [['--samples','0'],['--cycles','1.5'],['--dwell-seconds','-1'],['--output'],['--typo'],['--url','https://example.org'],['--url','http://127.0.0.1:15868/companion/']]) {
    assert.throws(() => configFrom(args))
  }
})

test('同场景跨轮汇总，中位数取中间两项均值，P95 取最近秩', () => {
  const samples = [20, 1, 10, 9].map(readyMs => ({scenario:'home',readyMs}))
  samples.push({scenario:'a320.warm',readyMs:3})
  const stats=summarize(samples)
  assert.deepEqual(stats.home, {count:4,min:1,median:9.5,p95:20,max:20})
  assert.deepEqual(stats['a320.warm'], {count:1,min:3,median:3,p95:3,max:3})
})

test('资源断言拒绝首页加载三维、跨机预取与重复下载', () => {
  const model = {path:'/c172/cockpit.glb',encodedBytes:18_103_900}, sky = {path:'/scenery/airfield.hdr',encodedBytes:4_637_741}
  const check = (scenario, modelAndEnvironment, scriptBytes = 400_000) => checkResourceBudget({scenario, modelAndEnvironment, scriptBytes})
  check('home', [])
  assert.throws(() => check('home', [], 512 * 1024 + 1), /512 KiB/)
  check('c172.cold', [sky, model])
  const next = {path:'/a320/cockpit.glb',encodedBytes:27_068_748}
  const change = (round, resources) => checkResourceBudget({
    scenario:'switch.c172.a320',round,modelAndEnvironment:resources
  })
  change(1,[next])
  change(2,[])
  assert.throws(() => change(1,[next,sky]), /switch/)
  assert.throws(() => change(2,[next]), /switch/)
  check('switch.737.c172', [])
  check('c172.reload', [{...sky,transferBytes:300}, {...model,transferBytes:0}])
  assert.throws(() => check('c172.disk.warm', [sky, {...model,transferBytes:0,encodedBytes:21*1024**2}]), /20 MiB/)
  assert.throws(() => check('a320.cold', [sky, {path:'/a320/cockpit.glb',encodedBytes:2**30}]), /模型体积/)
  assert.throws(() => check('c172.warm', [{...sky,encodedBytes:7*1024**2}, model]), /环境贴图体积/)
  assert.throws(() => check('home', [model]), /home/)
  assert.throws(() => check('c172.warm', [sky, model, model]), /c172.warm/)
  assert.throws(() => check('c172.cold', [sky, {path:'/737/cockpit.glb'}]), /c172.cold/)
})

test('同机回收关卡拒绝第二个活动渲染器及累积的几何体或纹理', () => {
  const active = {attached:true, lost:false, geometries:15, textures:4}
  const scene = (...renderers) => ({canvases:1, renderers})
  const before = scene(active)
  checkRecoveredScene(before, scene(active, {...active, attached:false, lost:true}))
  for (const renderers of [
    [active, {...active, attached:false}], [active, active], [],
    [{...active, geometries:16}], [{...active, textures:5}]
  ]) assert.throws(() => checkRecoveredScene(before, scene(...renderers)))
})
