import { expect, test } from 'vitest'
import { engineDisplay, initialEngines, operateEngines, type EngineAction, type Engines, type EngineStart } from './engines'
import { systemIndications } from './systems'
import { createActor } from 'xstate'
import { engineBrief, engineComplete, engineLesson, engineReading, nextEngineCheck } from './engineLesson'

function run(s:Engines,...ids:EngineAction[]) {
  return ids.reduce((state,id)=>operateEngines(state,id),s)
}

test('冷舱双发停机。无电、自检、错页不读数，供电本身不会启动',()=>{
  const cold=initialEngines('cold')
  expect(cold.right.phase).toBe('stopped')
  expect(engineDisplay(cold)).toBeNull()
  const test=run(cold,'grd-pwr','mfd-eng')
  expect(engineDisplay(test)).toBeNull()
  const powered=run(test,'advance')
  expect(engineDisplay(powered)).toMatchObject({primary:[{n2:0,ff:0},{n2:0,ff:0}],oil:null})
  const eng=run(powered,'mfd-eng')
  expect(engineDisplay(eng)?.oil).toEqual([0,0])
  expect(run(eng,'mfd-sys')).toMatchObject({eng:false,sys:true})
  expect(run(eng,'grd-off')).toMatchObject({eng:false,sys:false})
})

test('2 号 GRD 只开本侧启动活门，预转与供油后燃烧各有读数，稳定后脱开。1 号仍为零',()=>{
  const start=run(initialEngines('ready'),'eng-start-2')
  expect(start.right).toMatchObject({phase:'motoring',grd:true,idle:false})
  expect(engineDisplay(start)?.primary).toMatchObject([{valve:false,n2:0},{valve:true,motoring:true,ff:0}])
  const ready=run(start,'advance','advance')
  expect(ready.right.phase).toBe('ready')
  expect(engineDisplay(ready)!.primary[1].n2).toBeGreaterThan(engineDisplay(start)!.primary[1].n2)
  expect(engineDisplay(ready)?.primary[1]).toMatchObject({valve:true,motoring:false,ff:0})
  const firing=run(ready,'start-2')
  expect(firing.right.phase).toBe('igniting')
  expect(engineDisplay(firing)!.primary[1].ff).toBeGreaterThan(0)
  expect(engineDisplay(firing)!.primary[1].egt).toBeGreaterThan(engineDisplay(ready)!.primary[1].egt)
  const steady=run(firing,'advance','mfd-eng')
  expect(steady.right).toMatchObject({phase:'running',grd:false,idle:true})
  expect(engineDisplay(steady)?.primary).toMatchObject([{n1:0,n2:0,ff:0},{valve:false}])
  expect(engineDisplay(steady)!.oil![1]).toBeGreaterThan(0)
  expect(engineDisplay(steady)!.primary[1].n1).toBeGreaterThan(engineDisplay(firing)!.primary[1].n1)
  expect(run(steady,'eng-start-2').right).toEqual(steady.right)
  expect(start.right.phase).toBe('motoring')
})

test('隔离阀关闭，右侧已请求但未预转；开放气路后再次读数，左发保持稳定',()=>{
  const blocked=run(initialEngines('right'),'advance')
  expect(blocked.right).toMatchObject({grd:true,phase:'stopped'})
  expect(engineDisplay(blocked)?.primary[1]).toMatchObject({n2:0,ff:0,valve:false})
  const restored=run(blocked,'isolation','isolation','advance','start-2','advance')
  expect(restored.right.phase).toBe('running')
  expect(restored.left).toEqual(blocked.left)
  expect(blocked.left.phase).toBe('running')
})

test('1 号缺引气、提前 IDLE、拨错侧和失去气源不能靠推进通过。纠正后可重启',()=>{
  const left=initialEngines('left')
  expect(left.left).toMatchObject({grd:true,phase:'stopped'})
  const early=run(left,'start-1','apu-bleed','advance')
  expect(early.left).toMatchObject({phase:'stopped',idle:true})
  const restored=run(early,'start-1')
  expect(restored.left.phase).toBe('motoring')
  const lost=run(restored,'advance','start-1','apu-bleed','advance')
  expect(lost.left.phase).toBe('stopped')
  expect(lost.right.phase).toBe('running')
  const wrong=run(initialEngines('ready'),'eng-start-1','advance','start-2','advance')
  expect(wrong.left.phase).toBe('ready')
  expect(wrong.right.phase).toBe('stopped')
  expect(run(wrong,'start-2','start-1','advance').left.phase).toBe('running')
})

test('一侧两只主泵均未开时燃油流量不建立。修正选泵并重拨，关断后流量先归零、转速后回落',()=>{
  const noFuel=run(initialEngines('ready'),'fuel-fwd-1','fuel-aft-1','eng-start-1','advance','start-1','advance')
  expect(engineDisplay(noFuel)?.primary[0].ff).toBe(0)
  expect(noFuel.left.phase).not.toBe('running')
  const fired=run(noFuel,'start-1','fuel-fwd-1','advance','start-1','advance')
  expect(fired.left.phase).toBe('running')
  const cutoff=run(fired,'start-1')
  expect(cutoff.left.phase).toBe('stopping')
  expect(engineDisplay(cutoff)?.primary[0].ff).toBe(0)
  expect(engineDisplay(cutoff)!.primary[0].n2).toBeGreaterThan(0)
  expect(run(cutoff,'advance').left.phase).toBe('stopped')
})

test('显式方向到限位不反向，停车灯跟随按下刹车后的拉柄和电瓶供给',()=>{
  let s=initialEngines('ready')
  s=operateEngines(s,'eng-start-1','forward')
  expect(s.left.grd).toBe(false)
  s=operateEngines(s,'eng-start-1','back')
  expect(operateEngines(s,'eng-start-1','back').left.grd).toBe(true)
  expect(operateEngines(s,'eng-start-1','forward').left.grd).toBe(false)
  for(const [side,id] of [['left','start-1'],['right','start-2']] as const) {
    expect(operateEngines(s,id,'forward')[side].idle).toBe(false)
    const raised=operateEngines(s,id,'back')
    expect(raised[side].idle).toBe(true)
    expect(operateEngines(raised,id,'back')[side].idle).toBe(true)
    expect(operateEngines(raised,id,'forward')[side].idle).toBe(false)
  }
  const parked=operateEngines(s,'parking-brake','back')
  expect(parked.brake).toBe(true)
  expect(operateEngines(parked,'parking-brake','back').brake).toBe(true)
  expect(engineReading(parked,'park-light')).toBe('亮')
  expect(engineReading(operateEngines(parked,'parking-brake','forward'),'park-light')).toBe('灭')
})


function lesson(input:EngineStart) {
  const actor=createActor(engineLesson,{input}).start()
  const read=()=>actor.getSnapshot().context
  return {
    read,
    press(id:EngineAction,step?:'back'|'forward') {actor.send({type:'touch',id,step})},
    touch(...ids:EngineAction[]) {for(const id of ids) actor.send({type:'touch',id})},
    answer(choice:number) {
      const state=read().state
      actor.send({type:'answer',choice})
      expect(read().state).toBe(state)
      return engineComplete(read())
    },
    reset() {actor.send({type:'reset',start:input})}
  }
}

test('无电驻车灯与无效内屏不能取证，电瓶能独立点亮驻车灯。ENG 页和 SYS 页读回不同',()=>{
  const s=run(initialEngines('cold'),'parking-brake')
  expect(engineReading(s,'park-light')).toBeUndefined()
  expect(engineReading(s,'nd')).toBeUndefined()
  const bat=run(s,'bat-guard')
  expect(engineReading(bat,'park-light')).toBe('亮')
  expect(engineReading(run(bat,'grd-pwr'),'nd')).toBeUndefined()
  const eng=run(bat,'grd-pwr','advance','mfd-eng')
  expect(engineReading(eng,'right-nd')).toContain('OIL PRESS')
  expect(engineReading(run(eng,'mfd-sys'),'right-nd')).toContain('HYD PRESS')
  expect(engineReading(run(eng,'mfd-eng'),'right-nd')).toBeUndefined()
})

test('燃烧尚未稳定、只读一块内屏、改选 SYS 均不能用作成功取证',()=>{
  const a=lesson('ready')
  a.touch('eng-start-2','advance','start-2','advance','eng-start-1','advance','start-1','nd','mfd-eng','right-nd')
  expect(a.answer(1)).toBe(false)
  a.touch('advance','nd')
  expect(a.answer(1)).toBe(false)
  a.touch('mfd-sys','right-nd')
  expect(a.answer(1)).toBe(false)
  a.touch('mfd-eng','right-nd')
  expect(a.answer(0)).toBe(false)
  expect(a.answer(1)).toBe(true)
  const r=a.read()
  a.touch('start-1','advance','nd')
  expect(a.answer(1)).toBe(false)
  expect(r.state.left.phase).toBe('running')
  a.reset()
  expect(a.read().history).toEqual([])
  expect(a.read().state.left.phase).toBe('stopped')
})

test('左发缺引气和右发隔离样例成对纠正。排故前读数不能当作恢复后的证据',()=>{
  const a=lesson('left')
  a.touch('nd','duct-press','apu-bleed','advance','start-1','advance','nd','mfd-eng','right-nd')
  expect(a.answer(2)).toBe(false)
  a.touch('duct-press')
  expect(a.answer(2)).toBe(true)
  const b=lesson('right')
  b.touch('nd','duct-press','isolation','advance','start-2','advance','nd','mfd-eng','right-nd')
  expect(b.answer(0)).toBe(false)
  b.touch('duct-press')
  expect(b.answer(2)).toBe(false)
  expect(b.answer(0)).toBe(true)
  b.touch('apu-bleed','bleed-1','bleed-2','duct-press')
  expect(b.answer(0)).toBe(false)
})

test('发动机接入必须稳定，混供只改变同侧。两台发电机接入后，APU 停机不造成自检、失压或屏幕掉电',()=>{
  const idle=run(initialEngines('ready'),'gen-1','gen-2')
  expect(systemIndications(idle).lamps).toMatchObject({'gen-off-1':true,'gen-off-2':true})
  const left=run(initialEngines('running'),'gen-1')
  expect(left.apuGen).toEqual([false,true])
  expect(systemIndications(left).lamps).toMatchObject({'gen-off-1':false,'gen-off-2':true,'apu-off-bus':false,'drive-1':false,'drive-2':false})
  const both=run(left,'gen-2','apu-bleed','apu','advance','pack-1','pack-2','mfd-sys')
  expect(both.apu).toBe('off')
  expect(systemIndications(both)).toMatchObject({readable:true,hyd:[3000,2980],packs:[true,true],lamps:{
    'source-1':false,'source-2':false,'hyd-low-0':false,'hyd-low-3':false,'gen-off-1':false,'gen-off-2':false}})
  const one=run(both,'start-1')
  expect(systemIndications(one)).toMatchObject({readable:true,hyd:[0,2980],lamps:{'source-1':true,'gen-off-1':true,'transfer-1':false}})
  const none=run(one,'start-2')
  expect(systemIndications(none).readable).toBe(false)
  expect(none.sys).toBe(false)
  expect(run(none,'gpu','grd-pwr').selfTest).toBe(true)
  const back=run(left,'apu-gen-1')
  expect(back.left.gen).toBe(false)
  expect(back.apuGen).toEqual([true,true])
  const gpu=run(both,'gpu','grd-pwr')
  expect(gpu).toMatchObject({externalInUse:true,left:{gen:false},right:{gen:false}})
  expect(systemIndications(gpu).lamps).toMatchObject({'gen-off-1':true,'gen-off-2':true})
})

test('仅有发电机选择与系统压力，仍须核实两侧灯和管压。错误可修正，撤选后旧灯读回失效',()=>{
  const a=lesson('running')
  a.touch('gen-2','gen-1','apu-bleed','apu','advance','pack-1','pack-2','hyd-1','hyd-2','mfd-sys','right-nd','nd')
  a.press('isolation','back')
  a.touch('gen-off-1','duct-press')
  expect(a.answer(2)).toBe(false)
  a.touch('gen-off-2')
  expect(a.answer(2)).toBe(true)
  a.press('gen-1','back')
  a.touch('gen-1')
  expect(a.answer(2)).toBe(false)
  a.touch('gen-off-1')
  expect(a.answer(2)).toBe(true)
})

test('停稳后驻车与灯窗分开，外电维持短停，两台关断但未停转不算成功。主屏读数与停转分别复核',()=>{
  const a=lesson('turn')
  a.touch('parking-brake','gpu','grd-pwr','start-1','start-2','nd','pfd')
  expect(a.answer(1)).toBe(false)
  a.touch('advance','nd','pfd','beacon')
  expect(a.answer(1)).toBe(false)
  a.touch('park-light')
  expect(a.answer(1)).toBe(true)
  a.touch('gpu')
  expect(a.answer(1)).toBe(false)
})

test('直接断电不能假装全机关车。恢复留电读数，关两侧泵、空调、电源后再核对',()=>{
  const a=lesson('secure')
  a.touch('gpu','bat-guard','bat','nd','pfd','park-light')
  expect(a.answer(0)).toBe(false)
  a.touch('bat-guard','gpu','grd-pwr','advance','nd','pfd','park-light')
  for(const id of ['pack-1','pack-2'] as const) a.press(id,'back')
  a.touch('hyd-1','hyd-2','fuel-fwd-1','fuel-fwd-2','fuel-aft-1','grd-off','gpu','bat-guard','bat')
  expect(a.answer(0)).toBe(false)
  a.touch('fuel-aft-2')
  expect(a.answer(0)).toBe(true)
})

test('同一架冷舱从准备到短停和结束使用，提示只观察，不会代拨或生成读数',()=>{
  const a=lesson('cold')
  const initial=a.read()
  expect(nextEngineCheck(initial)).toBeDefined()
  expect(a.read()).toBe(initial)
  expect(a.answer(2)).toBe(false)
  a.touch('bat-guard','grd-pwr','apu','advance','apu-gen-1','apu-gen-2','apu-bleed','beacon','fuel-fwd-1','fuel-fwd-2','fuel-aft-1','fuel-aft-2')
  for(const id of ['pack-1','pack-2'] as const) a.press(id,'back')
  a.touch('eng-start-1','advance','start-1','advance','eng-start-2','advance','start-2','advance','nd','mfd-eng','right-nd')
  expect(a.read().stage).toBe('post')
  a.touch('gen-1','gen-2','apu-bleed','apu','advance','pack-1','pack-2','hyd-1','hyd-2')
  a.press('isolation','back')
  a.touch('gen-off-2','gen-off-1','duct-press','mfd-sys','right-nd','nd')
  expect(a.read().stage).toBe('turn')
  a.touch('parking-brake','park-light','grd-pwr','start-2','start-1','advance','beacon','nd','pfd')
  expect(a.read().stage).toBe('secure')
  expect(a.answer(2)).toBe(false)
  for(const id of ['pack-1','pack-2'] as const) a.press(id,'back')
  a.touch('hyd-1','hyd-2','fuel-fwd-1','fuel-fwd-2','fuel-aft-1','fuel-aft-2','grd-off','gpu','bat-guard','bat')
  expect(a.answer(2)).toBe(true)
  expect(a.read().state).toMatchObject({battery:false,externalInUse:false,left:{phase:'stopped'},right:{phase:'stopped'}})
})

test('点读实物只做观察。失去最后一路交流时需退出 ENG 页，恢复供电仍需重新选页',()=>{
  const s=run(initialEngines('turn'),'mfd-eng')
  for(const id of ['nd','pfd','park-light','gen-off-1','right-nd'] as const) expect(operateEngines(s,id),id).toBe(s)
  expect(s.eng).toBe(true)
  const dark=run(s,'start-2','start-1')
  expect(dark.eng).toBe(false)
  const powered=run(dark,'gpu','grd-pwr','advance')
  expect(engineReading(powered,'right-nd')).toBeUndefined()
})

test('双发已稳定但误关 APU 后失电，能在本题原地恢复读数。不能把黑屏当作读回',()=>{
  const a=lesson('ready')
  a.touch('eng-start-1','advance','start-1','advance','eng-start-2','advance','start-2','advance','apu','advance','nd','right-nd')
  expect(a.answer(1)).toBe(false)
  expect(nextEngineCheck(a.read())?.target).toBe('gen-1')
  a.touch('gen-1','advance','nd','mfd-eng','right-nd')
  expect(a.answer(1)).toBe(true)
})

test('短停必须重读停转后的主屏，在发动机仍运转时的点读只说明当时有电',()=>{
  const a=lesson('turn')
  a.touch('gpu','grd-pwr','parking-brake','park-light','pfd','start-2','start-1','advance','nd','beacon')
  expect(a.answer(1)).toBe(false)
  a.touch('pfd')
  expect(a.answer(1)).toBe(true)
})

test('留电短停读回后再次移动启动手柄，原证据失效',()=>{
  const a=lesson('secure')
  a.touch('park-light','nd','pfd')
  expect(a.read().parked).toBe(true)
  a.touch('start-2','start-2')
  expect(a.read().parked).toBe(false)
})

test('动力状态、泵低压与供油阀灯相互独立。发动机驱动的压力不冒充电泵输出',()=>{
  const stable=initialEngines('running')
  const i=systemIndications(stable)
  expect(i.lamps).toMatchObject({'valve-1-0':false,'valve-2-1':false,'hyd-low-0':false,'hyd-low-1':true})
  expect(systemIndications(run(stable,'start-1','hyd-1')).lamps).toMatchObject({'valve-1-1':true,'valve-2-0':false,'hyd-low-0':true,'hyd-low-1':false})
})

test('复练题明确目标侧和待取证的页面，排故题面不能提前点破气源故障，整套题根据实际阶段展示任务',()=>{
  const left=engineBrief(lesson('left').read())
  const right=engineBrief(lesson('right').read())
  expect(left.task).toContain('1 号')
  expect(right.task).toContain('2 号')
  expect(left.task).not.toContain('APU 引气')
  expect(right.task).not.toContain('隔离阀')
  expect(right.task).toContain('管压')
  expect(engineBrief(lesson('cold').read()).task).toContain('BAT')
  expect(engineBrief(lesson('turn').read()).task).toContain('PFD')
})

test('冷舱全程漏做启动阶段的 PACK 关断，即使最后断电前补关两侧也无法通过',()=>{
  const a=lesson('cold')
  a.touch('bat-guard','grd-pwr','apu','advance','apu-gen-1','apu-gen-2','apu-bleed','beacon','fuel-fwd-1','fuel-fwd-2','fuel-aft-1','fuel-aft-2')
  a.touch('eng-start-2','advance','start-2','advance','eng-start-1','advance','start-1','advance','nd','mfd-eng','right-nd')
  expect(a.read().state.left.phase).toBe('running')
  expect(a.read().state.right.phase).toBe('running')
  expect.soft(a.read().stage).toBe('start')
  a.touch('gen-1','gen-2','apu-bleed','apu','advance','hyd-1','hyd-2')
  a.press('isolation','back')
  a.touch('gen-off-2','gen-off-1','duct-press','mfd-sys','right-nd','nd')
  a.touch('parking-brake','park-light','grd-pwr','start-2','start-1','advance','beacon','nd','pfd')
  a.press('pack-1','back')
  a.press('pack-2','back')
  a.touch('hyd-1','hyd-2','fuel-fwd-1','fuel-fwd-2','fuel-aft-1','fuel-aft-2','grd-off','gpu','bat-guard','bat')
  expect(a.answer(2)).toBe(false)
})

test('启动后才补关 PACK 会保留两发实际状态，须重新演示准备与分侧启动',()=>{
  const a=lesson('cold')
  a.touch('bat-guard','grd-pwr','apu','advance','apu-bleed','beacon','fuel-fwd-1','fuel-fwd-2','fuel-aft-1','fuel-aft-2')
  a.press('pack-2','back')
  a.touch('eng-start-1','advance','start-1','advance','eng-start-2','advance','start-2','advance','nd','mfd-eng','right-nd')
  expect(nextEngineCheck(a.read())?.target).toBe('pack-1')
  a.press('pack-1','back')
  expect(nextEngineCheck(a.read())?.hint).toContain('PACK')
  expect(a.read().state).toMatchObject({left:{phase:'running'},right:{phase:'running'}})
  a.touch('start-1','start-2','advance','eng-start-2','advance','start-2','advance','eng-start-1','advance','start-1','advance','nd','right-nd')
  expect(a.read().stage).toBe('post')
})

for(const [target,source,lever,index] of [['left','start-2','start-1',0],['right','start-1','start-2',1]] as const) {
  test(target+' 预转完全依赖对侧时，供气发关断当次立即失压、收起启动活门提示。APU 供气时仍可继续',()=>{
    const base=initialEngines(target)
    const single=target==='right'?run(base,'apu-bleed'):base
    const spooling=run(single,'isolation')
    const ready=run(spooling,'advance')
    expect(ready[target].phase).toBe('ready')
    expect(engineDisplay(ready)?.primary[index].valve).toBe(true)
    for(const sample of [spooling,ready]) {
      const off=run(sample,source)
      expect(systemIndications(off).duct).toEqual([0,0])
      expect.soft(off[target].phase).toBe('stopped')
      expect.soft(engineDisplay(off)?.primary[index]).toMatchObject({n2:0,valve:false,motoring:false})
    }
    const lost=run(ready,lever,source)
    expect.soft(lost[target].phase).toBe('stopping')
    expect.soft(engineDisplay(lost)?.primary[index]).toMatchObject({ff:0,valve:false})
    const backup=run(ready,'apu-bleed',source)
    expect(backup[target].phase).toBe('ready')
    expect(run(backup,lever,'advance')[target].phase).toBe('running')
    const restart=run(ready,source,'apu-bleed')
    expect(restart[target].phase).toBe('motoring')
    expect(run(restart,'advance',lever,'advance')[target].phase).toBe('running')
  })
}

test('启动后检查换掉 APU 供气，即使左右管压读数相同也要重新点读',()=>{
  const a=lesson('running')
  a.touch('bleed-1','duct-press')
  const apu=engineReading(a.read().state,'duct-press')
  expect(apu).toBe('L 38 / R 36 PSI')
  a.touch('bleed-1','gen-2','gen-1','apu-bleed','apu','advance')
  a.press('isolation','back')
  a.touch('pack-2','pack-1','hyd-1','hyd-2','gen-off-1','gen-off-2','nd','mfd-sys','right-nd')
  expect(engineReading(a.read().state,'duct-press')).toBe(apu)
  expect(a.answer(2)).toBe(false)
  expect(nextEngineCheck(a.read())?.target).toBe('duct-press')
  a.touch('duct-press')
  expect(a.answer(2)).toBe(true)
})

test('两台电泵维持相同的 SYS 压力，停转时的副屏点读不能证明重启后的液压',()=>{
  const a=lesson('running')
  a.touch('hyd-1','hyd-2','mfd-sys','start-2','advance','right-nd')
  expect(a.read().state.right.phase).toBe('stopped')
  const stopped=engineReading(a.read().state,'right-nd')
  expect(stopped).toContain('A 3000 / B 2980 PSI')
  a.touch('eng-start-2','advance','start-2','advance','gen-2','gen-1','apu-bleed','apu','advance')
  a.press('isolation','back')
  a.touch('pack-2','pack-1','gen-off-1','gen-off-2','duct-press','nd')
  expect(a.read().state.right.phase).toBe('running')
  expect(engineReading(a.read().state,'right-nd')).toBe(stopped)
  expect(a.answer(2)).toBe(false)
  expect(nextEngineCheck(a.read())?.target).toBe('right-nd')
  a.touch('right-nd')
  expect(a.answer(2)).toBe(true)
})

test('分侧带练可改正重叠预转，须分别展示单发稳定和双发稳定',()=>{
  const a=lesson('ready')
  a.touch('eng-start-1','eng-start-2','advance','start-1','start-2','advance','nd','mfd-eng','right-nd')
  expect(a.answer(1)).toBe(false)
  a.touch('start-1','start-2','advance','eng-start-2','advance','start-2','advance','eng-start-1','advance','start-1','advance','nd','right-nd')
  expect(a.answer(1)).toBe(true)
})

test('短停带练恢复外电可以读到停转，完整交接仍需重做本段',()=>{
  const a=lesson('turn')
  a.touch('parking-brake','park-light','start-1','start-2','advance','gpu','grd-pwr','advance','nd','pfd','beacon')
  expect(a.answer(1)).toBe(false)
  expect(nextEngineCheck(a.read())?.hint).toContain('交流供电中断')
})

test('短停带练两发仍转时失去发电，复电后保留缺口，重置本题才能演示新的连续交接',()=>{
  const a=lesson('turn')
  a.press('gen-1','back')
  a.press('gen-2','back')
  a.touch('gen-1','advance','parking-brake','park-light','gpu','grd-pwr','start-1','start-2','advance','beacon','nd','pfd')
  expect.soft(a.answer(1)).toBe(false)
  expect.soft(nextEngineCheck(a.read())?.hint).toContain('重置本题')
  a.reset()
  a.touch('parking-brake','park-light','gpu','grd-pwr','start-1','start-2','advance','beacon','nd','pfd')
  expect(a.answer(1)).toBe(true)
})
