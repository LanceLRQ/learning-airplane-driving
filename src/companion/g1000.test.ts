import { expect, test } from 'vitest'
import { adjust, engineCases, engineOptions, engineReading, swap } from './g1000'

test('转速为零也可读，红叉或黑屏都不能推断发动机停转',()=>{
  expect(engineCases.slice(0,4).map(engineReading)).toEqual(['0 RPM','860 RPM','无法读数','无法读数'])
  expect(engineReading({...engineCases[0],screen:'off'})).toBe('无法读数')
})

test('单屏和双屏按实际显示位置找流量和滑油压力，只判断目标仪表的数据',()=>{
  expect(engineCases.slice(4,8).map(engineReading)).toEqual(['右屏 MFD','左屏 PFD','无法读数','无法读数'])
  expect(engineReading({...engineCases[4],rpm:null})).toBe('右屏 MFD')
  expect(engineReading({...engineCases[5],oil:0})).toBe('左屏 PFD')
})

test('换成单屏有转速、双屏有效零也要看数字，每题只有一个对应选项',()=>{
  const [single,dual]=engineCases.slice(8)
  expect(single.screen).toBe('PFD')
  expect(engineReading(single)).toBe('1250 RPM')
  expect(dual.screen).toBe('MFD')
  expect(engineReading(dual)).toBe('0 RPM')
  for (const e of engineCases)
    expect(engineOptions(e).filter(item=>item===engineReading(e))).toHaveLength(1)
})

test('COM1 短按交换现用、待用，保留三位小数，再交换可还原',()=>{
  const before={active:'118.300',standby:'121.700'}
  const after=swap(before)
  expect(after).toEqual({active:'121.700',standby:'118.300'})
  expect(swap(after)).toEqual(before)
  expect(before.active).toBe('118.300')
})

test('航向游标可跨北，调整预选只改变目标，不带动实际航向和高度',()=>{
  const actual={hdg:90,alt:2500}
  const start={actual,selected:{hdg:350,alt:3000}}
  const north=adjust(start,'hdg',10)
  expect(north).toEqual({actual,selected:{hdg:0,alt:3000}})
  expect(adjust(north,'hdg',-10)).toEqual(start)
  expect(adjust(north,'alt',100)).toEqual({actual,selected:{hdg:0,alt:3100}})
  expect(adjust({...start,selected:{hdg:50,alt:0}},'alt',-100).selected.alt).toBe(0)
  expect(actual).toEqual({hdg:90,alt:2500})
})
