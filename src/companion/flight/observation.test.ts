import { expect, test, vi } from 'vitest'
import { independentSource, parseObservation, type FlightObservation } from './observation'

const source={aircraft:'c172-g1000',simulator:'msfs2024',build:'test-1',capturedAtMs:1760000000000} as const
const sample:FlightObservation={...source,airspeedKt:0,altitudeFt:-20,headingDeg:0,verticalSpeedFpm:-100,onGround:false}

test('零、负高度、下降和离地都有意义，缺少读数用 null 表达',()=>{
  expect(parseObservation({...sample,extra:true})).toEqual(sample)
  expect(parseObservation({...source,onGround:null})).toEqual({
    ...source,airspeedKt:null,altitudeFt:null,headingDeg:null,verticalSpeedFpm:null,onGround:null
  })
})

test('拒绝错误机型、模拟器、无效构建标识或采集时间',()=>{
  expect(parseObservation(null)).toBeNull()
  const invalid=[{aircraft:'other'},{simulator:'msfs2020'},{build:'  '},{build:1},
    {capturedAtMs:-1},{capturedAtMs:1.2},{capturedAtMs:Number.MAX_SAFE_INTEGER},{capturedAtMs:'now'}]
  for (const data of invalid) expect(parseObservation({...sample,...data})).toBeNull()
})

test('拒绝非法数值和字段类型，不将其替换为零',()=>{
  const invalid=[{airspeedKt:-1},{altitudeFt:Infinity},{headingDeg:-1},{headingDeg:360},
    {headingDeg:NaN},{verticalSpeedFpm:'0'},{onGround:0}]
  for (const data of invalid) expect(parseObservation({...sample,...data})).toBeNull()
})

test('独立模式订阅只报告一次无连接，可退订',()=>{
  const listener=vi.fn()
  const unsubscribe=independentSource.subscribe(listener)
  unsubscribe()
  expect(listener.mock.calls).toEqual([[null]])
})
