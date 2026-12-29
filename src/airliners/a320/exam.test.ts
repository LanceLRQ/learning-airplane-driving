import { expect, test } from 'vitest'
import { examCases, replayExam, retryActions, type ExamAction, type ExamId } from './exam'
import { loadExams, saveExam, clearExams, examPrefix } from './examLog'
import { isEngines } from './engines'
import { isAvionics } from './avionics'
import { isModes } from './modes'

test('独立重做与伴学',()=>{
  expect(examCases().length).toBe(6)
})

function play(id:ExamId,steps:string) {
  const actions:ExamAction[]=steps.trim().split(/\s+/).filter(Boolean).map(word=>{
    if(word.startsWith('?')) return {answer:Number(word.slice(1))}
    const [id,action]=word.split(':')
    return {id,action} as ExamAction
  })
  return replayExam(id,actions)
}

const prep='bat-2 bat-1 ext-pwr advance sd apu-master apu-start advance apu-bleed nav-logo beacon seat-belts ext-pwr gpu adirs-3 adirs-1 adirs-2 fuel-r1 fuel-r2 fuel-l1 fuel-l2 thrust-2 thrust-1 efb sd ecam-door sd ecam-fuel sd ecam-bleed sd ?1'
const dual='eng-mode eng-1 advance advance advance eng-2 advance advance advance ecam-eng sd ewd ?2'
const after='eng-mode apu-bleed apu-master speed-brake flaps trim-r rud-trim-reset rud-trim-read ecam-elec sd ecam-bleed sd ecam-hyd sd ecam-sts sd ewd ?0'
const parking='speed-brake flaps apu-master apu-start advance apu-bleed eng-2 advance eng-1 advance fuel-l1 fuel-l2 fuel-r1 fuel-r2 beacon seat-belts ecam-elec sd ecam-bleed sd ewd ?1'
const full=[prep,dual,after,parking].join(' ')
test('地面两题有不同机外条件与终态。不能跳过外电读回、双发稳定或关车',()=>{
  expect(play('ground-A',full.replace('advance sd','advance')).passed).toBe(false)
  expect(play('ground-A',full.replace('ecam-eng sd','ecam-eng')).passed).toBe(false)
  const a=play('ground-A',full)
  expect(a.passed).toBe(true)
  expect(a.state.apuOnline).toBe(true)
  expect(isEngines(a.state)&&a.state.right.phase).toBe('off')
  expect(play('ground-B','gpu '+full).passed).toBe(false)
  const b=play('ground-B','gpu '+full+' adirs-3 adirs-2 adirs-1 nav-logo apu-bleed apu-master bat-2 bat-1 ?2')
  expect(b.passed).toBe(true)
  expect(b.state.bat1||b.state.apuOnline).toBe(false)
})
test('未成的启动请求可纠正，回放时保留错误证据，原起点和补练起点不同',()=>{
  const actions=prep+' apu-bleed eng-mode eng-2 ?2'
  const r=play('ground-A',actions)
  expect(isEngines(r.state)&&r.state.right.phase).toBe('blocked')
  expect(r.pending?.target).toBe('apu-bleed')
  expect(play('ground-A','').state.bat1).toBe(false)
  const fixed=play('ground-A',actions+' apu-bleed eng-2 '+dual.slice(9)+' '+after+' '+parking)
  expect(fixed.passed).toBe(true)
  expect(fixed.frames[r.frames.length-1].state).toEqual(r.state)
  expect(fixed.frames[r.frames.length-1].issue?.target).toBe('apu-bleed')
  expect(fixed.frames[r.frames.length-1].fixedAt).toBe(r.frames.length+1)
  expect(fixed.frames[r.frames.length-2].fixedAt).toBeGreaterThan(r.frames.length+2)
})

const initA='efb pfd mcdu-data mcdu-l4 mcdu mcdu-init mcdu-1 mcdu mcdu-l3 mcdu ?1'
const routeA='mcdu-f-pln mcdu-l1 mcdu-l1 mcdu-l2 mcdu mcdu-l6 mcdu-l1 mcdu-l1 mcdu-l4 mcdu mcdu-r6 mcdu nd ?0'
const radioA='rmp-outer:right rmp-inner:right rmp-swap rmp-stby rmp ?2'
const codeA='xpdr-clr xpdr-0 xpdr-4 xpdr-2 xpdr-6 xpdr-switch1:right xpdr ?1'
const avA=[initA,routeA,radioA,codeA].join(' ')
const avB='efb mcdu mcdu-l6 mcdu-l1 mcdu-l1 mcdu-l5 mcdu mcdu-r6 mcdu nd ?1 pfd mcdu-data mcdu-l4 mcdu mcdu-init mcdu-a mcdu-b mcdu-5 mcdu-0 mcdu-8 mcdu mcdu-l3 mcdu ?2 rmp-vhf2 rmp-outer:left rmp-inner:left rmp-swap rmp rmp-stby ?0 xpdr-clr xpdr-5 xpdr-0 xpdr-3 xpdr-1 xpdr-switch1:left xpdr-switch1:left xpdr ?2'
test('航电 A 保留暂存，B 已有临时离场。撤销、重改、有效页与真实电台、应答机缺一不可',()=>{
  const a=play('avionics-A','')
  expect(isAvionics(a.state)&&a.state.scratch).toBe('SK24')
  const b=play('avionics-B','')
  expect(isAvionics(b.state)&&b.state.pendingChange).toBe('RIVER2')
  for(const missing of ['mcdu-l6','nd','mcdu-r6','rmp-swap','xpdr-clr','xpdr-0','mcdu-l3']) {
    expect(play('avionics-A',avA.replace(missing,'')).passed).toBe(false)
  }
  expect(play('avionics-A',avA).passed).toBe(true)
  expect(play('avionics-A',avA+' rmp-swap').passed).toBe(false)
  expect(play('avionics-A',avA.replace('mcdu-1','mcdu-2 mcdu-l4 mcdu-clr mcdu-clr mcdu-1')).passed).toBe(true)
  expect(play('avionics-B',avB).passed).toBe(true)
})
const intercept='hdg:right hdg:right lateral '+ 'tick '.repeat(11)+'lateral ?0'
const transfer='ap-disc disc-1 status ap-1 athr status ap-disc status disc-2 fd status ?1'
const vertical='alt:left alt:left alt:pull vertical alt:push vertical thrust '+'tick '.repeat(6)+'vertical '+'tick '.repeat(5)+'vertical ?2'
test('模式只接受正确的列和状态。旋错、错轴、漏读截获或只凭 AP 断开灯不通过',()=>{
  const a=play('modes-A',intercept+' '+transfer)
  expect(a.passed).toBe(true)
  expect(isModes(a.state)&&a.state.navActive).toBe(true)
  expect(a.state.nav).toBe(true)
  expect(play('modes-A',intercept.replace('hdg:right','')+' '+transfer).passed).toBe(false)
  expect(play('modes-A',intercept.replace('lateral','status')+' '+transfer).passed).toBe(false)
  expect(play('modes-A',intercept+' '+transfer.replace('disc-2','athr')).passed).toBe(false)
  const b=vertical+' '+transfer.replace('ap-1','ap-2').replace('?1','?2')
  expect(play('modes-B',b).passed).toBe(true)
  expect(play('modes-B',b.replace('tick vertical tick','tick tick')).passed).toBe(false)
})

test('每次交卷单独保存并重新演算，坏记录和拒存可见，只清理本机型新考卷',()=>{
  const data=new Map([['old-c172','old'],['learning-airplane-driving:a320:engines:cold:solo','1']])
  const storage:Storage={
    get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,
    setItem:(k,v)=>{data.set(k,v)},removeItem:k=>{data.delete(k)},clear:()=>{throw Error()}
  }
  const log=play('modes-A',intercept+' '+transfer)
  for(const kind of ['solo','guided','retry'] as const)
    expect(saveExam({id:'modes-A',kind,actions:log.frames.map(f=>f.action)},storage)).toBe('')
  expect(loadExams(storage).records.map(r=>r.passed)).toEqual([true,true,true])
  data.set(examPrefix+'bad','{')
  data.set(examPrefix+'other',JSON.stringify({id:'modes-A',kind:'solo',actions:[{id:'__proto__'}]}))
  expect(loadExams(storage).warning).toContain('损坏')
  expect(loadExams(storage).records.length).toBe(3)
  storage.setItem=()=>{throw Error()}
  expect(saveExam({id:'ground-B',kind:'solo',actions:[]},storage)).toContain('未保存')
  expect(clearExams(storage)).toBe('')
  expect([...data.values()]).toEqual(['old','1'])
})

test('读回航段或高度之后，接管时改坏当前航向或纵向引导不能通过',()=>{
  expect(play('modes-A',intercept+' hdg:pull '+transfer).passed).toBe(false)
  expect(play('modes-B',vertical+' vs:push '+transfer.replace('ap-1','ap-2').replace('?1','?2')).passed).toBe(false)
})

test('从通过的末帧补练保留飞机和读屏证据，但不能带入先前的交卷结论',()=>{
  for(const [id,steps,answer] of [['ground-A',full,1],['avionics-A',avA,1],['modes-A',intercept+' '+transfer,1]] as const) {
    const passed=play(id,steps+' ?'+answer)
    expect(passed.passed,id).toBe(true)
    const actions=retryActions(passed.frames,passed.frames.length)
    const retry=replayExam(id,actions)
    expect(retry.state).toEqual(passed.state)
    expect(retry.pending).toBeUndefined()
    expect(retry.passed,id).toBe(false)
    expect(replayExam(id,[...actions,{answer}]).passed,id).toBe(true)
  }
})

test('地面复盘按遗漏的页键或屏面区分 ELEC、STS、ENG、上屏和方向舵数字窗',()=>{
  const prefix=prep+' '+dual+' '
  for(const [step,target,screen] of [
    ['ecam-elec sd','ecam-elec','sd'],['ecam-sts sd','ecam-sts','sd'],
    ['rud-trim-read','rud-trim-read','rud-trim-read'],['ewd','ewd','ewd']
  ]) {
    const missed=play('ground-A',prefix+after.replace(step,''))
    expect(missed.frames.at(-1)).toMatchObject({target,screen})
    expect(missed.screen).toBe(screen)
  }
  const missed=play('ground-A',prep+' '+dual.replace('ecam-eng sd','ecam-eng'))
  expect(missed.frames.at(-1)).toMatchObject({target:'sd',screen:'sd'})
  expect(missed.frames.find(f=>f.target==='ecam-eng')?.screen).toBe('sd')
  expect(missed.frames.find(f=>f.target==='efb')?.screen).toBe('efb')
  expect(missed.frames.find(f=>f.target==='eng-2')?.screen).toBe('ewd')
})

test('航电复盘按实际操作定位。改离场时误按行键读 MCDU，导航屏、电台待用窗、ATC 读各自设备',()=>{
  const r=play('avionics-B','efb mcdu-l4 mcdu-clr nd rmp-inner:right xpdr-5')
  expect(r.frames[1].issue?.hint).toContain('NOT ALLOWED')
  expect(r.frames.map(frame=>frame.screen)).toEqual(['efb','mcdu','mcdu','nd','rmp-stby','xpdr'])
  expect(r.frames[1].fixedAt).toBe(3)
  expect(play('avionics-B','efb mcdu-l4 ?1').screen).toBe('mcdu')
})

test('消息在 CLR 的现场解除；错答必须重新答对，操作不替代读回',()=>{
  const raw=play('avionics-A','mcdu-l4 mcdu-clr')
  expect(raw.frames[0].issue?.hint).toContain('NOT ALLOWED')
  expect(raw.frames[0].fixedAt).toBe(2)
  expect(isAvionics(raw.state)&&raw.state.scratch).toBe('SK24')
  const done=play('avionics-A','mcdu-l4 mcdu-clr '+avA)
  expect(done.frames[0].fixedAt).toBe(2)
  const wrong=play('avionics-A',avA.replace(/\?1$/,'?0 xpdr'))
  expect(wrong.frames.at(-2)?.fixedAt).toBeUndefined()
  const fixed=replayExam('avionics-A',[...wrong.frames.map(frame=>frame.action),{answer:1}])
  expect(fixed.frames.at(-3)?.fixedAt).toBe(fixed.frames.length)
  expect(fixed.passed).toBe(true)
})

test('播放条件只在实际截获帧修正，先前的 tick、后续点读和整段读回都不能代替',()=>{
  const begin='hdg:right hdg:right lateral ?0 '
  const before=play('modes-A',begin+'tick '.repeat(10))
  expect(before.frames[3].issue?.target).toBe('play')
  expect(before.frames[3].fixedAt).toBeUndefined()
  const after=play('modes-A',begin+'tick '.repeat(11)+'lateral ?0')
  expect(after.frames[3].fixedAt).toBe(15)
  expect(after.frames[3].screen).toBe('lateral')
  const b=play('modes-B','alt:left alt:left alt:pull vertical alt:push vertical thrust ?2 '+'tick '.repeat(6)+'vertical ?2 '+'tick '.repeat(5)+'vertical ?2')
  expect(b.frames[7].fixedAt).toBe(14)
  expect(b.frames[15].fixedAt).toBe(21)
  expect(b.frames[6].screen).toBe('thrust')
})

test('同一屏幕点错页不能修复遗漏，必须在原来要读的页面留下证据',()=>{
  const ground=play('ground-A','bat-1 bat-2 ext-pwr advance ?1 ecam-bleed sd ecam-elec sd')
  expect(ground.frames[4].issue?.target).toBe('sd')
  expect(ground.frames[4].fixedAt).toBe(9)
  const init=play('avionics-A','efb mcdu-data mcdu-l4 ?1 mcdu-init mcdu mcdu-data mcdu-l4 mcdu')
  expect(init.frames[3].issue?.target).toBe('mcdu')
  expect(init.frames[3].fixedAt).toBe(9)
})

test('DATA INDEX 漏按 L4，INIT 错按同一行和清消息都不修正，进到 A/C STATUS 才算',()=>{
  const steps='efb mcdu-data ?1 mcdu-init mcdu-l4'
  const wrong=play('avionics-A',steps)
  expect(wrong.frames[2].issue?.target).toBe('mcdu-l4')
  expect(wrong.frames[4].issue?.hint).toContain('NOT ALLOWED')
  expect(wrong.frames[2].fixedAt).toBeUndefined()
  const corrected=play('avionics-A',steps+' mcdu-clr efb-power mcdu-data mcdu-l4')
  expect(corrected.frames[4].fixedAt).toBe(6)
  expect(corrected.frames[2].fixedAt).toBe(9)
})

test('EFB 掉电成为优先待办时，点读 A/C STATUS 的实际证据仍能修正此前漏读',()=>{
  const corrected=play('avionics-A','efb mcdu-data mcdu-l4 ?1 efb-power mcdu efb-power efb')
  expect(corrected.frames[3].issue?.target).toBe('mcdu')
  expect(corrected.frames[3].fixedAt).toBe(6)
  expect(corrected.pending?.target).toBe('mcdu-init')
})

test('连续两次使用 L1 时，进入 LAT REV 不能替代进入 DEPARTURES 的那次操作',()=>{
  const r=play('avionics-B','efb mcdu mcdu-l6 mcdu-l1 ?1 mcdu-f-pln mcdu-l1 mcdu-l1')
  expect(r.frames[4].issue?.target).toBe('mcdu-l1')
  expect(r.frames[4].fixedAt).toBe(8)
})

test('待办被 EFB 电源遮住时，调错整数频率或应答机模式仍须达到原目标才算修正',()=>{
  const start=initA+' '+routeA+' '
  const radio=play('avionics-A',start+'?2 efb-power rmp-outer:left rmp-outer:right rmp-outer:right')
  expect(radio.frames.at(-5)?.issue?.target).toBe('rmp-outer')
  expect(radio.frames.at(-5)?.fixedAt).toBe(radio.frames.length)
  const code=play('avionics-A',start+radioA+' xpdr-clr xpdr-0 xpdr-4 xpdr-2 xpdr-6 ?1 efb-power xpdr-switch1:left xpdr-switch1:right')
  expect(code.frames.at(-4)?.issue?.target).toBe('xpdr-switch1')
  expect(code.frames.at(-4)?.fixedAt).toBe(code.frames.length)
})

test('点读另一部电台或错误工作模式下的码窗，均不能修复原来遗漏的证据',()=>{
  const start=initA+' '+routeA+' '
  const radio=play('avionics-A',start+'rmp-outer:right rmp-inner:right rmp-swap ?2 efb-power rmp-vhf2 rmp rmp-vhf1 rmp')
  expect(radio.frames.at(-6)?.issue?.target).toBe('rmp')
  expect(radio.frames.at(-6)?.fixedAt).toBe(radio.frames.length)
  const code=play('avionics-A',start+radioA+' xpdr-clr xpdr-0 xpdr-4 xpdr-2 xpdr-6 xpdr-switch1:right ?1 efb-power xpdr-switch1:right xpdr xpdr-switch1:left xpdr')
  expect(code.frames.at(-6)?.issue?.target).toBe('xpdr')
  expect(code.frames.at(-6)?.fixedAt).toBe(code.frames.length)
})

test('两套航电全程逐步提前读回，所有真实遗漏都在后续操作中补齐',()=>{
  for(const [id,path] of [['avionics-A',avA],['avionics-B',avB]] as const) {
    const steps=path.split(' ')
    for(const [index,step] of steps.entries()) {
      if(step.startsWith('?')) continue
      const result=play(id,[...steps.slice(0,index),'?0',...steps.slice(index)].join(' '))
      const missed=result.frames[index]
      expect(missed.missing,id+' / '+index).toBe(true)
      expect(missed.fixedAt,id+' / '+index+' / '+missed.target).toBeGreaterThan(index+1)
      expect(result.passed,id+' / '+index).toBe(true)
    }
  }
})

test('AP 断开后调错数字不能补正预选，调到本题目标的那帧才算',()=>{
  for(const [id,steps,target,fix] of [
    ['modes-A','?0 ap-disc hdg:left','hdg','hdg:right hdg:right hdg:right'],
    ['modes-B','?2 ap-disc alt:right','alt','alt:left alt:left alt:left']
  ] as const) {
    const wrong=play(id,steps)
    expect(wrong.frames[0].target).toBe(target)
    expect(wrong.frames[0].fixedAt).toBeUndefined()
    const corrected=play(id,steps+' '+fix)
    expect(corrected.frames[0].fixedAt).toBe(6)
    expect(corrected.pending?.target).toBe('ap-1')
  }
})

test('撤走 GPU 后按 EXT PWR 无效，重新接入并选用外电才修正',()=>{
  const steps='bat-1 bat-2 ?0 gpu ext-pwr'
  const wrong=play('ground-A',steps)
  expect(wrong.frames[2].target).toBe('ext-pwr')
  expect(wrong.frames[2].fixedAt).toBeUndefined()
  expect(play('ground-A',steps+' gpu ext-pwr').frames[2].fixedAt).toBe(7)
})

test('驻车提示出现时，选中 APU MASTER 和点读正确的 ELEC 页仍各自补齐遗漏',()=>{
  const master=play('ground-A','bat-1 bat-2 ext-pwr advance sd ?1 park-brk apu-master')
  expect(master.frames[5]).toMatchObject({target:'apu-master',fixedAt:8})
  const r=play('ground-A',prep+' '+dual+' '+after.replace('ecam-elec sd','ecam-elec ?0 park-brk sd park-brk')+' '+parking)
  const index=r.frames.findIndex(f=>f.missing)
  expect(r.frames[index]).toMatchObject({target:'sd',fixedAt:index+3})
  expect(r.passed).toBe(true)
})

test('AP 提示出现时仍可点读 HDG 与 NAV 预位，读错列不能替代',()=>{
  const r=play('modes-A','hdg:right hdg:right ?0 ap-disc status lateral ap-1 '+'tick '.repeat(11)+'lateral ?0 '+transfer)
  expect(r.frames[2]).toMatchObject({target:'lateral',fixedAt:6})
  expect(r.passed).toBe(true)
})

test('未带转的启动请求和关回主开关，都不能补正缺少的启动',()=>{
  const r=play('ground-A',prep+' eng-mode ?2 apu-bleed eng-2 apu-bleed eng-2 eng-2')
  expect(r.frames.at(-6)).toMatchObject({target:'eng-2',fixedAt:r.frames.length})
  expect(r.frames.at(-4)?.fixedAt).toBe(r.frames.length)
})

test('地面和模式 A/B 每次操作前提前作答，后续操作应能补齐全部遗漏',()=>{
  const secure='adirs-3 adirs-2 adirs-1 nav-logo apu-bleed apu-master bat-2 bat-1 ?2'
  for(const [id,path] of [
    ['ground-A',full],['ground-B','gpu '+full+' '+secure],
    ['modes-A',intercept+' '+transfer],['modes-B',vertical+' '+transfer.replace('ap-1','ap-2').replace('?1','?2')]
  ] as const) {
    const r=play(id,path.split(' ').map(step=>step.startsWith('?')?step:'?0 '+step).join(' '))
    expect(r.frames.filter(f=>f.missing&&!f.fixedAt).map(f=>f.target),id).toEqual([])
    expect(r.passed,id).toBe(true)
  }
})

test('新卷标明评分版本，历史卷重算，忽略存储的通过标记',()=>{
  const data=new Map<string,string>()
  const store:Storage={get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,
    setItem:(k,v)=>{data.set(k,v)},removeItem:k=>{data.delete(k)},clear:()=>data.clear()}
  const id='avionics-A',kind='solo',actions=play(id,avA).frames.map(f=>f.action)
  saveExam({id,kind,actions},store)
  expect(JSON.parse([...data.values()][0]).rules).toBe(2)
  data.set(examPrefix+'old',JSON.stringify({id,kind,date:1,actions:actions.filter(a=>!('id' in a)||a.id!=='xpdr-clr'),passed:false}))
  data.set(examPrefix+'fake',JSON.stringify({id,kind,date:2,actions:[],passed:true}))
  expect(loadExams(store).records.map(r=>[r.legacy,r.passed])).toEqual([[false,true],[true,false],[true,true]])
})
