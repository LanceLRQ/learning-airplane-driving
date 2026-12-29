import { createActor } from 'xstate'
import { systemLesson, systemComplete, nextSystemCheck } from './systemsLesson'
import { findControls } from './index'
import { expect, test } from 'vitest'
import { initialSystems, operateSystems, systemIndications, type SystemAction, type SystemStart } from './systems'

test('地面能源和系统',()=>{
  expect(initialSystems('cold').apuOnline).toBe(false)
})

const cold=()=>initialSystems('cold')
const onBattery:SystemAction[]=['bat-1','bat-2','apu-master','apu-start']
const run=(...actions:SystemAction[])=>actions.reduce(operateSystems,cold())

test('外电可用未选用，电瓶电压不证明交流母线受电。自检期间选页、点屏都不能读数',()=>{
  expect(systemIndications(cold())).toMatchObject({external:'AVAIL',source:null,sd:null})
  expect(systemIndications(run('bat-1','bat-2'))).toMatchObject({source:null,sd:null})
  const test=run('ext-pwr','ecam-apu')
  expect(systemIndications(test)).toMatchObject({external:'ON',source:'EXT PWR',sd:'SELF TEST'})
  const normal=operateSystems(test,'advance')
  expect(systemIndications(normal).sd).toBe('ELEC')
  expect(systemIndications(operateSystems(normal,'ecam-apu')).sd).toBe('APU')
  expect(systemIndications(operateSystems(normal,'gpu')).sd).toBeNull()
  expect(systemIndications(run('ext-pwr','advance','gpu','gpu','ext-pwr')).sd).toBe('SELF TEST')
})

test('没有地面电源时用双电瓶启动，必须先有主控并请求启动。启动中断和重新启动均可复核',()=>{
  const missing=initialSystems('battery')
  expect(systemIndications(missing).external).toBeNull()
  expect(operateSystems(missing,'ext-pwr')).toEqual(missing)
  expect(run('apu-master','apu-start','advance').apuOnline).toBe(false)
  expect(run('bat-1','bat-2','apu-start','advance').apuOnline).toBe(false)
  expect(run(...onBattery,'apu-master','advance').apuOnline).toBe(false)
  expect(run(...onBattery,'bat-2','advance').apuOnline).toBe(false)
  const start=onBattery.reduce(operateSystems,missing)
  expect(systemIndications(start)).toMatchObject({start:'ON',source:null})
  const ready=operateSystems(start,'advance')
  expect(ready.apuOnline).toBe(true)
  expect(systemIndications(ready)).toMatchObject({start:'AVAIL',source:'APU GEN',sd:'SELF TEST',air:false})
  expect(systemIndications(operateSystems(ready,'advance')).sd).toBe('ELEC')
})

test('外电接手、APU 供电和引气分别判断。切断发电不会假关 APU，切断主控会失去气源',()=>{
  const apu=run('ext-pwr','advance',...onBattery,'advance','ecam-apu')
  expect(systemIndications(apu)).toMatchObject({source:'EXT PWR',start:'AVAIL',air:false,sd:'APU'})
  const alone=operateSystems(apu,'gpu')
  expect(systemIndications(alone)).toMatchObject({source:'APU GEN',sd:'APU',external:null})
  const air=operateSystems(alone,'apu-bleed')
  expect(systemIndications(air)).toMatchObject({air:true,memos:expect.arrayContaining(['APU BLEED'])})
  const isolated=operateSystems(air,'apu-gen')
  expect(systemIndications(isolated)).toMatchObject({source:null,sd:null,start:'AVAIL'})
  expect(systemIndications(operateSystems(isolated,'apu-gen')).sd).toBe('SELF TEST')
  expect(systemIndications(operateSystems(air,'apu-master'))).toMatchObject({source:null,air:false,start:null})
  expect(systemIndications(run('ext-pwr','advance','apu-bleed'))).toMatchObject({air:false})
})

test('各翼泵分别受控，液压未建压时不能凭选择或翻页报好，失电后保留机械位置',()=>{
  const set=run('fuel-l2','fuel-r1','elec-pump-yellow','beacon','seat-belts','dome','nav-logo')
  expect(systemIndications(set)).toMatchObject({fuel:[false,false,false,false],yellow:false,beacon:false,dome:false,nav:false,memos:[]})
  const active=operateSystems(operateSystems(set,'ext-pwr'),'advance')
  expect(systemIndications(active)).toMatchObject({fuel:[false,true,true,false],yellow:true,beacon:true,dome:true,nav:true,memos:['SEAT BELTS']})
  expect(systemIndications(operateSystems(active,'ecam-hyd'))).toMatchObject({sd:'HYD',yellow:true})
  expect(systemIndications(operateSystems(active,'gpu')).yellow).toBe(false)
  expect(systemIndications(operateSystems(active,'elec-pump-yellow')).yellow).toBe(false)
})


function lesson(input:SystemStart) {
  const actor=createActor(systemLesson,{input}).start()
  const context=()=>actor.getSnapshot().context
  return {
    touch(...ids:SystemAction[]) {for(const id of ids) actor.send({type:'touch',id})},
    read(choice:string) {
      const before=context().state
      actor.send({type:'answer',choice})
      expect(context().state).toBe(before)
      return systemComplete(context())
    },
    context,
    reset:()=>actor.send({type:'reset',start:input}),
    stop:()=>actor.stop()
  }
}

test('电源交接要实读两次 ELEC 和可用时 APU 页。自检、按页键和猜选项都不代替点读',()=>{
  const a=lesson('cold'),correct='EXT PWR → APU GEN · AVAIL'
  a.touch('sd','ext-pwr','sd','advance',...onBattery,'advance','ext-pwr','sd','ecam-apu','sd')
  expect(a.read(correct)).toBe(false)
  a.touch('ext-pwr','ecam-elec','sd','ext-pwr','ecam-apu','ecam-elec','sd')
  expect(a.read(correct)).toBe(false)
  a.touch('ecam-apu','sd')
  expect(a.read('APU GEN → EXT PWR · ON')).toBe(false)
  expect(a.read(correct)).toBe(true)
  a.touch('apu-gen','sd','apu-gen','advance')
  expect(a.read(correct)).toBe(false)
  a.reset()
  expect(a.context()).toMatchObject({history:[],state:cold()})
  expect(systemComplete(a.context())).toBe(false)
  a.stop()
})

test('无外电启动允许两只电瓶逆序，切断主控后旧读数不再有效。回放保留操作瞬间的灯态',()=>{
  const b=lesson('battery'),correct='APU GEN · AVAIL · 无引气'
  b.touch('bat-2','bat-1','apu-master','apu-start','advance','advance','ecam-apu','sd','ecam-elec','sd')
  expect(b.read(correct)).toBe(true)
  b.touch('apu-master')
  expect(b.read(correct)).toBe(false)
  expect(systemIndications(b.context().history[3].state).start).toBe('ON')
  expect(systemIndications(b.context().history[4].state).start).toBe('AVAIL')
  b.stop()
})

test('APU 可用但缺引气的纠错，必须点读气源页和上屏，取消引气后旧证据作废',()=>{
  const c=lesson('bleed'),correct='缺引气 · APU BLEED'
  c.touch('sd','ewd','ecam-bleed','sd')
  expect(c.read(correct)).toBe(false)
  c.touch('apu-bleed','sd')
  expect(c.read(correct)).toBe(false)
  c.touch('ewd')
  expect(c.read('缺发电 · APU AVAIL')).toBe(false)
  expect(c.read(correct)).toBe(true)
  c.touch('apu-bleed','apu-bleed')
  expect(c.read(correct)).toBe(false)
  c.stop()
})

test('修正漏选的右二泵，核对液压与 FOB。电泵不作废翼泵读数，错侧操作会作废',()=>{
  const d=lesson('pumps'),correct='R 2 · YELLOW · 6200 KG'
  d.touch('fuel-l2','fuel-r2','sd','ewd','elec-pump-yellow','ecam-hyd','sd')
  expect(d.read(correct)).toBe(false)
  d.touch('fuel-l2')
  expect(d.read(correct)).toBe(false)
  d.touch('ecam-fuel','sd')
  expect(d.read(correct)).toBe(true)
  d.touch('fuel-r2','fuel-r2')
  expect(d.read(correct)).toBe(false)
  d.stop()
})

test('标志与照明各自验证。撤去电源后原机械位置不能代替有效读数',()=>{
  const e=lesson('lights'),correct='SEAT BELTS · PARK BRK'
  e.touch('beacon','nav-logo','dome','ewd')
  expect(e.read(correct)).toBe(false)
  e.touch('seat-belts')
  expect(e.read(correct)).toBe(false)
  e.touch('ewd')
  expect(e.read(correct)).toBe(true)
  e.touch('gpu','ewd')
  expect(e.read(correct)).toBe(false)
  e.stop()
})

test('每条提示仅指明观察点；无外电状态不能通过地勤代替电瓶启动',()=>{
  const b=lesson('battery')
  const first=b.context()
  expect(nextSystemCheck(first)?.target).toBe('bat-1')
  expect(b.context()).toBe(first)
  b.touch('gpu','ext-pwr')
  expect(b.context().state.externalInUse).toBe(false)
  b.stop()
})

test('先选引气可亮 ON，但没有 APU 时不会出现引气备忘；主控关闭后不能遗留有效证据',()=>{
  const selected=run('ext-pwr','advance','apu-bleed')
  expect(systemIndications(selected)).toMatchObject({air:false,bleedOn:true,apuN:null,pressure:null})
  const ready=operateSystems(operateSystems(operateSystems(selected,'apu-master'),'apu-start'),'advance')
  expect(systemIndications(ready)).toMatchObject({air:true,bleedOn:true,apuN:100,pressure:35})
  const stopped=operateSystems(ready,'apu-master')
  expect(systemIndications(stopped).memos).not.toContain('APU BLEED')
  expect(systemIndications(stopped).pressure).toBeNull()
})

test('同源速查区分两只电泵、翼泵、顶灯和中央台页键，逐项提供当前课堂能力和页码',()=>{
  for(const [query,id,page] of [
    ['黄色电泵','elec-pump-yellow',102],['blue elec pump','elec-pump',102],
    ['R TK PUMP 2','fuel-pumps',54],['DOME','int-lt',70],
    ['ECAM BLEED','ecam',67],['APU 引气','apu-bleed',70]
  ] as const) {
    const item=findControls(query)[0]
    expect(item?.id).toBe(id)
    expect(item.pages).toContain(page)
    expect(item.difference).toContain('课堂')
  }
})

test('搜索具体翼泵、顶灯或页键时，分组卡片也要定位实际命中的那一件',async()=>{
  const { locatePart,resolvePart }=await import('./cockpit')
  for(const [query,want] of [
    ['R TK PUMP 2','fuel-r2'],[' L tk pump 2 ','fuel-l2'],['顶灯','dome'],
    ['SEAT BELTS','seat-belts'],['ecam bleed','ecam-bleed'],['黄色电泵','elec-pump-yellow']
  ]) {
    expect(locatePart(query)?.view.node).toBe(want)
    expect(resolvePart(want)?.id).toBe(findControls(query)[0].id)
  }
})

test('两块 ECAM 共用本题油量和分箱数据，停一只泵不改变总油量',()=>{
  const p=initialSystems('pumps')
  expect(systemIndications(p)).toMatchObject({fob:6200,tanks:[700,2400,0,2400,700]})
  expect(systemIndications(operateSystems(p,'fuel-r1')).fob).toBe(6200)
})

test('动力排查误关主控并丢失直流后，按提示恢复电瓶、启动、引气并重新取证',()=>{
  for(const missing of [['bat-1'],['bat-2'],['bat-1','bat-2']] as const) {
    const c=lesson('bleed')
    c.touch('apu-master',...missing)
    expect(systemIndications(c.context().state).dc).toBe(false)
    for(const target of [...missing,'apu-master','apu-start','advance','advance','apu-bleed','ecam-bleed','sd','ewd']) {
      const need=nextSystemCheck(c.context())
      expect(need?.target).toBe(target)
      c.touch(need!.target)
    }
    expect(c.read('缺引气 · APU BLEED')).toBe(true)
    c.stop()
  }
})

test('动力排查仍有交流电时，不为带练强制往返拨动电瓶',()=>{
  const c=lesson('bleed')
  c.touch('bat-1')
  expect(nextSystemCheck(c.context())?.target).toBe('apu-bleed')
  c.touch('ext-pwr','apu-master')
  expect(nextSystemCheck(c.context())?.target).toBe('apu-master')
  c.stop()
})

test('APU 启动时只读当前能看见的仪表，电瓶起点先读 START 再等自检',()=>{
  const battery=lesson('battery')
  battery.touch(...onBattery,'sd')
  expect(systemIndications(battery.context().state)).toMatchObject({start:'ON',sd:null,apuN:null,egt:null})
  expect(battery.context().seen).toEqual({})
  expect(nextSystemCheck(battery.context())?.hint).toContain('START')
  battery.touch('advance','sd')
  expect(systemIndications(battery.context().state).sd).toBe('SELF TEST')
  expect(battery.context().seen).toEqual({})
  battery.touch('advance','ecam-apu','sd')
  expect(battery.context().seen.APU).toBe(true)
  const external=lesson('cold')
  external.touch('bat-1','bat-2','ext-pwr','advance','sd','apu-master','apu-start','ecam-apu','sd')
  expect(systemIndications(external.context().state)).toMatchObject({sd:'APU',apuN:43,egt:310})
  external.touch('advance')
  expect(external.context().seen.APU).toBeUndefined()
})

test('外电自检中启动 APU，一次推进就能核对 AVAIL 和 ELEC',()=>{
  const a=lesson('cold')
  a.touch('bat-1','bat-2','ext-pwr','apu-master','apu-start')
  expect(systemIndications(a.context().state)).toMatchObject({ac:true,sd:'SELF TEST',start:'ON'})
  expect(nextSystemCheck(a.context())?.hint).toMatch(/SELF TEST.*推进.*ELEC/)
  a.touch('advance')
  expect(systemIndications(a.context().state)).toMatchObject({sd:'ELEC',start:'AVAIL'})
  expect(nextSystemCheck(a.context())?.target).toBe('sd')
})
