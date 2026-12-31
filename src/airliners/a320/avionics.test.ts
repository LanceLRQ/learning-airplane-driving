import { expect, test, vi } from 'vitest'
import { initialAvionics, operateAvionics, avionicsReadings, type Avionics } from './avionics'
import { createActor } from 'xstate'
import { avionicsLesson, nextAvionicsCheck, type Exercise } from './avionicsLesson'
import { systemPower } from './systems'
import { display } from './instruments'
import { locatePart } from './cockpit'
import { feedback, keyToNode } from './avionicsInput'

function use(s:Avionics,...steps:string[]) {
  for(const step of steps) {
    if(step.startsWith('=')) {
      for(const char of step.slice(1)) s=operateAvionics(s,'mcdu-'+(char==='/'?'slash':char.toLowerCase()))
    } else s=operateAvionics(s,step.endsWith('-')?step.slice(0,-1):step,step.endsWith('-')?-1:1)
  }
  return s
}

test('冷舱没有可读证据，双电瓶不代替交流电源，自检后才能录入',()=>{
  const cold=initialAvionics('A')
  expect(cold.pendingChange).toBe(false)
  const batteries=use(cold,'bat-1','bat-2')
  const test=use(batteries,'ext-pwr')
  for(const state of [cold,batteries,test]) {
    expect(avionicsReadings(state)).toBeUndefined()
    expect(feedback('mcdu',state)).toBe(state===test?'MCDU · SELF TEST':'MCDU · 未受电')
    expect(use(state,'mcdu-init','=AB521','mcdu-l3','rmp-swap','xpdr-5')).toEqual(state)
  }
  const ready=use(test,'advance')
  expect(avionicsReadings(ready)).toMatchObject({page:'A/C STATUS',active:'122.800',code:'7000'})
  expect(avionicsReadings(use(ready,'ext-pwr'))).toBeUndefined()
})

test('暂存区输入切页保留，拒收错行，先清消息再修正字符，接受任意有效航班号',()=>{
  const pad=use(initialAvionics('B'),'mcdu-init','=AX9/','mcdu-data','mcdu-l4')
  expect(avionicsReadings(pad)).toMatchObject({page:'A/C STATUS',scratchpad:'AX9/'})
  const wrong=use(pad,'mcdu-init','mcdu-l4')
  expect(avionicsReadings(wrong)?.scratchpad).toBe('NOT ALLOWED')
  const malformed=use(wrong,'mcdu-clr','mcdu-l3')
  expect(avionicsReadings(malformed)?.scratchpad).toBe('FORMAT ERROR')
  expect(feedback('mcdu',malformed)).toBe('MCDU · INIT · FORMAT ERROR')
  expect(use(malformed,'mcdu-l3').flight).toBe(pad.flight)
  const clear=use(malformed,'mcdu-clr','mcdu-clr')
  expect(avionicsReadings(clear)?.scratchpad).toBe('AX9')
  const applied=use(clear,'=1','mcdu-l3')
  expect(applied.flight).toBe('AX91')
  expect(avionicsReadings(applied)?.scratchpad).toBe('')
  expect(use(applied,'=0123456789012345678901234').scratch).toBe('012345678901234567890123')
})

test('INIT 起讫接受课堂机场对，拒绝未知组合；换计划后清除旧离场，不修改 EFB 任务单',()=>{
  const first=initialAvionics('B')
  const wrong=use(first,'mcdu-init','=ABCD/EFGH','mcdu-r1')
  expect(avionicsReadings(wrong)?.scratchpad).toBe('NOT IN DATABASE')
  expect(feedback('mcdu',wrong)).toBe('MCDU · INIT · NOT IN DATABASE')
  expect(wrong.activePlan).toEqual(first.activePlan)
  const next=use(first,'mcdu-init','=XXAA/XXBB','mcdu-r1')
  expect(next.activePlan).toEqual({pair:'XXAA/XXBB',sid:'NONE'})
  expect(next.pendingChange).toBe(false)
  expect(next.brief).toEqual(first.brief)
})

test('临时计划与当前目标分开；切页、CLR 不撤销，ERASE 不生效，INSERT 只确认一次',()=>{
  const first=initialAvionics('B')
  expect(first.pendingChange).toBeTruthy()
  const erased=use(first,'mcdu-f-pln','mcdu-l6')
  expect(erased.pendingChange).toBe(false)
  expect(erased.activePlan).toEqual(first.activePlan)
  expect(avionicsReadings(erased)?.to).toBe('CEDAR')
  const proposed=use(erased,'mcdu-l1','mcdu-l1','mcdu-l5','mcdu-clr','mcdu-data','mcdu-f-pln')
  expect(avionicsReadings(proposed)).toMatchObject({page:'TMPY F-PLN',to:'CEDAR',preview:'NORTH'})
  expect(proposed.activePlan).toEqual(first.activePlan)
  expect(use(proposed,'mcdu-init','mcdu-r6').activePlan).toEqual(first.activePlan)
  const applied=use(proposed,'mcdu-r6')
  expect(avionicsReadings(applied)).toMatchObject({page:'F-PLN',to:'NORTH',preview:undefined})
  expect(use(applied,'mcdu-l6').activePlan).toEqual(applied.activePlan)
  expect(use(applied,'mcdu-l1','mcdu-l1','mcdu-l3','mcdu-l6').activePlan).toEqual(applied.activePlan)
})

test('MCDU 只报本页可见的 SID 与 TO，ND 始终读有效目标',()=>{
  const first=initialAvionics('B')
  expect(feedback('mcdu',first)).toContain('临时 SID RIVER2 · TO RIVER')
  expect(feedback('nd',first)).toBe('ND · CEDAR')
  for(const key of ['mcdu-init','mcdu-data','mcdu-l1']) {
    expect(feedback('mcdu',use(first,key))).not.toMatch(/SID|CEDAR|RIVER|NORTH/)
  }
  const list=use(first,'mcdu-l1','mcdu-l1','mcdu-l5')
  expect(feedback('mcdu',list)).toBe('MCDU · DEPARTURES · 已点读 · 临时 SID NORTH3')
  expect(feedback('mcdu-r6',use(list,'=X','mcdu-r6'))).toBe('MCDU R6 · DEPARTURES · NOT ALLOWED')
  const erased=use(list,'mcdu-l6')
  expect(feedback('mcdu-l6',erased)).toContain('有效 SID CEDAR1 · TO CEDAR')
  expect(feedback('mcdu-l6',use(erased,'mcdu-l6'))).toBe(feedback('mcdu-l6',erased))
  const applied=use(list,'mcdu-r6')
  expect(feedback('mcdu-r6',applied)).toContain('有效 SID NORTH3 · TO NORTH')
  expect(feedback('nd',applied)).toBe('ND · NORTH')
})

test('RMP 选台、旋转和交换各自独立，反转可恢复，关闭面板后双窗无读数',()=>{
  const initial=initialAvionics('B')
  const first=use(initial,'rmp-vhf1','rmp-outer','rmp-inner')
  expect(avionicsReadings(first)).toMatchObject({active:'122.800',standby:'125.025'})
  expect(avionicsReadings(use(first,'rmp-vhf2'))).toMatchObject({active:'125.700',standby:'125.125'})
  expect(avionicsReadings(use(first,'rmp-swap'))).toMatchObject({active:'125.025',standby:'122.800'})
  expect(avionicsReadings(use(first,'rmp-swap','rmp-swap','rmp-outer-','rmp-inner-'))?.standby).toBe('124.000')
  const off=use(first,'rmp-on')
  expect(avionicsReadings(off)?.active).toBeUndefined()
  expect(use(off,'rmp-outer','rmp-swap','rmp-vhf2')).toEqual(off)
  expect(avionicsReadings(use(off,'rmp-on'))?.active).toBe('122.800')
})

test('应答码保留前导零，拒绝 8/9，未满四位只显示待输入码，工作模式独立',()=>{
  const first=initialAvionics('B')
  expect(use(first,'xpdr-0')).toEqual(first)
  const cleared=use(first,'xpdr-clr')
  expect(avionicsReadings(cleared)?.code).toBe('----')
  const partial=use(cleared,'xpdr-0','xpdr-1','xpdr-8','xpdr-9')
  expect(avionicsReadings(partial)?.code).toBe('01--')
  expect(partial.code).toBe(first.code)
  expect(use(partial,'xpdr-clr','xpdr-clr').code).toBe(first.code)
  const final=use(partial,'xpdr-clr','xpdr-4','xpdr-0','xpdr-2')
  expect(final.code).toBe('0402')
  expect(final.mode).toBe(first.mode)
  const changed=use(final,'xpdr-switch1-')
  expect(changed.mode).toBe('AUTO')
  expect(changed.code).toBe('0402')
  expect(use(changed,'xpdr-7')).toEqual(changed)
  expect(use(changed,'xpdr-clr','xpdr-0','xpdr-0','xpdr-1','xpdr-7')).toMatchObject({code:'0017',editingCode:false,mode:'AUTO'})
})

function attempt(topic:Exercise,start:'A'|'B') {
  const actor=createActor(avionicsLesson,{input:{topic,start}}).start()
  return (...steps:string[])=>{
    for(const key of steps) {
      if(key.startsWith('?')) actor.send({type:'answer',choice:key.slice(1)})
      else actor.send({type:'touch',id:key.replace(/-$/,''),direction:key.endsWith('-')?-1:1})
    }
    return actor.getSnapshot().context
  }
}
const power=['bat-1','bat-2','ext-pwr','advance']

test('从真实页面点读资料；不接受失电点读或仅有暂存字符，改写有效行立即作废',()=>{
  const act=attempt('init','A')
  const choice='?SK241 · SIM 01 · 1013'
  const round=act('pfd','efb','mcdu',...power,'mcdu-init','mcdu-s','mcdu-k','mcdu-2','mcdu-4','mcdu-1','mcdu',choice)
  expect(round.complete).toBe(false)
  expect(round.seen.efb).toBeUndefined()
  expect(round.seen.scratch).toBe(true)
  expect(act('efb','pfd','mcdu-data','mcdu-l4','mcdu','mcdu-init','mcdu-l3',choice).complete).toBe(false)
  expect(act('mcdu',choice).complete).toBe(true)
  expect(act('mcdu-a','mcdu-l3',choice).complete).toBe(false)
  expect(act().seen.init).toBeUndefined()
})

test('错行消息未清时点屏不记预览，清消息后必须重新点读',()=>{
  const act=attempt('route','B')
  const wrong=act('efb','mcdu-f-pln','mcdu-l4','mcdu')
  expect(wrong.seen.preview).toBeUndefined()
  expect(feedback('mcdu',wrong.state)).toBe('MCDU · TMPY F-PLN · NOT ALLOWED')
  expect(act('mcdu-clr').seen.preview).toBeUndefined()
  expect(act('mcdu').seen.preview).toBe(true)
})

test('先看临时页、撤销，重改后只读有效页或只读 ND 都不通过，断电后重新读屏',()=>{
  const act=attempt('route','B')
  const answer='?NORTH3 · NORTH'
  const revise=['mcdu-l1','mcdu-l1','mcdu-l5']
  act('efb','mcdu','mcdu-l6','nd',...revise,'mcdu-f-pln','mcdu','mcdu-r6')
  expect(act('mcdu',answer).complete).toBe(false)
  expect(nextAvionicsCheck(act())?.target).toBe('nd')
  expect(act('nd','?CEDAR1 · CEDAR').complete).toBe(false)
  expect(act(answer).complete).toBe(true)
  expect(act('ext-pwr','ext-pwr','advance',answer).complete).toBe(false)
  expect(act().seen.nd).toBeUndefined()
})

test('直接确认目标但跳过撤销，或按错页面的 L6，都不算练过撤销',()=>{
  const act=attempt('route','A')
  act(...power,'efb','mcdu-f-pln','mcdu-l6','mcdu-l1','mcdu-l1','mcdu-l4','mcdu','mcdu-r6','mcdu','nd')
  expect(act().seen.erased).toBeUndefined()
  expect(act('?RIVER2 · RIVER').complete).toBe(false)
})

test('RMP 待用不算现用，误动另一部可以纠正；切台后旧双窗失效',()=>{
  const act=attempt('radio','B')
  const choice='?VHF2 · 124.100 / 125.700'
  act('efb','rmp-swap','rmp-vhf2','rmp-outer-','rmp-inner-')
  expect(act('rmp-stby','rmp',choice).complete).toBe(false)
  expect(act('rmp-swap','rmp','rmp-stby',choice).complete).toBe(false)
  expect(act('rmp-vhf1','rmp-swap','rmp-vhf2',choice).complete).toBe(false)
  expect(act('rmp-stby','rmp',choice).complete).toBe(true)
})

test('码窗不能代替工作模式，变更模式和输入新码后须重新读窗',()=>{
  const act=attempt('code','A')
  const choice='?0426 · AUTO'
  act(...power,'efb','xpdr-clr','xpdr-0','xpdr-4','xpdr-2','xpdr-6')
  expect(act('xpdr',choice).complete).toBe(false)
  expect(act('xpdr-switch1',choice).complete).toBe(false)
  expect(act('xpdr',choice).complete).toBe(true)
  expect(act('xpdr-2','xpdr-clr',choice).complete).toBe(false)
})

test('机上显示以同一份当前状态绘制，临时航线不提前覆盖 ND 的当前目标',({onTestFinished})=>{
  const labels:string[]=[]
  const lamps:number[]=[]
  const draw=()=>{}
  const context={canvas:{},beginPath:draw,stroke:draw,save:draw,restore:draw,clip:draw,moveTo:draw,lineTo:draw,fillRect:draw,
    fill:()=>lamps.push(1),closePath:draw,
    scale:draw,strokeRect:draw,setLineDash:draw,arc:draw,fillText:(value:string)=>labels.push(value)}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
  onTestFinished(()=>{vi.unstubAllGlobals()})
  function screen(name:string,s:Avionics) {
    labels.length=lamps.length=0
    display(name,systemPower(s),s).dispose()
    return [...labels]
  }
  const b=initialAvionics('B')
  expect(screen('efb',b)).toEqual(expect.arrayContaining(['AB508','NORTH3','5031']))
  expect(screen('pfd',b)).toContain('QNH 1021')
  expect(screen('qnh',b)).toContain('1021')
  expect(screen('mcdu',b)).toEqual(expect.arrayContaining(['TMPY F-PLN','RIVER2','*ERASE','INSERT*']))
  expect(screen('nd',b)).toEqual(expect.arrayContaining(['CEDAR','RIVER']))
  const next=use(b,'mcdu-r6')
  expect(screen('nd',next)).not.toContain('CEDAR')
  expect(screen('mcdu',next)).not.toContain('*ERASE')
  expect(screen('mcdu',use(b,'mcdu-init','=FT12'))).toContain('FT12')
  expect(avionicsReadings(use(b,'rmp-vhf2'))?.active).toBe('125.700')
  screen('rmp',use(b,'rmp-vhf2'))
  expect(lamps.length).toBe(2+5+5+1+3+6+6)
  expect(avionicsReadings(use(b,'xpdr-clr','xpdr-0','xpdr-4'))?.code).toBe('04--')
  screen('xpdr',use(b,'xpdr-clr','xpdr-0','xpdr-4'))
  expect(lamps.length).toBe(6+4+1+1)
})

test('查词定位对应行选、内外圈、双窗和模式旋钮，保留另一侧命中',()=>{
  for(const [term,node] of [
    ['MCDU L3','mcdu-l3'],['R1','mcdu-r1'],['INSERT*','mcdu-r6'],['*ERASE','mcdu-l6'],
    ['VHF 2','rmp-vhf2'],['待用','rmp-stby'],['RMP 内圈','rmp-inner'],['RMP 外圈','rmp-outer'],
    ['换频','rmp-swap'],['应答机模式','xpdr-switch1'],['ATC CLR','xpdr-clr']
  ]) expect(locatePart(term)?.view.node,term).toBe(node)
})

test('同心调谐轴分别跟手，换频与切台不移动旋钮，关闭时屏幕不接收调谐输入',()=>{
  const radio=use(initialAvionics('B'),'rmp-outer','rmp-outer','rmp-inner-')
  expect(radio.turns).toEqual({outer:2,inner:-1})
  expect(use(radio,'rmp-swap','rmp-vhf2').turns).toEqual(radio.turns)
  const off=use(radio,'rmp-on')
  expect(use(off,'rmp-inner').radios).toEqual(off.radios)
})

test('字母、数字和退格只投向当前设备；行选不占用视角键或浏览器命令',()=>{
  function press(target:string,key:string,ctrlKey=false,altKey=false,shiftKey=false) {
    return keyToNode(target,{key,ctrlKey,altKey,shiftKey,metaKey:false,code:'Digit'+key})
  }
  expect(press('mcdu','s')).toBe('mcdu-s')
  expect(press('mcdu','9')).toBe('mcdu-9')
  expect(press('mcdu','/')).toBe('mcdu-slash')
  expect(press('mcdu','Backspace')).toBe('mcdu-clr')
  expect(press('mcdu','3',false,false,true)).toBe('mcdu-l3')
  expect(press('mcdu','6',false,true)).toBe('mcdu-r6')
  expect(press('xpdr','5')).toBe('xpdr-5')
  expect(press('xpdr','8')).toBeUndefined()
  expect(press('xpdr','Backspace')).toBe('xpdr-clr')
  for(const key of ['ArrowUp',']','Home','Enter','-','+']) expect(press('mcdu',key)).toBeUndefined()
  expect(press('mcdu','r',true)).toBeUndefined()
  expect(press('efb','1')).toBeUndefined()
})

test('误确认后若未预览目标就按 INSERT，不得借之前的撤销记录通过',()=>{
  const act=attempt('route','B')
  act('efb','mcdu','mcdu-l6','mcdu-l1','mcdu-l1','mcdu-l5','mcdu-r6','mcdu','nd')
  expect(act('?NORTH3 · NORTH').complete).toBe(false)
  act('mcdu-l1','mcdu-l1','mcdu-l3','mcdu','mcdu-r6','mcdu-l1','mcdu-l1','mcdu-l5','mcdu','mcdu-r6','nd','mcdu')
  expect(act('?NORTH3 · NORTH').complete).toBe(true)
})

test('另一组起点也可完成四课，顺序不限定，切换前确认与改正均需本人操作',()=>{
  const code=attempt('code','B')
  expect(code('xpdr-switch1-','xpdr-switch1-','xpdr-clr','xpdr-5','xpdr-0','xpdr-3','xpdr-1','xpdr','efb','?5031 · STBY').complete).toBe(true)
  const radio=attempt('radio','A')
  expect(radio(...power,'rmp-outer','rmp-inner','rmp-swap','rmp','rmp-stby','efb','?VHF1 · 125.025 / 122.800').complete).toBe(true)
  const init=attempt('init','B')
  init('mcdu-init','mcdu-a','mcdu-b','mcdu-5','mcdu-0','mcdu-8','mcdu','mcdu-l3','mcdu','pfd','mcdu-data','mcdu-l4','mcdu','efb')
  expect(init('mcdu-init','?AB508 · SIM 02 · 1021').complete).toBe(true)
  const route=attempt('route','A')
  route(...power,'efb','mcdu-f-pln','mcdu-l1','mcdu-l1','mcdu-l5','mcdu','mcdu-l6')
  expect(route('mcdu-l1','mcdu-l1','mcdu-l4','mcdu','mcdu-r6','nd','mcdu','?RIVER2 · RIVER').complete).toBe(true)
})

test('离场生效后误回 DEPARTURES，带练引导返回有效页取证，无须重选航线',()=>{
  const act=attempt('route','B')
  act('efb','mcdu','mcdu-l6','mcdu-l1','mcdu-l1','mcdu-l5','mcdu','mcdu-r6')
  const away=act('mcdu-l1','mcdu-l1')
  expect(away.state.terminal).toBe('DEPARTURES')
  expect(nextAvionicsCheck(away)?.target).toBe('mcdu-f-pln')
  expect(nextAvionicsCheck(act('mcdu-f-pln'))?.target).toBe('mcdu')
  expect(act('nd','?NORTH3 · NORTH').complete).toBe(false)
  expect(act('mcdu','?NORTH3 · NORTH').complete).toBe(true)
})
