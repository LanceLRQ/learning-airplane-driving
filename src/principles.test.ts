import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { forces, resolveWind, surfaceAngles, standardUnits } from './principles'

const neutral={Roll:0,Pitch:0,Rudder:0,flapAngle:0}
const bytes=readFileSync(new URL('../public/c172/skyhawk.glb',import.meta.url))
const {nodes}=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8'))
function trailingEdge(node:string,deg:number) {
  const part=nodes.find((n:{name:string})=>n.name===node)
  return new Vector3(0,0,.22).applyAxisAngle(new Vector3(...part.extras.axis),deg*Math.PI/180)
}

describe('从左座看实际模型的操纵面',()=>{
  it('驾驶盘右转，右翼副翼后缘上翘，左翼下偏。反打时对调，右拉联动不影响脚蹬',()=>{
    const a=surfaceAngles({...neutral,Roll:1,Pitch:.7})
    const b=surfaceAngles({...neutral,Roll:-1})
    expect(trailingEdge('AileronR',a.AileronR).y).toBeGreaterThan(0)
    expect(trailingEdge('AileronL',a.AileronL).y).toBeLessThan(0)
    expect(a.AileronL).toBe(b.AileronR)
    expect(a.AileronR).toBe(b.AileronL)
    expect(a.Rudder).toBe(0)
  })
  it('拉盘时升降舵上偏，右脚蹬让方向舵后缘向右',()=>{
    const a=surfaceAngles({...neutral,Pitch:1,Rudder:1})
    expect(trailingEdge('ElevatorL',a.ElevatorL).y).toBeGreaterThan(0)
    expect(a.ElevatorR).toBe(a.ElevatorL)
    expect(trailingEdge('Rudder',a.Rudder).x).toBeGreaterThan(0)
  })
  it('襟翼用当前实际偏角，左右同步下偏，不借用指令档位',()=>{
    const c={...neutral,Flaps:3,flapAngle:7.5}
    const a=surfaceAngles(c)
    expect(a.FlapL).toBe(7.5)
    expect(a.FlapR).toBe(a.FlapL)
    expect(trailingEdge('FlapR',a.FlapR).y).toBeLessThan(0)
    expect(c.flapAngle).toBe(7.5)
  })
})

it('四力演示中基准为水平匀速，增加迎角后升力先增后减，临界状态与速度分开',()=>{
  const base=forces(5,80)
  expect(base.lift).toBeCloseTo(base.weight)
  expect(base.thrust).toBeCloseTo(base.drag)
  expect(forces(12,80).lift).toBeGreaterThan(base.lift)
  expect(forces(20,80).lift).toBeLessThan(forces(15,80).lift)
  expect(forces(20,80).drag).toBeGreaterThan(forces(5,80).drag)
  expect(forces(3,45).stalled).toBe(false)
  expect(forces(20,115).stalled).toBe(true)
  expect(forces(5,100).lift).toBeGreaterThan(base.lift)
})

it('按风的来向相对机头分解，向右为正侧风，顶风为正纵向分量',()=>{
  expect(resolveWind(0,270,10).cross).toBeCloseTo(-10)
  expect(resolveWind(270,270,10).head).toBeCloseTo(10)
  expect(resolveWind(350,80,16).cross).toBeCloseTo(16)
  expect(resolveWind(270,90,10).head).toBeCloseTo(-10)
  expect(resolveWind(360,360,0).head).toBeCloseTo(0)
})

it('长度、速度和气压换算有量纲及可核对的基准点',()=>{
  expect(standardUnits.nm.convert(1)).toBeCloseTo(1.852)
  expect(standardUnits.kt.convert(90)).toBeCloseTo(166.68)
  expect(standardUnits.ft.convert(1000)).toBeCloseTo(304.8)
  expect(standardUnits.pressure.convert(29.92)).toBeCloseTo(1013.2,1)
  expect(standardUnits.mach.convert(1)).toBeCloseTo(340.3,1)
})

it('配平片铰链随右升降舵，NOSE DOWN 只使配平片相对上偏',()=>{
  const elevator=nodes.find((n:{name:string})=>n.name==='ElevatorR')
  expect(nodes[elevator.children[0]].name).toBe('TrimTab')
  for (const Pitch of [-1,0,1]) {
    const down=surfaceAngles({...neutral,Pitch,TrimWheel:-1})
    const up=surfaceAngles({...neutral,Pitch,TrimWheel:1})
    expect(down.ElevatorR).toBe(up.ElevatorR)
    expect(trailingEdge('TrimTab',down.TrimTab).y).toBeGreaterThan(0)
    expect(trailingEdge('TrimTab',up.TrimTab).y).toBeLessThan(0)
  }
})
