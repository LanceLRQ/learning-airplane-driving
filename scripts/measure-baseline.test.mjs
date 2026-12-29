import test from 'node:test'
import assert from 'node:assert/strict'
import { configFrom, summarize } from '../e2e/measure-baseline.mjs'

test('快检覆盖完整工作负载，参数覆盖快检，常规档有重复样本和驻留', () => {
  const quick = configFrom(['--samples', '2', '--quick', '--url', 'http://127.0.0.1:15868/'])
  assert.equal(quick.samples, 2)
  assert.equal(quick.cycles, 1)
  assert.equal(quick.url, 'http://127.0.0.1:15868')
  const full = configFrom([])
  assert.ok(full.samples >= 3 && full.cycles >= 3 && full.dwellSeconds >= 10)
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
