import { expect, test } from 'vitest'
import { advance, diagnosticPanel, initialPanel, setControl, type Panel } from './panelState'
import { powerPath, powerPoint } from './powerPrinciple'

function node(p:Panel,id:string) {
  return powerPath(p).nodes.find(n=>n.id===id)!
}

test('冷舱与左屏自检可辨认屏幕状态，不能从母线内部电压补出读数',()=>{
  const cold=initialPanel('cold')
  const boot=setControl(cold,{type:'SET',id:'Alt',value:1})
  expect(node(cold,'pfd')).toMatchObject({state:'off',target:'display'})
  expect(node(boot,'pfd')).toMatchObject({state:'wait',detail:expect.stringContaining('自检')})
  for (const p of [cold,boot]) {
    expect(powerPoint(p,'display',0)).toBe('pfd')
    expect(powerPoint(p,'mfd',0)).toBe('mfd')
    for (const id of ['volts','amps','rpm']) {
      expect(node(p,id).state).toBe('off')
      expect(node(p,id).detail).not.toMatch(/\d/)
    }
    expect(powerPoint(p,'display',604)).toBeUndefined()
    expect(powerPoint(p,'mfd',680)).toBeUndefined()
  }
})

test('备用单供和主电池接通均可点左屏，有效零与横线分开',()=>{
  const standby=initialPanel('standby')
  expect(node(standby,'volts')).toMatchObject({detail:'M — / E 24.5 V',target:'display'})
  expect(node(standby,'amps').detail).toBe('M — / S -3 A')
  expect(node(standby,'rpm')).toMatchObject({state:'on',detail:'0 RPM'})
  expect(powerPoint(standby,'display',170)).toBe('rpm')
  const main=setControl(standby,{type:'SET',id:'Bat',value:1})
  expect(node(main,'amps').detail).toBe('M -4 / S 0 A')
  expect(node(main,'pfd').state).toBe('on')
  expect(powerPath(main).note).toContain('必要母线')
  expect(node(main,'bus').state).toBe('off')
  expect(node(main,'mfd').state).toBe('off')
})

test('预注后短暂点着时能读到转速，仍要核实主电池电流方向',()=>{
  const start=setControl(initialPanel('primed-start'),{type:'SET',id:'Key',value:4})
  const firing=advance(start,24)
  expect(node(firing,'rpm').detail).toBe('760 RPM')
  expect(node(firing,'alt')).toMatchObject({state:'wait',detail:expect.stringContaining('持续运转')})
  expect(powerPath(firing).note).toContain('放电')
})

test('停机接通 ALT 仍在放电，发动机稳定供电后看正电流，关 ALT 重新放电',()=>{
  const powered=initialPanel('powered')
  expect(node(powered,'amps').detail).toBe('M -10 / S — A')
  const stopped=setControl(powered,{type:'SET',id:'Alt',value:1})
  expect(node(stopped,'alt').state).toBe('wait')
  expect(powerPath(stopped).note).toContain('放电')
  const running=initialPanel('fuel-cut')
  expect(node(running,'alt').state).toBe('on')
  expect(node(running,'amps').detail).toBe('M +4 / S 0 A')
  expect(powerPath(running).note).toContain('充电')
  const battery=setControl(running,{type:'SET',id:'Alt',value:0})
  expect(node(battery,'alt').state).toBe('off')
  expect(powerPath(battery).note).toContain('放电')
})

test('右屏失电、自检、就绪和手动备份时只接受实际可见的仪表',()=>{
  const off=diagnosticPanel('mfd-a').state
  const boot=diagnosticPanel('mfd-b').state
  expect(node(off,'mfd')).toMatchObject({state:'off',target:'mfd'})
  expect(node(boot,'mfd')).toMatchObject({state:'wait',detail:expect.stringContaining('自检')})
  expect(powerPoint(boot,'mfd',37)).toBe('mfd')
  for (const p of [off,boot]) {
    expect(node(p,'amps').target).toBe('display')
    expect(powerPoint(p,'display',680)).toBe('amps')
    expect(powerPoint(p,'mfd',604)).toBeUndefined()
  }
  const ready=advance(boot,30)
  expect(node(ready,'volts')).toMatchObject({state:'on',target:'mfd',detail:'M 24.5 / E 24.5 V'})
  expect(powerPoint(ready,'mfd',37)).toBeUndefined()
  expect(powerPoint(ready,'display',680)).toBeUndefined()
  expect(powerPoint(ready,'mfd',604)).toBe('volts')
  expect(powerPoint(ready,'mfd',281)).toBeUndefined()
  const both=setControl(ready,{type:'SET',id:'Backup',value:1})
  expect(powerPoint(both,'display',680)).toBe('amps')
  expect(powerPoint(both,'mfd',680)).toBe('amps')
})
