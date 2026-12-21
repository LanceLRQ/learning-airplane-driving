import { expect, test } from 'vitest'
import { eye, rest, turn, verticalFov, views } from './Seat'

test('驾驶位放宽视野，三个近看预设保持原构图', () => {
  expect(views.home).toEqual({ yaw: -0.01, pitch: -0.269, lean: 0 })
  expect(verticalFov(rest)).toBe(50)
  expect(views.power).toEqual({ yaw: 0.32, pitch: -0.29, lean: 1, offsetX: -0.065 })
  expect(views.display).toEqual({ yaw: 0, pitch: -0.065, lean: 1 })
  expect(views.lower).toEqual({ yaw: 0.21, pitch: -0.41, lean: 1 })
  for (const pose of [views.power, views.display, views.lower]) {
    expect(verticalFov(pose)).toBe(32)
    expect(turn(pose, 0, 0)).toEqual(pose)
  }
})

test('转头不公转，俯身有限位，回正不累积误差', () => {
  expect(eye({ ...rest, yaw: 0.4 })).toEqual(eye(rest))
  expect(eye({ ...rest, lean: 5 })).toEqual([0, -0.07, -0.16])
  expect(eye(rest)).toEqual([0, 0, 0])
})

test('前倾和下探同步，后退最多回到左座眼点', () => {
  expect(eye({ ...rest, lean: 0.5 })).toEqual([0, -0.035, -0.08])
  expect(eye({ ...rest, lean: -1 })).toEqual(eye(rest))
})

test('靠近开关排向左探身，转头保持眼点，后退回到原位', () => {
  expect(eye(views.power)).toEqual([-0.065, -0.07, -0.16])
  expect(eye(turn(views.power, 80, -50))).toEqual(eye(views.power))
  expect(eye({ ...views.power, lean: 0 })).toEqual(eye(rest))
  expect(eye(views.display)).toEqual([0, -0.07, -0.16])
})

test('右下拖动向右向下看，转头受限且保留俯身位置', () => {
  const pose = { ...rest, lean: 0.6 }
  expect(turn(pose, 10, 20)).toEqual({ ...pose, yaw: rest.yaw - 0.03, pitch: rest.pitch - 0.06 })
  expect(turn(pose, 1000, 1000)).toEqual({ ...pose, yaw: -0.24, pitch: -0.55 })
  expect(turn(pose, -1000, -1000)).toEqual({ ...pose, yaw: 0.46, pitch: 0.08 })
})
