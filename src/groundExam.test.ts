import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { assessGround, examPanel, examTransition, takeReading, tasks, type ExamRound } from './groundExam'
import type { Paper } from './groundProgress'
import { advance, panel, setControl, type Control } from './panel'
import { recorder } from './session'

function seat(paper:Paper,drill?:ExamRound['drill']) {
  let p=examPanel(paper,drill), at=0
  let round:ExamRound={paper,drill,inputs:{},answer:{picks:[]}}
  return {
    set(id:Control,value:number) {
      const next=setControl(p,{type:'SET',id,value})
      round=examTransition(round,p,next,++at,id)
      p=next
    },
    tick(n=40) {
      while (n--) {
        const next=advance(p,1)
        round=examTransition(round,p,next,++at)
        p=next
      }
    },
    read(rows=paper==='stop'?[170,281]:[604,680],choice=tasks[paper].answer) {
      for (const row of rows) round=takeReading(round,p,paper==='dual'||paper==='charge'?'mfd':'display',row,++at)
      round={...round,chosenAt:++at,answer:{...round.answer,choice:tasks[paper].options[choice]}}
    },
    issues:()=>assessGround(round,p,at).issues,
    state:()=>p
  }
}

test('双屏就绪，取证不限定先后，漏操作、重复选表和瞬间断电再复电都不能通过',()=>{
  const s=seat('dual')
  s.set('Bat',1)
  s.set('Bus2',1)
  s.tick()
  s.read()
  expect(s.issues().map(i=>i.target)).toEqual(['ParkBrake','Bus1'])
  s.set('ParkBrake',1)
  s.set('Bus1',1)
  expect(s.issues()[0].detail).toContain('过期')
  s.read([604,604])
  expect(s.issues()[0].kind).toBe('读错')
  s.read([680,604])
  expect(s.issues()).toEqual([])
  s.set('Bat',0)
  s.set('Bat',1)
  s.tick()
  expect(s.issues()[0].detail).toContain('过期')
  s.read()
  expect(s.issues()).toEqual([])
})

test('冷舱变化，选到 10° 不代表到位，错灯早于错档，纠正后可交卷',()=>{
  const s=seat('reserve')
  s.set('ParkBrake',1)
  s.set('Standby',1)
  s.set('Taxi',1)
  s.set('Flaps',2)
  s.tick()
  s.read()
  expect(s.issues().map(i=>i.kind)).toEqual(['找错控件','操作错误'])
  s.set('Taxi',0)
  s.set('Landing',1)
  s.set('Flaps',1)
  s.read()
  expect(s.state().flapAngle).toBe(0)
  expect(s.issues()).toEqual([])
  s.set('Bat',1)
  s.tick()
  s.set('Bat',0)
  s.read()
  expect(s.issues()[0].target).toBe('Flaps')
})

test('停转取证要看停转原因，只关钥匙或切断阀后补拉红柄不算正常关车',()=>{
  for (const cause of ['Mixture','Key','FuelShutoff'] as const) {
    const s=seat('stop')
    s.set('Throttle',0)
    s.set('Bus1',0)
    s.set('Bus2',0)
    s.set(cause,0)
    s.tick()
    s.set('FuelShutoff',1)
    s.set('Mixture',0)
    s.set('Key',0)
    s.read()
    if (cause==='Mixture') expect(s.issues()).toEqual([])
    else expect(s.issues()[0].detail).toContain(cause==='Key'?'关点火':'小红钮')
  }
})

test('运转变化，仪表和结论正确也不能跳过操作，核对充电、灯具和实际襟翼',()=>{
  const s=seat('charge')
  s.read()
  expect(s.issues().map(i=>i.target)).toEqual(['Alt','Taxi','Flaps','reading'])
  s.set('Alt',1)
  s.set('Taxi',1)
  s.set('Flaps',0)
  s.read()
  expect(s.issues()[0].target).toBe('Flaps')
  s.tick()
  s.read([604,680],0)
  expect(s.issues()[0].kind).toBe('读错')
  s.read()
  expect(s.issues()).toEqual([])
  expect(seat('charge').state().controls.Alt).toBe(0)
})

test('每个错项都有独立可完成的起点，实际操作或读表前不会自动完成',()=>{
  for (const paper of Object.keys(tasks) as Paper[]) {
    const settings=tasks[paper].settings
    for (const id of Object.keys(settings) as Control[]) {
      const s=seat(paper,id)
      expect(s.issues(),paper+id).toHaveLength(1)
      s.set(id,settings[id]!)
      s.tick()
      expect(s.issues(),paper+id).toEqual([])
    }
    const reading=seat(paper,'reading')
    expect(reading.issues()).toHaveLength(1)
    reading.read()
    expect(reading.issues(),paper).toEqual([])
  }
})

test('读到真实负电流时，尚未恢复充电属于任务未达成，不是读错',()=>{
  const s=seat('charge')
  s.read([604,680],0)
  expect(s.issues().some(f=>f.kind==='读错')).toBe(false)
  const d=seat('charge','reading')
  d.set('Alt',0)
  d.read()
  expect(d.issues()).not.toEqual([])
  d.set('Alt',1)
  d.read()
  expect(d.issues()).toEqual([])
})

test('改掉补练前提不能仅凭档位完成，恢复前提后可完成',()=>{
  for (const [paper,id,bat] of [['reserve','Landing',1],['dual','Bus2',0]] as const) {
    const d=seat(paper,id)
    d.set('Bat',bat)
    d.set(id,1)
    d.tick()
    expect(d.issues()).not.toEqual([])
    d.set('Bat',1-bat)
    d.tick()
    expect(d.issues()).toEqual([])
  }
})

test('正常关车不能停转后补做慢车和航电准备',()=>{
  const s=seat('stop')
  s.set('Mixture',0)
  s.tick()
  s.set('Bus1',0)
  s.set('Bus2',0)
  s.set('Throttle',0)
  s.set('Key',0)
  s.read()
  expect(s.issues()[0].detail).toContain('断油时')
})

test('关车后即使备用电池托住左屏，主电源中断也需要重取证据',()=>{
  const s=seat('stop')
  s.set('Throttle',0)
  s.set('Bus1',0)
  s.set('Bus2',0)
  s.set('Mixture',0)
  s.tick()
  s.set('Key',0)
  s.read()
  s.set('Bat',0)
  s.set('Bat',1)
  expect(s.issues()[0].detail).toContain('过期')
})

test('MASTER 联动按实际改变的两片记证据，关闭 ALT 不撤销已接通的 BAT',()=>{
  const s=seat('dual')
  s.set('ParkBrake',1)
  s.set('Alt',1)
  s.set('Alt',0)
  s.set('Bus1',1)
  s.set('Bus2',1)
  s.tick()
  s.read()
  expect(s.issues()).toEqual([])
})

test('切断 BAT 导致 ALT 断开，错误时刻在误选 LAND 之后',()=>{
  const s=seat('charge')
  s.set('Alt',1)
  s.set('Landing',1)
  s.set('Bat',0)
  s.set('Bat',1)
  s.set('Flaps',0)
  s.tick()
  s.read([604,680],0)
  expect(s.issues().slice(0,2)).toMatchObject([{target:'Taxi',at:2},{target:'Alt',at:3}])
})

test('关车取证与补练按油门和混合比显示精度确认零位，仍需实际断油',()=>{
  const throttle=.18-25/140
  const mixture=.004
  const s=seat('stop')
  s.set('Throttle',throttle)
  s.set('Bus1',0)
  s.set('Bus2',0)
  s.set('Mixture',mixture)
  s.tick()
  s.set('Key',0)
  s.read()
  expect(s.issues()).toEqual([])
  for (const id of ['Throttle','Mixture'] as const) {
    const d=seat('stop',id)
    d.set(id,.005)
    d.tick()
    expect(d.issues()[0].detail).toContain('1%')
    d.set(id,id==='Throttle'?throttle:mixture)
    d.tick()
    expect(d.issues()).toEqual([])
  }
})

test('连续错档保留首次未纠正的时刻，回到目标再拨错另计',()=>{
  const s=seat('reserve')
  s.set('ParkBrake',1)
  s.set('Standby',1)
  s.set('Flaps',2)
  s.set('Taxi',1)
  s.set('Flaps',3)
  s.tick()
  s.read()
  expect(s.issues()).toMatchObject([{target:'Flaps',at:3},{target:'Landing',at:4}])
  s.set('Flaps',1)
  expect(s.issues()).toMatchObject([{target:'Landing',at:4}])
  s.set('Flaps',0)
  s.set('Flaps',2)
  expect(s.issues()).toMatchObject([{target:'Landing',at:4},{target:'Flaps',at:50}])
})

test('备用供电找错件按首次手拨的 MASTER 半片归因，联动另一片不算手拨',()=>{
  for (const actions of [['Alt'],['Bat','Alt'],['Alt','Bat']] as const) {
    const s=seat('reserve')
    for (const id of actions) s.set(id,1-s.state().controls[id])
    expect(s.issues().find(f=>f.target==='Standby')).toMatchObject({
      kind:'找错控件',at:1,detail:'动了 '+actions[0].toUpperCase()+'，未操作 STBY BATT。'
    })
  }
})

test('START 松手回 BOTH 后再次误选 L，首错应为更早手拨的 LAND',()=>{
  const actor=createActor(panel,{input:'cold'}).start()
  const s=recorder(actor)
  s.reset('cold',examPanel('charge'))
  let round:ExamRound={paper:'charge',inputs:{},answer:{picks:[]}}
  s.listen((at,before,after,input)=>{
    round=examTransition(round,before,after,at,input?.type==='SET'?input.id:undefined)
  })
  const set=(id:Control,value:number)=>s.send({type:'SET',id,value})
  s.step(10)
  set('Key',4)
  s.step(5)
  s.release()
  expect(actor.getSnapshot().context.controls.Key).toBe(3)
  s.step(20)
  set('Landing',1)
  s.step(20)
  set('Key',2)
  set('Alt',1)
  set('Flaps',0)
  s.step(40)
  const p=actor.getSnapshot().context
  for (const row of [604,680]) round=takeReading(round,p,'mfd',row,s.elapsed())
  round.answer.choice=tasks.charge.options[1]
  expect(assessGround(round,p,s.elapsed()).issues).toMatchObject([{target:'Taxi',at:35},{target:'Key',at:55}])
})

test('备用供电题首错按襟翼实际离开 UP 计时，断电保留，回零后再次偏离重新计时',()=>{
  const s=seat('reserve')
  s.tick(9)
  s.set('ParkBrake',1)
  s.tick(9)
  s.set('Standby',1)
  s.tick(9)
  s.set('Flaps',1)
  s.tick(9)
  s.set('Taxi',1)
  s.tick(49)
  s.set('Bat',1)
  s.tick(5)
  s.set('Bat',0)
  expect(s.state().flapAngle).toBe(2.5)
  expect.soft(s.issues().slice(0,2)).toMatchObject([{target:'Landing',at:40},{target:'Flaps',at:91}])
  s.set('Flaps',0)
  s.set('Bat',1)
  s.tick(5)
  s.set('Bat',0)
  s.set('Flaps',1)
  expect(s.issues().map(i=>i.target)).toEqual(['Landing','reading'])
  s.set('Bat',1)
  s.tick(1)
  s.set('Bat',0)
  expect(s.issues()[1]).toMatchObject({target:'Flaps',at:107})
})

test('正确收回襟翼但指针还在运动，交卷时提示等待，不倒算到正确手柄操作',()=>{
  const s=seat('charge')
  s.set('Flaps',0)
  s.set('Landing',1)
  s.set('Alt',1)
  s.tick(4)
  expect(s.issues().slice(0,2)).toMatchObject([{target:'Taxi',at:2},{target:'Flaps',at:7,detail:expect.stringContaining('等')}])
  s.tick(16)
  expect(s.issues().some(i=>i.target==='Flaps')).toBe(false)
})

test('关车考核只核对本题准备条件，未收慢车等问题应指出实际漏项',()=>{
  for (const [id,reason] of [['ParkBrake','驻车'],['Throttle','慢车'],['Bus1','航电'],['Bus2','航电'],['Beacon','']] as const) {
    const s=seat('stop')
    if (id==='ParkBrake') s.set(id,0)
    for (const field of ['Throttle','Bus1','Bus2'] as const) if (field!==id) s.set(field,0)
    s.set('Mixture',.18)
    s.set(id,Number(id==='ParkBrake' || id==='Beacon'))
    s.set('Mixture',0)
    s.tick()
    s.set('Key',0)
    s.read()
    if (!reason) expect(s.issues()).toEqual([])
    else {
      expect(s.issues()[0].detail).toContain(reason)
      expect.soft(s.issues()[0].detail).not.toContain(id==='Throttle'?'驻车':'慢车')
    }
  }
})

test('恢复发电在误拨着陆灯的同一计时刻交卷，首错仍是找错控件，漏操作证据也要保留',()=>{
  const s=seat('charge')
  s.set('Landing',1)
  expect(s.issues()[0]).toMatchObject({target:'Taxi',kind:'找错控件',at:1})
  expect(s.issues()).toContainEqual(expect.objectContaining({target:'Alt',kind:'证据不足',at:1}))
})

test('正常关车空卷按题目顺序列出漏项，不把未操作 MIXTURE 归为操作错误',()=>{
  const s=seat('stop')
  s.tick(3)
  const issues=s.issues()
  expect(issues.map(f=>f.target)).toEqual(['Throttle','Bus1','Bus2','Mixture','Key','reading'])
  expect(issues[0]).toMatchObject({at:3,kind:'证据不足',detail:'没有记录到 THROTTLE 的操作。'})
  expect(issues[3]).toMatchObject({at:3,kind:'证据不足',detail:'没有记录到 MIXTURE 的操作。'})
})
