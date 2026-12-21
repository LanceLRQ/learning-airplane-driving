import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { panel, light } from './panel'

test('保留机械档位，断电熄灯，ALT 单独不能点亮试件', () => {
  const a = createActor(panel, { input: undefined }).start()
  a.send({ type: 'ALT' })
  a.send({ type: 'DIM', value: 0.4 })
  expect(light(a.getSnapshot().context)).toBe(0)
  a.send({ type: 'BAT' })
  expect(light(a.getSnapshot().context)).toBe(0.4)
  a.send({ type: 'BAT' })
  expect(a.getSnapshot().context).toEqual({ bat: false, alt: true, dim: 0.4 })
  expect(light(a.getSnapshot().context)).toBe(0)
  a.stop()
})

test('展示模式直接给屏幕供电，亮度只在有效行程内变化', () => {
  const preview = createActor(panel, { input: 'preview' }).start()
  expect(light(preview.getSnapshot().context)).toBe(.7)
  for (const [value, expected] of [[1.3, 1], [-.1, 0]]) {
    preview.send({ type: 'DIM', value })
    expect(light(preview.getSnapshot().context)).toBe(expected)
  }
  preview.stop()
})
