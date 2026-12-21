import { test, expect } from 'vitest'
import { interrupted, summarize } from './Probe'
test('取有序样本上取整第 95 百分位，并报告长帧', () => {
  const a = summarize([...Array(95).fill(16), ...Array(5).fill(50)])
  const b = summarize([...Array(94).fill(16), ...Array(6).fill(50)])
  expect(a.p95).toBe(16)
  expect(a.max).toBe(50)
  expect(b.p95).toBe(50)
})

test('单帧停顿和休眠使测量作废，正常慢帧仍计入统计', () => {
  const frames = [...Array(620).fill(16), 50080]
  expect(summarize(frames).p95).toBe(16)
  expect(frames.some(dt => interrupted(dt, dt))).toBe(true)
  expect(interrupted(16, 50080)).toBe(true)
  expect(interrupted(180, 181)).toBe(false)
  expect(summarize([16, 180]).max).toBe(180)
})
