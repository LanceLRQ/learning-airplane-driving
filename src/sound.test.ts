import { expect, test } from 'vitest'
import { initial } from './panel'
import { contact } from './sound'

test('实体开关与有档位的旋钮分开反馈，联锁的主开关只响一次', () => {
  expect(contact(initial,{...initial,Bat:1,Alt:1})).toBe('switch')
  expect(contact(initial,{...initial,Key:4})).toBe('switch')
  expect(contact(initial,{...initial,Flaps:1})).toBe('switch')
  expect(contact(initial,{...initial,Heading:359})).toBe('knob')
  expect(contact(initial,{...initial,COM:121725})).toBe('knob')
})

test('连续操作、未变档和批量恢复状态不产生开关声', () => {
  expect(contact(initial,{...initial,Throttle:.12,Pitch:.63})).toBeUndefined()
  expect(contact(initial,{...initial,Dim:.5})).toBeUndefined()
  expect(contact(initial,{...initial})).toBeUndefined()
  expect(contact(initial,{...initial,Bat:1,Bus1:1,Bus2:1,ParkBrake:1})).toBeUndefined()
})
