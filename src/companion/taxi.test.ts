import { expect, test } from 'vitest'
import { fields, practice, transfer } from './taxi'

test('从机头向前看，北向和跑道两端相符，方向牌随岔道改变',()=>{
  const [first,next]=fields
  expect(first).toMatchObject({north:0,runway:['9','27'],here:'A',exit:'B',turn:'右'})
  expect(next).toMatchObject({north:-90,runway:['18','36'],here:'C',exit:'D',turn:'左前方'})
})

test('停机位的两个假设分开练习，沿 A 直行的等待位置在实线前',()=>{
  expect(practice.map(step=>step.answer)).toEqual(['右转到 B','整架飞机留在实线前'])
  expect(practice[1].question).toContain('沿 A 直行')
  expect(practice[1].hint).toContain('实线')
})

test('换图后分别判断方向和依据，次序不能提示答案',()=>{
  const {here,exit,turn}=fields[1]
  expect(transfer[0].answer).toBe(`从 ${here} 向${turn}转入 ${exit}`)
  expect(transfer[1].answer).toBe(`${here} 是位置牌，${exit} 的箭头指向${turn}`)
  for (const step of [...practice,...transfer]) {
    expect(step.choices.filter(choice=>choice===step.answer)).toHaveLength(1)
  }
  expect(transfer[0].choices.indexOf(transfer[0].answer)).not.toBe(transfer[1].choices.indexOf(transfer[1].answer))
})
