import { createActor } from 'xstate'
import { nextSystemCheck, systemComplete, systemLesson, systemReading } from './systemsLesson'
import { expect, test } from 'vitest'
import { initialSystems, operateSystems, systemIndications, type SystemAction, type Systems, type SystemStart } from './systems'

function run(s:Systems,...ids:SystemAction[]) {
  return ids.reduce((state,id)=>operateSystems(state,id),s)
}

test('无外电时，预拨引气、提前选发电机和拨 APU 至 ON 均不产生供给。掉电中断启动，可重做',()=>{
  const cold=initialSystems('battery')
  expect(systemIndications(cold).apuOnline).toBe(false)
  const missing=run(cold,'grd-pwr','apu','advance','apu-bleed','apu-gen-1')
  expect(systemIndications(missing)).toMatchObject({source:null,apuOffBus:false,air:false,readable:false})
  const bat=run(cold,'bat-guard')
  const on=operateSystems(bat,'apu','forward')
  expect(run(on,'advance').apu).toBe('on')
  const request=run(on,'apu','apu-gen-2','apu-bleed')
  expect(request.apu).toBe('starting')
  expect(systemIndications(request)).toMatchObject({lamps:{'apu-flag-1':true},apuOffBus:false,air:false,source:null})
  expect(run(request,'bat-guard','bat','advance').apu).not.toBe('running')
  expect(run(operateSystems(request,'apu','back'),'advance').apu).toBe('off')
  const online=run(request,'advance')
  expect(systemIndications(online)).toMatchObject({apuOnline:true,lamps:{'apu-flag-1':false},apuOffBus:true,air:true,source:null,duct:null})
  const loaded=run(online,'apu-gen-2','advance')
  expect(systemIndications(loaded)).toMatchObject({apuOffBus:false,source:'APU GEN',readable:true})
  const stop=operateSystems(loaded,'apu','back')
  expect(stop.apu).toBe('cooling')
  expect(systemIndications(stop)).toMatchObject({apuOffBus:false,source:null,readable:false,air:false})
  expect(run(stop,'advance').apu).toBe('off')
})

test('地勤能在 BAT 关闭时接通。自检中无有效读数，交流失电后不能保留 SYS 页，恢复后重新自检',()=>{
  const cold=initialSystems('cold')
  expect(systemIndications(cold)).toMatchObject({source:null,available:true,standby:false})
  const test=run(cold,'grd-pwr','mfd-sys')
  expect(test).toMatchObject({battery:false,selfTest:true,sys:false})
  expect(systemIndications(test)).toMatchObject({source:'GRD PWR',readable:false,hyd:null,fuel:null})
  const powered=run(test,'advance','mfd-sys')
  expect(systemIndications(powered)).toMatchObject({readable:true,hyd:[0,0],fuel:[3400,0,3400]})
  expect(systemIndications(run(powered,'mfd-sys')).hyd).toBeNull()
  const dark=run(powered,'gpu')
  expect(dark).toMatchObject({selfTest:false,sys:false,externalInUse:false})
  expect(systemIndications(dark)).toMatchObject({readable:false,hyd:null,fuel:null,duct:null})
  expect(run(dark,'grd-pwr','advance').externalInUse).toBe(false)
  expect(run(dark,'gpu','grd-pwr').selfTest).toBe(true)
})

test('外电与 APU 换源，单侧选择可跨供。分侧 SOURCE OFF 和转换汇流条分开，OFF 不会误停 APU',()=>{
  const gpu=run(initialSystems('cold'),'grd-pwr','bat-guard','apu','advance','gen-1','gen-2')
  expect(systemIndications(gpu)).toMatchObject({source:'GRD PWR',available:true,apuOffBus:true,readable:true})
  const right=run(gpu,'apu-gen-2')
  expect(systemIndications(right)).toMatchObject({source:'APU GEN',available:true,readable:true,apuOffBus:false,
    lamps:{'source-1':true,'source-2':false,'transfer-1':false,'transfer-2':false,'gen-off-1':true,'gen-off-2':true}})
  const both=run(right,'apu-gen-1','apu-gen-1','grd-off')
  expect(systemIndications(both)).toMatchObject({source:'APU GEN',lamps:{'source-1':false,'source-2':false}})
  const left=operateSystems(both,'apu-gen-2','back')
  expect(systemIndications(left)).toMatchObject({source:'APU GEN',lamps:{'source-1':false,'source-2':true}})
  const battery=operateSystems(left,'apu-gen-1','back')
  expect(systemIndications(battery)).toMatchObject({source:null,apuOnline:true,apuOffBus:true,transferOff:true})
  const again=run(left,'grd-pwr','grd-off')
  expect(systemIndications(again)).toMatchObject({source:null,available:true,apuOffBus:true})
  expect(systemIndications(run(left,'gpu','grd-pwr')).source).toBe('APU GEN')
})

test('双发停机时，APU 供电不供气、供气不供电分别成立。隔离阀 AUTO 跟随 PACK 和发动机引气选择',()=>{
  const noAir=initialSystems('bleed')
  expect(systemIndications(noAir)).toMatchObject({source:'APU GEN',air:false,duct:[0,0],packs:[false,false]})
  const flow=run(noAir,'apu-bleed')
  expect(systemIndications(flow)).toMatchObject({air:true,duct:[38,34],packs:[true,true]})
  const auto=operateSystems(flow,'isolation','back')
  expect(systemIndications(auto)).toMatchObject({duct:[38,0],packs:[true,false],isolated:true})
  const one=operateSystems(auto,'pack-1','back')
  expect(systemIndications(one)).toMatchObject({duct:[38,34],packs:[false,true],isolated:false})
  const shut=operateSystems(one,'isolation','back')
  expect(systemIndications(shut)).toMatchObject({duct:[38,0],packs:[false,false]})
  const ext=run(auto,'grd-pwr','bleed-2')
  expect(systemIndications(ext)).toMatchObject({source:'GRD PWR',apuOffBus:true,duct:[38,34],packs:[true,true]})
  expect(systemIndications(run(ext,'apu-bleed'))).toMatchObject({duct:[0,0],air:false,packs:[false,false]})
  expect(systemIndications(run(ext,'apu'))).toMatchObject({source:'GRD PWR',air:false,duct:[0,0]})
})

test('分辨两侧组件出口温度与管压。高档、无气及断电时均以实际供给为准',()=>{
  const s=initialSystems('packs')
  expect(systemIndications(s)).toMatchObject({duct:[38,0],temperature:28})
  const open=run(s,'isolation')
  expect(systemIndications(open)).toMatchObject({temperature:14})
  expect(systemIndications(run(open,'pack-2')).temperature).toBe(10)
  const off=operateSystems(open,'pack-2','back')
  expect(systemIndications(off)).toMatchObject({temperature:28,duct:[38,34]})
  expect(systemIndications(run(off,'temp-source')).temperature).toBe(14)
  expect(systemIndications(run(off,'gpu')).temperature).toBeNull()
})

test('主油箱 LOW PRESSURE 与空中央泵不同。A 配 ELEC 2、B 配 ELEC 1，停机时发动机泵不建压',()=>{
  const start=initialSystems('pumps')
  expect(systemIndications(start)).toMatchObject({lamps:{'fuel-fwd-2Low':true,'fuel-aft-2Low':false,
    'fuel-ctr-1Low':false,'hyd-low-0':true,'hyd-low-3':true}})
  const a=run(start,'fuel-fwd-2','fuel-ctr-1','hyd-1','mfd-sys')
  expect(systemIndications(a)).toMatchObject({hyd:[3000,0],lamps:{'fuel-fwd-2Low':false,'fuel-ctr-1Low':true,
    'hyd-low-0':true,'hyd-low-1':false,'hyd-low-2':true,'hyd-low-3':true}})
  const b=run(a,'hyd-1','hyd-2','fuel-ctr-1')
  expect(systemIndications(b)).toMatchObject({hyd:[0,2980],lamps:{'fuel-ctr-1Low':false,'hyd-low-2':false}})
  const lost=run(b,'grd-off')
  expect(systemIndications(lost)).toMatchObject({hyd:null,lamps:{'hyd-low-2':true,'fuel-fwd-2Low':true}})
  expect(systemIndications(run(lost,'grd-pwr','advance','mfd-sys'))).toMatchObject({hyd:[0,2980]})
})


function lesson(input:SystemStart) {
  const actor=createActor(systemLesson,{input}).start()
  const read=()=>actor.getSnapshot().context
  return {
    read,
    touch(...ids:SystemAction[]) {for(const id of ids) actor.send({type:'touch',id})},
    answer(choice:number) {
      const state=read().state
      actor.send({type:'answer',choice})
      expect(read().state).toBe(state)
      return systemComplete(read())
    },
    reset() {actor.send({type:'reset',start:input})},
    off(id:SystemAction) {actor.send({type:'touch',id,step:'back'})}
  }
}

test('冷舱必须点读接手前的外电画面、接手后两种分侧灯窗及机长主屏，错误归位可修复，重置清空',()=>{
  const a=lesson('cold')
  a.touch('pfd','transfer-1','source-1','grd-pwr','ground-available','pfd','bat-guard','apu','advance')
  expect(systemReading(a.read().history[4].state,'pfd')).toBeUndefined()
  expect(a.answer(1)).toBe(false)
  expect(nextSystemCheck(a.read())?.target).toBe('pfd')
  a.touch('pfd','apu-gen-2','apu-gen-1','transfer-2','transfer-1','apu-off-bus','source-1','pfd')
  expect(a.answer(1)).toBe(false)
  a.touch('source-2')
  expect(a.answer(2)).toBe(false)
  expect(a.answer(1)).toBe(true)
  a.off('apu-gen-2')
  expect(a.read().answer).toBeUndefined()
  expect(a.answer(1)).toBe(false)
  a.touch('apu-gen-2')
  expect(a.answer(1)).toBe(false)
  a.touch('source-2')
  expect(a.answer(1)).toBe(true)
  a.reset()
  expect(a.read()).toMatchObject({state:initialSystems('cold'),history:[],seen:{},usedExternal:false})
})

test('无外电只选左侧。右 SOURCE OFF 与右 TRANSFER BUS OFF 不可互代，自检期间不得点读主屏',()=>{
  const b=lesson('battery')
  b.touch('gpu','grd-pwr')
  expect(b.read().state.externalAvailable).toBe(false)
  b.touch('bat-guard','apu','advance','apu-gen-1','pfd','advance','source-2','apu-off-bus')
  expect(b.answer(0)).toBe(false)
  b.touch('pfd')
  expect(b.answer(0)).toBe(false)
  b.touch('transfer-2')
  expect(b.answer(0)).toBe(true)
  b.touch('apu-gen-2')
  expect(b.answer(0)).toBe(false)
  b.off('apu-gen-2')
  b.touch('source-2')
  expect(b.answer(0)).toBe(true)
})

test('气源已通仍须接发电机。引气关闭使已读管压失效，回放保留原来的外电供给与蓝灯',()=>{
  const c=lesson('generator')
  c.touch('apu-off-bus','duct-press','source-1','source-2','pfd')
  expect(c.answer(2)).toBe(false)
  c.touch('apu-gen-1','apu-gen-2','pfd','apu-off-bus','source-2','source-1')
  expect(c.answer(2)).toBe(true)
  c.touch('apu-bleed','apu-bleed')
  expect(c.answer(2)).toBe(false)
  c.touch('duct-press')
  expect(c.answer(2)).toBe(true)
  expect(systemIndications(c.read().history[0].state)).toMatchObject({source:'GRD PWR',apuOffBus:true})
})

test('发电已通但没有引气，点了零管压不能代替修正后再读，隔离时右针没有压力',()=>{
  const d=lesson('bleed')
  d.touch('source-1','source-2','apu-off-bus','duct-press')
  expect(d.answer(1)).toBe(false)
  d.off('isolation')
  d.touch('apu-bleed','duct-press')
  expect(d.answer(1)).toBe(false)
  d.touch('isolation')
  expect(d.answer(1)).toBe(false)
  d.touch('duct-press')
  expect(d.answer(1)).toBe(true)
})

test('双侧供气与右组件温度需分开读，误读左侧出口失效，改变档位不混用旧数据',()=>{
  const e=lesson('packs')
  e.touch('isolation','duct-press','temp-source','air-temp')
  expect(e.answer(3)).toBe(false)
  e.touch('temp-source')
  expect(e.answer(3)).toBe(false)
  e.touch('air-temp')
  expect(e.answer(3)).toBe(true)
  e.touch('pack-2')
  e.off('pack-2')
  expect(e.answer(3)).toBe(false)
})

test('按 SYS 键、读错显示侧或只看电泵低压灯均不能完成油量和压力交叉检查',()=>{
  const f=lesson('pumps')
  f.touch('nd','fuel-fwd-2','hyd-1','hyd-low-0','fuel-fwd-2Low','hyd-low-1','right-nd','mfd-sys','nd')
  expect(f.answer(2)).toBe(false)
  f.touch('right-nd')
  expect(f.answer(2)).toBe(true)
  f.touch('hyd-2','hyd-2')
  expect(f.answer(2)).toBe(false)
  f.touch('right-nd','fuel-ctr-1')
  expect(f.answer(2)).toBe(false)
  f.touch('fuel-ctr-1')
  expect(f.answer(2)).toBe(true)
  f.touch('grd-off','grd-pwr','advance','mfd-sys','right-nd')
  expect(f.answer(2)).toBe(false)
})

test('AC 表固定在 GRD PWR，能测到未接入的外电，但电瓶或 APU 自供电不能冒充外电插口读数',()=>{
  const bat=run(initialSystems('cold'),'bat-guard')
  expect(systemReading(bat,'meters')).toContain('115 V')
  const apu=run(bat,'gpu','apu','advance','apu-gen-1','advance')
  expect(systemReading(apu,'meters')).toContain('无读数')
})

test('六种起点均能按照分级提示完成，不代操作，读回后仍需独立提交答案',()=>{
  const answers={cold:1,battery:0,generator:2,bleed:1,packs:3,pumps:2} as const
  for(const start of Object.keys(answers) as SystemStart[]) {
    const l=lesson(start)
    for(let step=0;step<24;step++) {
      const before=l.read()
      const check=nextSystemCheck(before)
      expect(l.read()).toBe(before)
      if(!check) break
      l.touch(check.target)
    }
    expect(nextSystemCheck(l.read()),start).toBeUndefined()
    expect(systemComplete(l.read())).toBe(false)
    expect(l.answer(answers[start])).toBe(true)
  }
})

test('只读窗口在冷舱保持无读数。亮着的地面可用灯能单独看见，误点泵灯不能拨动泵',()=>{
  const cold=initialSystems('cold')
  expect(systemReading(cold,'ground-available')).toBe('亮')
  for(const id of ['source-1','transfer-2','apu-off-bus','fuel-fwd-2Low','hyd-low-1','pfd','nd','right-nd','duct-press','air-temp'] as const) {
    expect(systemReading(cold,id)).toBeUndefined()
    expect(operateSystems(cold,id)).toBe(cold)
  }
  const f=initialSystems('pumps')
  expect(systemReading(f,'fuel-fwd-2Low')).toBe('亮')
  expect(operateSystems(f,'fuel-fwd-2Low')).toBe(f)
  expect(systemReading(f,'right-nd')).toBeUndefined()
})

test('反向撤外电或中途切回外电时，冷舱交接必须在当前电源上重新核实证据',()=>{
  const a=lesson('cold')
  a.touch('bat-guard','grd-pwr','advance','ground-available','pfd')
  a.off('grd-pwr')
  expect(systemIndications(a.read().state)).toMatchObject({source:null,available:true})
  a.touch('grd-pwr','advance','apu','advance','apu-gen-1','apu-gen-2','source-1','source-2','apu-off-bus','transfer-1','transfer-2','pfd')
  expect(a.answer(1)).toBe(true)
  a.touch('grd-pwr','apu-gen-1','apu-gen-2')
  expect(a.answer(1)).toBe(false)
  expect(a.read().seen).toEqual({'ground-available':true})
})

test('发电、泵和引气开关明确选位重复操作不反转，停机冷却中不能提前重接发电机',()=>{
  let s=initialSystems('bleed')
  for(const key of ['bleed-1','apu-bleed','hyd-2','fuel-ctr-2','fuel-aft-2','apu-gen-2'] as const) {
    s=operateSystems(s,key,'forward')
    expect(operateSystems(s,key,'forward')).toEqual(s)
    s=operateSystems(s,key,'back')
    expect(operateSystems(s,key,'back')).toEqual(s)
  }
  const off=operateSystems(s,'apu','back')
  const early=run(off,'apu','apu-gen-2','advance')
  expect(early.apu).toBe('off')
  expect(systemIndications(early).source).toBeNull()
})

test('比较机载供气时的双引气灯，单台发电机与电源来源不应影响独立的管压反馈',()=>{
  const s=initialSystems('packs')
  const closed=operateSystems(s,'isolation','back')
  const leftOff=operateSystems(closed,'bleed-1','back')
  expect(systemIndications(closed)).toMatchObject({lamps:{'dual-bleed':true}})
  expect(systemIndications(leftOff)).toMatchObject({lamps:{'dual-bleed':false},duct:[38,0]})
  const open=run(leftOff,'isolation')
  expect(systemIndications(open)).toMatchObject({lamps:{'dual-bleed':true},duct:[38,34]})
  expect(systemIndications(run(open,'bleed-2','apu-gen-2'))).toMatchObject({lamps:{'dual-bleed':false},duct:[38,34]})
})

test('BAT 上铰护盖下拨合盖并接通电瓶，上拨开盖保留原位，重复同向操作不反转',()=>{
  const cold=initialSystems('cold')
  const closed=operateSystems(cold,'bat-guard','forward')
  expect(closed).toMatchObject({guardOpen:false,battery:true})
  expect(operateSystems(closed,'bat-guard','forward')).toEqual(closed)
  expect(operateSystems(closed,'bat','back')).toEqual(closed)
  const open=operateSystems(closed,'bat-guard','back')
  expect(open).toMatchObject({guardOpen:true,battery:true})
  expect(operateSystems(open,'bat-guard','back')).toEqual(open)
  const off=operateSystems(open,'bat','back')
  expect(off).toMatchObject({guardOpen:true,battery:false})
  expect(operateSystems(off,'bat-guard','back')).toEqual(off)
  expect(operateSystems(off,'bat-guard','forward')).toEqual(closed)
})
