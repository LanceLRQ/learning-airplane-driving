import { expect, test } from 'vitest'
import { initialModes, modeReadings, operateModes, type Modes, type ModeVariant } from './modes'
import { createActor } from 'xstate'
import { systemIndications } from './systems'
import { fcuDials, modeDescription } from './modesInput'
import { modeLesson, nextModeCheck, type ModeTopic, type ModeEvent } from './modesLesson'

function advance(s:Modes,n=24) {
  for(let i=0;i<n;i++) s=operateModes(s,'tick')
  return s
}

test('FD 可独立显示，接通 AP 与自动推力后两个红钮分别退出，断电无显示或输入',()=>{
  const manual=initialModes('manual')
  expect(manual.autopilot).toBe(false)
  expect(modeReadings(manual)).toMatchObject({ap:'',fd:'1 FD 2',athr:'off'})
  const ap=operateModes(manual,'ap-1')
  const both=operateModes(ap,'athr')
  expect(modeReadings(both)).toMatchObject({ap:'AP1',fd:'1 FD 2',athr:'active',thrust:'SPEED'})
  expect(modeReadings(operateModes(both,'ap-2'))?.ap).toBe('AP2')
  const off=operateModes(both,'ap-disc')
  expect(modeReadings(off)).toMatchObject({ap:'',fd:'1 FD 2',athr:'active'})
  for(const k of ['disc-1','disc-2'] as const)
    expect(modeReadings(operateModes(both,k))).toMatchObject({ap:'AP1',fd:'1 FD 2',athr:'off'})
  expect(modeReadings(operateModes(off,'fd'))).toMatchObject({fd:'- FD 2',athr:'active'})
  const dark={...manual,left:{...manual.left,running:false},right:{...manual.right,running:false}}
  expect(modeReadings(dark)).toBeUndefined()
  expect(operateModes(dark,'ap-1')).toBe(dark)
})

test('SPD 旋转仅预选，拉出后同数值由选择接管，推入恢复管理。手柄档位决定 A/THR 预位或工作',()=>{
  const initial=initialModes('thrust')
  const turn=operateModes(initial,'speed','right')
  expect(modeReadings(turn)).toMatchObject({speedWindow:'249',speedTarget:250,managedSpeed:true,athr:'armed',thrust:'MAN MCT'})
  const selected=operateModes(operateModes(turn,'speed','right'),'speed','pull')
  expect(modeReadings(selected)).toMatchObject({speedWindow:'250',speedTarget:250,managedSpeed:false,athr:'armed'})
  const managed=operateModes(selected,'speed','push')
  expect(modeReadings(managed)).toMatchObject({speedWindow:'---',speedTarget:250,managedSpeed:true})
  expect(modeReadings(operateModes(managed,'thrust-1','retard'))).toMatchObject({athr:'active',thrust:'SPEED'})
  const off=operateModes(managed,'athr')
  expect(modeReadings(operateModes(off,'thrust-2','retard'))?.athr).toBe('off')
})

test('未交汇时 HDG 继续，预位 NAV 不足以请求管理爬升，正确截获方向和 AP 才能推进固定画面',()=>{
  const start=initialModes('track')
  const dial=operateModes(start,'hdg','right')
  expect(modeReadings(dial)).toMatchObject({headingWindow:'241',lateral:'NAV'})
  const vector=operateModes(dial,'hdg','pull')
  const armed=operateModes(vector,'hdg','push')
  expect(modeReadings(advance(armed))).toMatchObject({lateral:'HDG',lateralArmed:'NAV'})
  expect(modeReadings(operateModes(operateModes(armed,'alt','right'),'alt','push'))?.vertical).toBe('ALT')
  const correct=operateModes(operateModes(armed,'hdg','pull'),'hdg','right')
  expect(modeReadings(advance(correct))).toMatchObject({lateral:'HDG',lateralArmed:''})
  const ready=operateModes(correct,'hdg','push')
  expect(modeReadings(advance(operateModes(ready,'ap-disc')))?.lateral).toBe('HDG')
  const nav=advance(ready)
  expect(modeReadings(nav)).toMatchObject({lateral:'NAV',lateralArmed:'',headingWindow:'---'})
  expect(modeReadings(operateModes(nav,'hdg','pull'))?.lateral).toBe('HDG')
})

test.each([
  ['A','right',8200,'OP CLB','CLB','THR CLB'],
  ['B','left',8800,'OP DES','DES','THR IDLE']
] as const)('高度 %s 预选不改保持，拉出和推入可对照，跨过截获才转保持',(variant,turn,goal,open,managed,thrust)=>{
  const start=initialModes('profile',variant)
  const set=operateModes(operateModes(start,'alt',turn),'alt',turn)
  expect(modeReadings(advance(set))).toMatchObject({vertical:'ALT',altitudeTarget:goal,verticalArmed:''})
  const free=operateModes(set,'alt','pull')
  expect(modeReadings(free)).toMatchObject({vertical:open,verticalArmed:'ALT',thrust})
  const plan=operateModes(free,'alt','push')
  expect(modeReadings(plan)).toMatchObject({vertical:managed,verticalArmed:'ALT',thrust})
  const frame=advance(plan,8)
  expect(modeReadings(frame)?.vertical).toBe('ALT*')
  const complete=advance(frame)
  expect(modeReadings(complete)).toMatchObject({vertical:'ALT',verticalArmed:'',thrust:'SPEED'})
  expect(complete.altitude).toBe(goal)
  expect(modeReadings(operateModes(operateModes(start,'alt',turn==='left'?'right':'left'),'alt','push'))?.vertical).toBe('ALT')
})

test('调平与管理分开，V/S 选反不预位或截获，TRK / FPA 同时切换量纲',()=>{
  const preset=operateModes(operateModes(initialModes('profile'),'alt','right'),'vs','left')
  expect(modeReadings(preset)).toMatchObject({vertical:'ALT',vsWindow:'-0100'})
  const wrong=operateModes(preset,'vs','pull')
  expect(modeReadings(advance(wrong))).toMatchObject({vertical:'V/S',verticalArmed:''})
  const fpa=operateModes(wrong,'reference')
  expect(modeReadings(fpa)).toMatchObject({vertical:'FPA',vsWindow:'-0.2',headingUnit:'TRK'})
  const level=operateModes(operateModes(fpa,'reference'),'vs','push')
  expect(modeReadings(level)).toMatchObject({vertical:'V/S',vsWindow:'+0000',verticalArmed:''})
  expect(advance(level).altitude).toBe(8000)
})

test('100 与 1000 为独立步进，错误动作不触发选择或切换',()=>{
  const s=initialModes('heading')
  expect(modeReadings(s)).toMatchObject({lateral:'HDG',lateralArmed:'NAV'})
  const stepped=operateModes(operateModes(s,'alt-step','right'),'alt','right')
  expect(modeReadings(stepped)).toMatchObject({vertical:'ALT',altitudeTarget:9000})
  expect(operateModes(s,'alt')).toBe(s)
  expect(operateModes(s,'ap-1','left')).toBe(s)
  expect(operateModes(s,'thrust-1','pull')).toBe(s)
})

function exercise(topic:ModeTopic,variant:ModeVariant='A') {
  const actor=createActor(modeLesson,{input:{topic,variant}}).start()
  const current=()=>actor.getSnapshot().context
  return {current,send:(...events:ModeEvent[])=>{for(const event of events) actor.send(event)}}
}
const lateral={type:'read',id:'lateral'} as const
const vertical={type:'read',id:'vertical'} as const
const status={type:'read',id:'status'} as const
const thrust={type:'read',id:'thrust'} as const
const speed={type:'read',id:'speed-band'} as const
const tick={type:'tick'} as const

test.each(['A','B'] as const)('横向 %s 要求预位和截获实读，不能只看选择窗、灯或猜答案；记录外部帧并允许恢复',variant=>{
  const {current,send}=exercise('track',variant)
  const dial={type:'control',id:'hdg',action:variant==='A'?'right':'left'} as const
  const answer={type:'answer',choice:'HDG · NAV 预位 → NAV'} as const
  send(dial,dial,lateral,{type:'read',id:'fcu'},answer)
  expect(current().complete).toBe(false)
  send({type:'control',id:'hdg',action:'pull'},{type:'control',id:'hdg',action:'push'},status,answer)
  expect(current().complete).toBe(false)
  send(lateral,...Array(12).fill(tick),answer)
  expect(current().complete).toBe(false)
  expect(current().history.some(f=>f.event.type==='tick' && f.state.navArmed)).toBe(true)
  send(lateral,{type:'answer',choice:'HDG → HDG'})
  expect(current().complete).toBe(false)
  send(answer)
  expect(current().complete).toBe(true)
  send({type:'control',id:'hdg',action:'pull'},answer)
  expect(current().complete).toBe(false)
  send({type:'reset',topic:'track',variant})
  expect(current().history).toEqual([])
  expect(current().seen).toEqual({})
})

test.each(['A','B'] as const)('纵向 %s 同一目标对照开放和管理，漏读截获阶段不能补猜',variant=>{
  const {current,send}=exercise('profile',variant)
  const turn={type:'control',id:'alt',action:variant==='A'?'right':'left'} as const
  const answer={type:'answer',choice:variant==='A'?'THR CLB · CLB → ALT* → ALT':'THR IDLE · DES → ALT* → ALT'} as const
  send(turn,turn,vertical,answer)
  expect(current().complete).toBe(false)
  send({...turn,action:'pull'},vertical,{...turn,action:'push'},vertical,thrust,...Array(8).fill(tick))
  expect(current().state.vertical).toBe('ALT*')
  expect(nextModeCheck(current())?.target).toBe('vertical')
  send(vertical,...Array(5).fill(tick),answer)
  expect(current().complete).toBe(false)
  send(vertical,answer)
  expect(current().complete).toBe(true)
  send(turn,answer)
  expect(current().complete).toBe(false)
})

test('读速度目标和推力左右两列，手柄收至 CL 后须重新读回',()=>{
  const {current,send}=exercise('thrust')
  const turn={type:'control',id:'speed',action:'right'} as const
  const answer={type:'answer',choice:'MAN MCT · 预位 → SPEED · 工作'} as const
  send(thrust,status,turn,turn,speed,{...turn,action:'pull'},speed,{...turn,action:'push'},speed)
  send({type:'control',id:'thrust-1',action:'retard'},status,answer)
  expect(current().complete).toBe(false)
  send(thrust,answer)
  expect(current().complete).toBe(true)
  send({type:'control',id:'athr'},{type:'control',id:'athr'},answer)
  expect(current().complete).toBe(false)
})

test('V/S 回零要做推入调平，旋转回零和选项不能代替操作',()=>{
  const {current,send}=exercise('level','B')
  const turn={type:'control',id:'vs',action:'left'} as const
  const answer={type:'answer',choice:'V/S −200 → V/S 0'} as const
  send(turn,turn,{...turn,action:'pull'},vertical,{...turn,action:'right'},{...turn,action:'right'},vertical,answer)
  expect(current().complete).toBe(false)
  send({...turn,action:'push'},vertical,answer)
  expect(current().complete).toBe(true)
})

test('只有机长 PFD 右列能证实退出。不把 AP 键等同于侧杆断开钮',()=>{
  const {current,send}=exercise('manual')
  const ap={type:'control',id:'ap-1'} as const
  const answer={type:'answer',choice:'AP 退出 · 仅右 FD · A/THR 退出'} as const
  send(status,ap,{type:'control',id:'athr'},status,ap,status,answer)
  expect(current().complete).toBe(false)
  send(ap,status,{type:'control',id:'ap-disc'},status,{type:'control',id:'disc-2'},{type:'control',id:'fd'},answer)
  expect(current().complete).toBe(false)
  send(status,answer)
  expect(current().complete).toBe(true)
})

test('转为 TRK / FPA 后直接拉出使用当前垂直运动的角度，避免把英尺每分钟写入角度窗',()=>{
  const open=operateModes(operateModes(initialModes('profile'),'alt','right'),'alt','pull')
  const fpa=operateModes(operateModes(open,'reference'),'vs','pull')
  expect(modeReadings(fpa)).toMatchObject({vertical:'FPA',vsWindow:'+3.4'})
})

test('截获后拉出改飞航向再次预位，不能沿用旧的截获读数',()=>{
  const {current,send}=exercise('track')
  const turn={type:'control',id:'hdg',action:'right'} as const
  const pull={...turn,action:'pull'} as const,push={...turn,action:'push'} as const
  send(turn,turn,pull,push,lateral,...Array(14).fill(tick),lateral)
  expect(nextModeCheck(current())).toBeUndefined()
  send(pull,turn,turn,push,...Array(14).fill(tick),lateral)
  expect(nextModeCheck(current())?.target).toBe('hdg')
})

test('改变航向后 NAV 未截获，管理爬降不能生效。反向修正后可以重新预位',()=>{
  const {current,send}=exercise('track')
  const turn={type:'control',id:'hdg',action:'right'} as const
  send(turn,turn,{...turn,action:'pull'},{...turn,action:'push'},lateral,turn,...Array(14).fill(tick))
  expect(current().state.navActive).toBe(false)
  expect(nextModeCheck(current())?.target).toBe('hdg')
  send({...turn,action:'left'},lateral,...Array(14).fill(tick),lateral)
  expect(nextModeCheck(current())).toBeUndefined()
})

test('反向 V/S 与远端高度只在短仪表片段内推进，不生成无限飞行或错误高度截获',()=>{
  const up=operateModes(operateModes(initialModes('profile'),'alt-step','right'),'alt','right')
  const open=advance(operateModes(up,'alt','pull'),60)
  expect(open.altitude).toBeLessThan(9000)
  expect(open.vertical).toBe('OP CLB')
  expect(operateModes(open,'tick')).toBe(open)
  const wrong=advance(operateModes(operateModes(up,'vs','left'),'vs','pull'),600)
  expect(wrong.altitude).toBeGreaterThan(7000)
  expect(operateModes(wrong,'tick')).toBe(wrong)
})

test.each([true,false])('横向选择、预位和截获均保持顶板 NAV & LOGO 原位 %s',nav=>{
  const start={...initialModes('track'),nav}
  const dial=operateModes(operateModes(start,'hdg','right'),'hdg','right')
  const vector=operateModes(dial,'hdg','pull')
  const armed=operateModes(vector,'hdg','push')
  const captured=advance(armed)
  expect([start,vector,armed,captured].map(s=>modeReadings(s)?.lateral)).toEqual(['NAV','HDG','HDG','NAV'])
  expect([start,vector,armed,captured].map(s=>systemIndications(s).nav)).toEqual([nav,nav,nav,nav])
})

test('V/S 与 FPA 纵向点读和历史记录同时读出数值与 ALT 预位，调平后去掉预位',()=>{
  const {send,current}=exercise('level')
  const alt={type:'control',id:'alt',action:'right'} as const
  const vs={type:'control',id:'vs',action:'right'} as const
  send(alt,alt,vs,vs,{...vs,action:'pull'},vertical)
  const rate=current().history.at(-1)!
  expect(modeDescription(rate)).toContain('V/S +0200 · ALT 预位')
  send({type:'control',id:'reference'},vertical)
  const angle=current().history.at(-1)!
  expect(modeDescription(angle)).toContain('FPA +0.5 · ALT 预位')
  send({...vs,action:'push'},vertical)
  expect(modeDescription(current().history.at(-1)!)).not.toContain('ALT 预位')
  expect(modeDescription(rate)).toContain('V/S +0200 · ALT 预位')
  expect(modeDescription(angle)).toContain('FPA +0.5 · ALT 预位')
})

test.each([['A','right','left'],['B','left','right']] as const)('未预位到达交汇区 %s，偏离后不能沿用旧交汇条件，重新对准才截获',(variant,turn,back)=>{
  const dial=operateModes(operateModes(initialModes('track',variant),'hdg',turn),'hdg',turn)
  const crossing=advance(operateModes(dial,'hdg','pull'))
  expect(modeReadings(crossing)).toMatchObject({lateral:'HDG',lateralArmed:''})
  expect(modeReadings(operateModes(crossing,'hdg','push'))?.lateral).toBe('NAV')
  const away=advance(operateModes(crossing,'hdg',turn))
  const armed=operateModes(away,'hdg','push')
  expect(modeReadings(armed)).toMatchObject({lateral:'HDG',lateralArmed:'NAV'})
  expect(modeReadings(advance(armed))).toMatchObject({lateral:'HDG',lateralArmed:'NAV'})
  const correct=operateModes(armed,'hdg',back)
  expect(modeReadings(advance(correct,1))).toMatchObject({lateral:'HDG',lateralArmed:'NAV'})
  expect(modeReadings(advance(correct))).toMatchObject({lateral:'NAV',lateralArmed:''})
})

test('交汇区改错选择后立即推入仍为预位，在下一帧前纠正也能恢复',()=>{
  const dial=operateModes(operateModes(initialModes('track'),'hdg','right'),'hdg','right')
  const crossing=advance(operateModes(dial,'hdg','pull'))
  const wrong=operateModes(operateModes(crossing,'hdg','right'),'hdg','push')
  expect(modeReadings(wrong)).toMatchObject({lateral:'HDG',lateralArmed:'NAV'})
  const restored=operateModes(wrong,'hdg','left')
  expect(modeReadings(advance(restored))).toMatchObject({lateral:'NAV',lateralArmed:''})
})

test('FCU 帽与指针各只操作本层，选择环没有推拉，窗口和邻键不响应',()=>{
  const sent:string[]=[]
  const dial=fcuDials((node,action)=>sent.push(node+' '+action))
  for(const node of ['hdg','alt','alt-step']) {
    const cap=dial(node)!,line=dial(node+'Line')!
    expect(cap.label).toBe(node==='alt-step'?'100 / 1000':node.toUpperCase())
    expect(line.label).toBe(cap.label)
    cap.turn(1)
    line.turn(-1)
    expect(sent.splice(0)).toEqual([node+' right',node+' left'])
    if(node==='alt-step') {
      expect(cap.press).toBeUndefined()
      expect(line.press).toBeUndefined()
    } else {
      cap.press!('pull')
      line.press!('push')
      expect(sent.splice(0)).toEqual([node+' pull',node+' push'])
    }
  }
  for(const name of ['fcu','exped','ap-1','altLabel','GlareLegend','speed','vs']) expect(dial(name)).toBeUndefined()
})

test('同一帧多格输入，双档选择环只记实际换档，内帽逐格保留',()=>{
  const sent:string[]=[]
  const dial=fcuDials((node,action)=>sent.push(node+' '+action),100)
  for(const direction of [-1,1,1,1,-1,-1] as const) dial('alt-step')!.turn(direction)
  expect(sent.splice(0)).toEqual(['alt-step right','alt-step left'])
  for(const node of ['hdg','alt']) {
    for(let n=0;n<3;n++) dial(node)!.turn(1)
    expect(sent.splice(0)).toEqual(Array(3).fill(node+' right'))
  }
})
