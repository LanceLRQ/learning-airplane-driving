import { createActor } from 'xstate'
import { Vector3 } from 'three'
import { radioCell } from './guide'
import { afterEach, expect, test, vi } from 'vitest'
import { assessAvionics, avionicsPanel, avionicsTransition, cards, readAvionics, subjects, type AvionicsRound } from './avionicsExam'
import { guidance, planOrder } from './flightPlan'
import { avionicsExams, readAvionicsLog, updateAvionicsLog } from './groundProgress'
import { panel, type Control, type FmsInput } from './panel'
import { recorder } from './session'

function exam(paper:AvionicsRound['paper'],drill?:AvionicsRound['drill']) {
  const actor=createActor(panel,{input:'powered'}).start()
  const tape=recorder(actor)
  tape.reset(cards[paper].scene,avionicsPanel(paper,drill))
  let round:AvionicsRound={paper,drill,moments:[]}
  tape.listen((at,a,b,input)=>{round=avionicsTransition(round,a,b,at,input)})
  const p=()=>actor.getSnapshot().context
  const set=(id:Control,value:number)=>tape.send({type:'SET',id,value})
  const key=(action:FmsInput['action'],steps=1,screen:FmsInput['screen']='display')=>tape.send({type:'FMS',screen,action,steps})
  const read=(row:number,screen:FmsInput['screen']='display')=>{round=readAvionics(round,p(),screen,row,tape.elapsed())}
  const click=(screen:FmsInput['screen'],x:number,y:number)=>read(radioCell(new Vector3(
    ((x-512)*211/1024+(screen==='mfd'?346:0))/1000,((384-y)*158/768-100)/1000,-.619
  ),screen,false,p()),screen)
  const result=():NonNullable<AvionicsRound['result']>=>assessAvionics(round,p(),tape.elapsed())
  const issues=()=>result().issues
  const targets=()=>issues().map(i=>i.target)
  const last=()=>round.moments.at(-1)
  const choose=(n:number)=>{key('inner',-1);if (n) key('inner',n);key('ent')}
  const direct=(n:number)=>{key('direct');choose(n);key('ent')}
  return {p,key,read,click,set,issues,targets,last,tape,choose,direct,result}
}

test('八类各两题，和历史题组逐一对应',()=>{
  expect(Object.values(subjects)).toEqual(['查频','校表','导航源','发动机读数','直飞','改计划','恢复导航','辨认程序状态'])
  expect(Object.keys(cards)).toEqual(Object.keys(avionicsExams))
  expect(Object.keys(cards).filter(k=>/^(freq|alt|cdi|eis|direct|fpl|leg|proc)[AB]$/.test(k))).toHaveLength(16)
  expect(Object.keys(cards)).toHaveLength(24)
})

for (const group of ['A','B'] as const) {
  const alt=group==='B'
  test('直飞 '+group+'：错后改正、未确认、地图遮挡和同拍失效',()=>{
    const {key,p,read,issues,targets,last,direct,choose}=exam(`direct${group}`)
    direct(alt?1:2)
    read(20)
    key('direct');choose(alt?2:1)
    expect(guidance(p()).label).toBe(alt?'D→ SIMB':'D→ SIMC')
    expect(targets()).toContain('directSet')
    key('ent')
    expect(guidance(p()).label).toBe(alt?'D→ SIMC':'D→ SIMB')
    read(20)
    expect(issues().map(i=>i.moment.title)).toEqual(['交卷'])
    key('menu',1,'mfd');read(21,'mfd')
    const blocked=last()
    key('clr',1,'mfd')
    expect(issues()[0].moment).toBe(blocked)
    read(21,'mfd')
    expect(issues()).toEqual([])
    direct(alt?1:2)
    const wrong=last()
    expect(issues()[0].moment).toBe(wrong)
    direct(alt?2:1)
    read(21,'mfd')
    expect(targets()).toEqual(['gps'])
    expect(issues()[0].moment).toBe(wrong)
    read(20)
    expect(issues()).toEqual([])
  })
  test('改计划 '+group+'：未确认不改计划，跨屏读三行，纠正读错行后还需核对顶栏',()=>{
    const {key,p,read,issues,targets,last,choose}=exam(`fpl${group}`)
    key('fpl')
    if (alt) {choose(0);choose(1)}
    expect(planOrder(p().plan)).toBe(alt?'SIMA → SIMB':'SIMA → SIMC')
    key('outer',alt?-1:1);key('inner',-1);key('inner',alt?3:6)
    expect(targets()).toContain('edit')
    key('ent')
    expect(planOrder(p().plan)).toBe(alt?'SIMA → ABC → SIMB':'SIMA → SILON → SIMC')
    key('fpl',1,'mfd')
    read(23);const wrong=last()
    expect(issues()[0].moment).toBe(wrong)
    read(22);read(23,'mfd');read(24)
    expect(issues().map(i=>i.moment.title)).toEqual(['交卷'])
    read(20)
    expect(issues()).toEqual([])
    key('outer',-1);key('clr')
    expect(issues()).toEqual([])
    key('ent')
    expect(targets()).toContain('edit')
    choose(alt?3:6)
    expect(targets()).toEqual(['rows','gps'])
  })
  test('恢复导航 '+group+'：只关窗不算取消，须先后读出实际引导',()=>{
    const {key,p,read,issues,targets}=exam(`leg${group}`)
    expect(guidance(p()).label).toBe('D→ SIMB')
    read(20)
    key('direct');key('menu');key('clr')
    expect(targets()).toContain('cancel')
    key('direct',1,'mfd');key('menu',1,'mfd');key('ent',1,'mfd')
    expect(guidance(p()).label).toBe(alt?'NO LEG':'ABC → MABIX')
    expect(targets()).toEqual(['gps'])
    read(20)
    expect(issues()).toEqual([])
  })
  test('程序 '+group+'：预览不可代确认，首点不能拿机场代替，同拍误读精确回看',()=>{
    const {key,p,read,issues,last,targets}=exam(`proc${group}`)
    key('proc');key('ent');key('ent')
    if (alt) key('outer')
    key('ent')
    if (alt) key('outer')
    key('ent');key('ent')
    expect(p().proc.display?.phase).toBe('load')
    read(20)
    expect(targets()).toContain('procedure')
    if (alt) key('outer')
    key('ent')
    expect(guidance(p()).label).toBe(alt?'APR ABC':'SIMA → SIMC')
    read(23)
    const wrong=last()
    read(26)
    expect(issues().find(i=>i.target==='entry')?.moment).toBe(wrong)
    read(25)
    expect(targets()).toEqual(['gps'])
    expect(issues()[0].moment.title).toBe('交卷')
    read(20)
    expect(issues()).toEqual([])
  })
}

test('已纠正尝试不占回看，同拍按错读实际顺序，纯遗漏回到交卷',()=>{
  const {key,read,click,issues,last,direct}=exam('directA')
  direct(2)
  direct(1)
  click('mfd',436,48);const wrong=last()
  key('direct',1,'mfd');read(21,'mfd');const hidden=last()
  expect(issues().map(i=>i.moment)).toEqual([wrong,hidden])
  read(20)
  expect(issues()[0].moment).toBe(hidden)
  key('clr',1,'mfd');read(21,'mfd')
  expect(issues()).toEqual([])
  const skipped=exam('directB')
  skipped.tape.step(8)
  expect(skipped.issues().every(i=>i.moment.title==='交卷' && i.moment.at===8)).toBe(true)
})

test('失电、自检和显示备份不能借用读数，恢复后可重新取证',()=>{
  const {read,set,issues,last,direct,tape}=exam('directA')
  direct(1);read(20);read(21,'mfd')
  set('Bus2',0);const off=last()
  read(20);set('Bus2',1);read(21,'mfd')
  expect(last()?.pick?.value).toBe('屏幕自检中')
  tape.step(25)
  expect(issues().map(i=>i.moment)).toEqual([off,off])
  read(20);read(21,'mfd')
  expect(issues()).toEqual([])
  set('Backup',1);read(20);set('Backup',0)
  expect(issues()).toHaveLength(2)
  read(20);read(21,'mfd')
  expect(issues()).toEqual([])
})

test('静态有效截图无本轮操作不能通过；单项补练可从给定目标读回',()=>{
  const p=avionicsPanel('directA','route')
  const fake=readAvionics(readAvionics({paper:'directA',moments:[]},p,'mfd',21,0),p,'display',20,0)
  expect(assessAvionics(fake,p,1).issues.map(i=>i.target)).toContain('directSet')
  const {read,targets}=exam('directA','route')
  expect(targets()).toEqual(['route'])
  read(21,'mfd')
  expect(targets()).toEqual([])
})

for (const paper of ['fplA','fplB'] as const) {
  test(paper+'：中间点插错再删回两点，仅漏插应看交卷；切错航段再改正保留操作依据',()=>{
    const {key,choose,read,issues,targets,tape}=exam(paper)
    key('fpl')
    if (paper==='fplB') {choose(0);choose(1)}
    key('outer',paper==='fplA'?1:-1)
    expect(issues()[0].moment.title).toBe('交卷')
    choose(5)
    key('outer',-1);key('clr');key('ent')
    tape.step(7)
    expect(issues()[0].moment.title).toBe('交卷')
    choose(paper==='fplA'?6:3)
    read(22);read(23);read(24);read(20)
    key('menu');key('ent');key('ent')
    expect(targets()).toContain('edit')
    key('outer',-1);key('menu');key('ent');key('ent')
    read(22);read(23);read(24);read(20)
    expect(issues()).toEqual([])
  })
}

test.each(['fplA','procA'] as const)('%s 临时改道后恢复原计划，重读可过',paper=>{
  const {key,read,direct,issues}=exam(paper)
  if (paper==='fplA') {
    key('fpl');key('outer');key('inner',-1);key('inner',6);key('ent')
  } else {
    key('proc')
    for (let i=0;i<6;i++) key('ent')
  }
  key('fpl')
  direct(7)
  key('direct');key('menu');key('ent');key('fpl')
  if (paper==='fplA') {read(22);read(23);read(24)}
  else read(25)
  read(20)
  expect(issues()).toEqual([])
})

test('错误选段后可恢复，但不能用手动选段冒充取消直飞',()=>{
  for (const cancelled of [true,false]) {
    const {key,read,targets}=exam('legA')
    read(20)
    if (cancelled) {key('direct');key('menu');key('ent')}
    key('fpl');key('outer');key('menu');key('ent');key('ent')
    key('outer');key('menu');key('ent');key('ent')
    read(20)
    if (cancelled) expect(targets()).toEqual([])
    else expect(targets()).toContain('cancel')
  }
})

test('取消后再次临时直飞同一点，新一轮取消前必须重新核对目标',()=>{
  const {key,read,direct,targets}=exam('legA')
  read(20)
  key('direct');key('menu');key('ent')
  direct(1)
  key('direct');key('menu');key('ent')
  read(20)
  expect(targets()).toEqual(['before'])
})

test('误直飞后主动取消恢复初值，漏设目标对应交卷',()=>{
  const {key,direct,issues}=exam('directA')
  direct(2)
  key('direct');key('menu');key('ent')
  expect(issues().find(i=>i.target==='directSet')?.moment.title).toBe('交卷')
})

afterEach(()=>vi.unstubAllGlobals())
test('新旧航电成绩共存，拒存、损坏、另一页写入和清除都保留其它记录',()=>{
  const key='learning-airplane-driving:c172-avionics:v1',other='learning-airplane-driving:c172-radio:v1'
  const stored=new Map([[other,'keep']])
  vi.stubGlobal('localStorage',{
    getItem:(k:string)=>stored.get(k)??null,
    setItem:(k:string,value:string)=>stored.set(k,value),
    removeItem:(k:string)=>stored.delete(k)
  })
  const old={paper:'freqB',passed:true,mistakes:[],date:5,duration:6} as const
  const mark={...old,paper:'procB' as const,mistakes:[]}
  stored.set(key,JSON.stringify({total:1,passed:1,attempts:[old]}))
  const original=readAvionicsLog()
  const fresh=updateAvionicsLog(original,mark)
  expect(readAvionicsLog().data.attempts).toEqual([mark,old])
  expect(updateAvionicsLog(original,mark).warning).toContain('另一页')
  expect(readAvionicsLog()).toEqual(fresh)
  stored.set(key,'broken')
  expect(updateAvionicsLog(readAvionicsLog(),mark).warning).toContain('损坏')
  expect(stored.get(key)).toBe('broken')
  updateAvionicsLog(readAvionicsLog())
  expect(stored.has(key)).toBe(false)
  expect(stored.get(other)).toBe('keep')
  vi.spyOn(localStorage,'setItem').mockImplementation(()=>{throw Error()})
  const memory=updateAvionicsLog(readAvionicsLog(),mark)
  expect(memory.warning).toContain('仅本次有效')
  expect(memory.data.attempts).toEqual([mark])
  expect(stored.has(key)).toBe(false)
})

test.each(['fplA','fplB','procA'] as const)('%s 直飞期间完成修改，取消后重读保留真正的确认帧',paper=>{
  const {key,p,choose,read,direct,issues,last,result}=exam(paper)
  direct(1)
  if (paper==='procA') {
    key('proc')
    for (let i=0;i<6;i++) key('ent')
  } else {
    key('fpl')
    if (paper==='fplB') {choose(0);choose(1)}
    key('outer',paper==='fplA'?1:-1)
    choose(paper==='fplA'?6:3)
  }
  const confirmed=last()
  expect(guidance(p()).label).toBe('D→ SIMB')
  read(20);read(22);read(23);read(24);read(25)
  expect(issues()).toHaveLength(3)
  for (const action of ['direct','menu','ent'] as const) key(action,1,'mfd')
  expect(issues()).toHaveLength(2)
  if (paper==='procA') read(25)
  else {read(22);read(23);read(24)}
  read(20)
  expect(issues()).toEqual([])
  expect(result().passed?.[0].moment).toBe(confirmed)
})

test.each(['procA','procB'] as const)('%s 取消干扰后遗漏看交卷，后续装错看程序确认帧',paper=>{
  const {key,p,direct,tape,issues,last}=exam(paper)
  direct(1)
  key('direct');key('menu');key('ent')
  tape.step(7)
  expect(issues().find(i=>i.target==='procedure')?.moment).toMatchObject({at:7,title:'交卷'})
  key('proc');key('ent');key('ent')
  if (paper==='procA') key('outer')
  key('ent')
  if (paper==='procB') key('outer')
  key('ent');key('ent')
  if (paper==='procB') key('outer')
  key('ent')
  expect(p().plan.approach?.name).toBe(paper==='procA'?'DEMO B':'DEMO A')
  expect(issues().find(i=>i.target==='procedure')?.moment).toBe(last())
})

test.each(['procA','procB'] as const)('%s 追加普通点、错选程序和直飞按各自纠正时点移除失误，保留真实确认',paper=>{
  const alt=paper==='procB'
  for (const side of ['display','mfd'] as const) for (const delay of [0,4]) for (const first of ['plan','proc','direct']) {
    const {p,key,direct,last,read,tape,issues,result}=exam(paper)
    const press=(action:FmsInput['action'],steps=1)=>key(action,steps,side)
    const problem=()=>issues().find(i=>i.target==='procedure')
    function edit(add:boolean) {
      press('fpl')
      if (side==='mfd') press('push')
      press('outer',2)
      if (add) {press('inner',-1);press('inner',5)}
      else press('clr')
      press('ent')
      const at=last()
      press('fpl')
      return at
    }
    function select(wrong:boolean) {
      key('proc')
      if (p().plan.approach) key('outer')
      key('ent')
      if (alt && p().proc.display?.airport) key('outer',-1)
      key('ent')
      if (alt!==wrong) key('outer')
      key('ent')
      if (alt) key('outer')
      key('ent');key('ent')
      if (alt) key('outer')
      key('ent')
      const at=last()
      key('fpl')
      return at
    }
    if (first==='direct') direct(1)
    const earlier=first==='proc'?select(true):last()
    tape.step(delay)
    const extra=edit(true)
    expect(problem()?.moment).toBe(earlier??extra)
    tape.step(delay)
    if (first==='direct') {
      select(true)
      expect(problem()?.moment).toBe(p().direct.active?earlier:extra)
    } else if (first==='plan') {
      const wrong=select(true)
      expect(problem()?.moment).toBe(extra)
      edit(false)
      expect(problem()?.moment).toBe(wrong)
    }
    const confirmed=select(false)
    if (p().direct.active) {key('direct');key('menu');key('ent')}
    if (first!=='plan') {
      expect(problem()?.moment).toBe(extra)
      expect(problem()?.detail).toContain(alt?'SIMA → SIMB':'SIMA → SIMC')
      edit(false)
    }
    press('fpl');read(25,side);read(20)
    expect(issues()).toEqual([])
    expect(result().passed?.find(i=>i.target==='procedure')?.moment).toBe(confirmed)
  }
})

test('程序 A 先装对再覆盖并激活，手动选回普通段不能借用最初的加载证据',()=>{
  const {key,p,read,targets}=exam('procA')
  key('proc')
  for (let i=0;i<6;i++) key('ent')
  read(25);read(20)
  expect(targets()).toEqual([])
  key('fpl');key('proc');key('outer')
  for (let i=0;i<5;i++) key('ent')
  key('outer');key('ent')
  expect(p().plan.approach?.active).toBe(true)
  key('outer',-1);key('menu');key('ent');key('ent')
  expect(p().plan.approach?.active).toBe(false)
  read(25);read(20)
  expect(targets()).toContain('procedure')
})

test.each(['directA','directB'] as const)('%s 右屏顶栏误读与路线取样分别保留，只有左屏顶栏能修正',paper=>{
  const {direct,click,issues,last,tape}=exam(paper)
  direct(paper==='directA'?1:2)
  click('mfd',436,48)
  const wrong=last()
  if (paper==='directA') click('mfd',547.5,462.2)
  else click('mfd',692.7,360.6)
  tape.step(12)
  expect(issues().map(i=>i.target)).toEqual(['gps'])
  expect(issues()[0].moment).toBe(wrong)
  click('display',436,48)
  expect(issues()).toEqual([])
})

test.each(['fplA','fplB','procA','procB'] as const)('%s 直飞与误操作重叠时只看仍未纠正的第一帧，修正后可通过',paper=>{
  const proc=paper.startsWith('proc'),alt=paper.endsWith('B')
  for (const side of ['display','mfd'] as const) for (const delay of [0,4]) {
    const {p,key,read,last,tape,issues,direct}=exam(paper)
    const press=(action:FmsInput['action'],steps=1)=>key(action,steps,side)
    const insert=(n:number)=>{press('inner',-1);if (n) press('inner',n);press('ent')}
    function approach(correct:boolean) {
      press('proc')
      if (p().plan.approach) press('outer')
      press('ent');press('ent')
      if (alt===correct) press('outer')
      press('ent')
      if (alt) press('outer')
      press('ent');press('ent')
      if (alt) press('outer')
      press('ent')
    }
    const problem=()=>issues().find(i=>i.target===(proc?'procedure':'edit'))?.moment
    direct(1)
    const detour=last()
    tape.step(delay)
    if (proc) approach(false)
    else {
      press('fpl')
      if (side==='mfd') press('push')
      if (alt) {insert(0);insert(1)}
      press('outer',alt?-1:1)
      insert(5)
    }
    const error=last()
    if (p().direct.active) {
      expect(problem()).toBe(detour)
      press('fpl')
      tape.step(delay)
      key('direct');key('menu');key('ent')
      press('fpl')
    }
    expect(p().direct.active).toBeNull()
    expect(problem()).toBe(error)
    if (proc) {
      press('fpl');approach(true)
      read(25,side)
    } else {
      if (side==='mfd') press('push')
      press('outer');press('clr');press('ent')
      insert(alt?3:6)
      read(22,side);read(23,side);read(24,side)
    }
    read(20)
    expect(issues()).toEqual([])
  }
})

test('先插错再临时直飞，即使同拍，回看仍指向最先发生且未撤销的插入',()=>{
  const {key,choose,direct,last,issues}=exam('fplA')
  key('fpl');key('outer');choose(5)
  const first=last()
  key('fpl');direct(1)
  const edit=()=>issues().find(i=>i.target==='edit')
  expect(edit()?.moment).toBe(first)
  key('direct');key('menu');key('ent')
  expect(edit()?.moment).toBe(first)
})
