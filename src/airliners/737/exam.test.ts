import { expect, onTestFinished, test, vi } from 'vitest'
import { readAbilityMap } from '../../abilityMap'
import { readMistakeBook } from '../../mistakeBook'
import { examCases, replayExam, retryActions, type ExamAction } from './exam'
import { clearExams, examPrefix, loadExams, saveExam } from './examLog'
import { engineReading } from './engineLesson'

function act(...inputs:(string|number)[]):ExamAction[] {
  return inputs.map(item=>{
    if(typeof item==='number') return {answer:item}
    const [id,dir]=item.split('/')
    return {id,step:dir as 'back'|'read'|undefined}
  })
}
const power=act('bat-guard','ground-available','grd-pwr','pfd','advance','pfd','apu','advance',
  'apu-gen-1','apu-gen-2','source-1','source-2','transfer-1','transfer-2','apu-off-bus','pfd',1)
const start=act('beacon','fuel-aft-1','fuel-fwd-1','fuel-aft-2','fuel-fwd-2','pack-2/back','pack-1/back',
  'apu-bleed','eng-start-2','advance','start-2','advance','eng-start-1','advance','start-1','advance','nd','mfd-eng','right-nd',1)
const recover=act('isolation','advance','start-2','advance','duct-press','nd','mfd-eng','right-nd',0)
const post=act('gen-2','gen-1','apu-bleed','apu/back','advance','isolation/back','pack-2','pack-1',
  'hyd-1','hyd-2','gen-off-1','gen-off-2','duct-press','nd','mfd-sys','right-nd',2)
const turn=act('parking-brake','park-light','grd-pwr','start-1','start-2','advance','beacon','nd','pfd',1)
const secure=act('pack-1/back','pack-2/back','hyd-1','hyd-2','fuel-aft-1','fuel-aft-2','fuel-fwd-1',
  'fuel-fwd-2','grd-off','gpu','bat-guard','bat',0)

test('六个独立起点都需要机上证据，空交不能通过',()=>{
  const cases=examCases()
  expect(new Set(cases.map(x=>x.id)).size).toBe(6)
  for(const {id} of cases) expect(replayExam(id,act(0,1,2)).passed).toBe(false)
})

test('冷舱贯穿外电、自检、辅助供电、双发、发电交接与短停。早读和漏读均无效',()=>{
  const all=[...power,...start,...post,...turn]
  const r=replayExam('ground-A',all)
  expect(r.pending).toBeUndefined()
  expect(r.passed).toBe(true)
  expect(r.state).toMatchObject({brake:true,externalInUse:true,left:{phase:'stopped'},right:{phase:'stopped'}})
  expect(replayExam('ground-A',power.slice(0,5)).target).toBe('pfd')
  expect(replayExam('ground-A',power.filter((_,i)=>i!==5)).target).toBe('grd-pwr')
  expect(replayExam('ground-A',all.filter(a=>!('id'in a)||a.id!=='gen-off-2')).passed).toBe(false)
  expect(replayExam('ground-A',all.filter(a=>!('id'in a)||a.id!=='park-light')).passed).toBe(false)
  expect(replayExam('ground-A',[...all,...act('parking-brake')]).passed).toBe(false)
})

test('另一侧已运行，恢复右管后启动，交接到外电再结束供电。关闭后不以黑屏代替读回',()=>{
  const list=[...recover,...post.filter(a=>!('id'in a)||a.id!=='isolation'),...act('gpu'),...turn]
  expect(replayExam('ground-B',list).state).toMatchObject({brake:true,externalInUse:true})
  expect(replayExam('ground-B',list).passed).toBe(false)
  const r=replayExam('ground-B',[...list,...secure])
  expect(r.pending).toBeUndefined()
  expect(r.passed).toBe(true)
  expect(r.state).toMatchObject({brake:true,battery:false,externalAvailable:false})
  expect(replayExam('ground-B',[...list.filter(a=>!('id'in a)||a.id!=='nd'),...secure]).passed).toBe(false)
})

const original=act('cdu-rte','cdu','cdu-legs','cdu')
const change=(fix:string,line:number)=>act(...Array.from(fix,ch=>'cdu-'+ch),'cdu','lsk-'+line+'l','cdu')
const first=change('NEROT',2)
const routeA=[...act('grd-pwr','bat-guard','advance'),...original,...first,...act('lsk-6l','cdu'),...first,...act('exec','cdu','nd',1)]
const routeB=[...original,...change('LUMAB',1),...act('exec','nd','cdu',2)]
const listen=act('rtp-1','rtp-swap','audio-1','rtp-on-1','rtp-active','audio-1/read',0)
const code=act('xpdr-0','xpdr-6','xpdr-1','xpdr-2','xpdr','xpdr-mode/read','xpdr-select/read',2)

test('A 撤销保留原计划，执行后再读。发话、接收与代码的机型状态连贯，先前读数失效可重新核对',()=>{
  const all=[...routeA,...listen,...code]
  expect(replayExam('avionics-A',all).passed).toBe(true)
  expect(replayExam('avionics-A',all.filter(a=>!('id'in a)||a.id!=='lsk-6l')).passed).toBe(false)
  const interrupted=[...routeA,...listen,...act('audio-1'),...code]
  expect(replayExam('avionics-A',interrupted).target).toBe('audio-1')
  expect(replayExam('avionics-A',[...interrupted,...act('audio-1','audio-1/read',0)]).passed).toBe(true)
  expect(replayExam('avionics-A',[...all,...act('cdu-X')]).passed).toBe(false)
})

test.each([
  ['audio-1','radio','audio-1','radio-A'],
  ['cdu-X','plan','cdu-clr','A']
])('末段通过后操作 %s，交卷归到失效段，原题仍受理应答码读回',async(button,guide,target,lesson)=>{
  const actions=[...routeA,...listen,...code,...act(button)]
  const replay=replayExam('avionics-A',actions)
  expect(replay).toMatchObject({passed:false,guide,target,pending:{target}})
  expect(replay.current).toMatchObject({guide:'code',correct:2,pending:undefined})
  const next=replayExam('avionics-A',[...actions,...act(2)])
  expect(next.frames.at(-1)).toMatchObject({guide:'code',accepted:true})
  expect(next.current).toMatchObject({guide,target})
  const repair=guide==='radio'?act('audio-1','audio-1/read'):act('cdu-clr')
  expect(replayExam('avionics-A',[...actions,...repair,...act(2)]).passed).toBe(true)

  const key=examPrefix+'case'
  vi.stubGlobal('localStorage',{length:1,key:()=>key,getItem:(k:string)=>k===key?
    JSON.stringify({id:'avionics-A',date:10,rules:2,kind:'solo',actions}):null})
  onTestFinished(()=>{vi.unstubAllGlobals()})
  const {items}=await readMistakeBook('737')
  expect(items).toHaveLength(1)
  expect(items[0]).toMatchObject({title:replay.pending!.hint,practiceHref:'#/cockpit/737/learn/avionics/'+lesson})
  const area=(await readAbilityMap('737')).abilities.find(item=>item.id==='navigation')!
  expect(area.checks.map(check=>[check.id,check.state])).toEqual(
    ['radio','plan','code'].map(id=>[id,id===guide?'review':'passed']))
})

test('B 保留第二点，VHF 2 已现用而无声，换机与方式不同。先做调台也能取证',()=>{
  const list=[...act('rtp-1','audio-1','audio-1/read','rtp-active','rtp-on-1'),...routeB,...act(1,'xpdr-mode/back',
    'xpdr-mode/back','xpdr-select','xpdr-mode/read','xpdr-select/read','xpdr',0)]
  expect(replayExam('avionics-B',list).passed).toBe(true)
  expect(replayExam('avionics-B',list.filter(a=>!('id'in a)||a.id!=='nd')).passed).toBe(false)
  expect(replayExam('avionics-B',[...list.slice(0,-1),...act('grd-off','grd-pwr','advance',0)]).passed).toBe(false)
})

const nav=act('nd','pfd','heading','heading','advance','pfd',0)
const ap=act('pfd','ap-disc','pfd','reset-0/read','reset-0','pfd',0)
const vertical=act('altitude','altitude','altitude','pfd','vs-mode','vs','vs','vs','vs','pfd','advance','pfd','advance','pfd',2)
const at=act('pfd','at-disc-2','reset-1/read','pfd','reset-1','pfd',2)

test('模式 A 从 LNAV 等待到跟随，再只退 AP。遗漏等待证据或再次改为 HDG SEL 不通过',()=>{
  const actions=[...nav,...ap]
  const r=replayExam('modes-A',actions)
  expect(r.passed).toBe(true)
  expect(r.state).toMatchObject({autopilot:false,thrust:'MCP SPD',roll:'LNAV',fd:true})
  expect(replayExam('modes-A',actions.filter((_,i)=>i!==1)).passed).toBe(false)
  expect(replayExam('modes-A',[...nav,...act('hdg-sel'),...ap]).passed).toBe(false)
  expect(replayExam('modes-A',[...nav,...act('pfd','ap-disc','reset-0','pfd',0)]).passed).toBe(false)
})

test('模式 B 从有效 LNAV 修正高度，保持 AP 只退 A/T。预选、单读亮灯和确认后未复读都无效',()=>{
  const r=replayExam('modes-B',[...vertical,...at])
  expect(r.passed).toBe(true)
  expect(r.state).toMatchObject({autopilot:true,thrust:'',roll:'LNAV',actualAltitude:10300})
  expect(replayExam('modes-B',[...vertical.slice(0,4),...act(2),...at]).passed).toBe(false)
  expect(replayExam('modes-B',[...vertical,...at.filter((_,i)=>i!==5)]).passed).toBe(false)
  expect(replayExam('modes-B',[...vertical,...at.filter((_,i)=>i!==2)]).passed).toBe(false)
})

test('指出错误行、重新读回和修正帧，按偏差补练恢复当时真实暂存，末次答题不代填',()=>{
  const actions=[...act('cdu-X','lsk-1l','cdu-clr','cdu-clr'),...routeB.slice(0,-1),...act(1,2)]
  const r=replayExam('avionics-B',actions)
  expect(r.frames[1].issue).toBeDefined()
  expect(r.frames[1].fixedAt).toBe(3)
  expect(r.frames.at(-2)?.fixedAt).toBe(actions.length)
  expect(replayExam('avionics-B',retryActions(r.frames,2)).state).toMatchObject({scratchpad:'X',message:'INVALID ENTRY'})
  const finished=replayExam('modes-A',[...nav,...ap])
  expect(replayExam('modes-A',retryActions(finished.frames,finished.frames.length)).passed).toBe(false)
})

test('误拨不抵消当前遗漏，纠正后定位到实际修正动作',()=>{
  const r=replayExam('modes-A',act(0,'heading','nd','pfd'))
  expect(r.frames[0].fixedAt).toBe(3)
  const x=replayExam('ground-A',act(1,'bat-guard/back','bat-guard'))
  expect(x.frames[0].fixedAt).toBe(3)
})

test('只重放本机型输入，拒绝坏档和不允许的动作，多次交卷分别保留，清理按前缀隔离',()=>{
  const data=new Map([['learning-airplane-driving:a320:exam:v1:1','a'],['old','c']])
  const storage={get length(){return data.size},key:(i:number)=>[...data.keys()][i],getItem:(k:string)=>data.get(k),
    setItem:(k:string,v:string)=>data.set(k,v),removeItem:(k:string)=>data.delete(k)} as unknown as Storage
  for(const kind of ['solo','guided','retry'] as const)
    expect(saveExam({id:'modes-A',kind,actions:[...nav,...ap]},storage)).toBe('')
  data.set(examPrefix+'x','?')
  data.set(examPrefix+'fake',JSON.stringify({id:'ground-A',date:42,kind:'solo',actions:[{id:'mcdu'}],passed:true}))
  const {records,warning}=loadExams(storage)
  expect(records).toHaveLength(3)
  expect(records.every(x=>x.passed)).toBe(true)
  expect(warning).toMatch(/损坏/)
  expect(clearExams(storage)).toBe('')
  expect(Array.from(data.values())).toEqual(['a','c'])
  expect(saveExam({id:'modes-A',kind:'solo',actions:[]},{} as Storage)).toMatch(/未保存/)
})

test('无关故障不能冲掉原有遗漏，手柄错误在真正建立流量之后才修正',()=>{
  const pending=replayExam('modes-A',act(0,'fd','fd'))
  expect(pending.frames[0].fixedAt).toBeUndefined()
  const r=replayExam('ground-B',act('start-2','start-2','isolation','advance','start-2'))
  expect(r.frames[0].issue?.target).toBe('start-2')
  expect(r.frames[0].fixedAt).toBe(5)
})

test('机上电源交接后，发动机状态发生变化会清除先前的主屏读回',()=>{
  const r=replayExam('ground-A',[...power.slice(0,-1),...start.slice(0,-4),...act(1)])
  expect(r.frames.at(-1)?.accepted).toBe(false)
})

test('选择器和手柄不等于两个发动机都稳定，离线灯不能跨侧补签',()=>{
  const alt=act('isolation','start-2','advance','nd','duct-press','mfd-eng','right-nd',0)
  expect(replayExam('ground-B',alt).frames.at(-1)?.accepted).toBe(false)
  const alarms=act('pfd','ap-disc','reset-0/read','reset-0','disengage','cmd-b','pfd','reset-0','disengage','pfd',0)
  expect(replayExam('modes-A',[...nav,...alarms]).passed).toBe(false)
})

test('考卷段落标题不带原专项题的组别，防止将模式 A 标成课内 B',()=>{
  for(const {id} of examCases()) expect(replayExam(id,[]).title).not.toMatch(/^[A-G]\s/)
})

test('重放或撤销时，输入目标以最后一次选择的实体为准。只读数字和删除不改码',()=>{
  const list=act('cdu-Q','xpdr','xpdr-4','xpdr-1/read','xpdr-clr/read','rtp-0')
  const result=replayExam('avionics-B',list)
  expect(result.state).toMatchObject({entry:'4',scratchpad:'Q'})
  expect(result.atc).toBe(true)
  expect(replayExam('avionics-B',retryActions(result.frames,3)).atc).toBe(true)
  expect(replayExam('avionics-B',list.slice(0,1)).atc).toBe(false)
  expect(replayExam('avionics-B',[...list,...act('cdu')]).atc).toBe(false)
  expect(replayExam('avionics-A',[...routeA,...listen]).atc).toBe(true)
})

test('关车、管压异常、发电交接和代码方式的错答分别指向可核对证据的实物',()=>{
  const list=[...power,...start,...post]
  expect(replayExam('ground-B',[...recover.slice(0,-1),...act(2)]).frames.at(-1)?.target).toBe('duct-press')
  expect(replayExam('ground-A',[...list.slice(0,-1),...act(0)]).frames.at(-1)?.target).toBe('gen-off-1')
  expect(replayExam('ground-A',[...list,...turn.slice(0,-1),...act(0)]).frames.at(-1)?.screen).toBe('pfd')
  const second=[...routeB,...act('rtp-1','audio-1','audio-1/read','rtp-active','rtp-on-1',1,'xpdr-mode/back',
    'xpdr-mode/back','xpdr-select','xpdr-mode/read','xpdr-select/read','xpdr',2)]
  expect(replayExam('avionics-B',second).frames.at(-1)?.target).toBe('xpdr-mode')
})

test('复盘分开作答现场、等待时主屏、撤回后原计划及初始方式',()=>{
  const waiting=replayExam('modes-A',[...nav.slice(0,-1),...act(1)]).frames.at(-1)!
  expect(waiting.state).toMatchObject({roll:'LNAV'})
  expect(waiting.source).toMatchObject({step:2,target:'pfd',state:{roll:'HDG SEL',armed:true}})
  expect(waiting.issue?.hint).toContain('等待')
  const early=replayExam('modes-A',act('pfd',1)).frames.at(-1)!
  expect(early).toMatchObject({target:'nd',source:{step:1,target:'pfd',screen:'pfd',question:'等待时，横向仍按什么引导？'}})
  const route=replayExam('avionics-A',[...routeA,...listen]).frames
  expect(route[routeA.length-1].source).toMatchObject({step:17,target:'cdu',state:{page:'LEGS',active:['LUMAB','RINAX','VESIK'],pendingChange:false}})
  expect(route[routeA.length-1].state).toMatchObject({active:['LUMAB','NEROT','VESIK']})
  expect(route.at(-1)?.source).toMatchObject({target:'rtp-active',state:{vhf:1,radios:[{}, {active:121900}]}})
  const second=[...routeB,...act('rtp-1','audio-1','audio-1/read','rtp-active','rtp-on-1',1,'xpdr-mode/back',
    'xpdr-mode/back','xpdr-select','xpdr-mode/read','xpdr-select/read','xpdr',2)]
  const code=replayExam('avionics-B',second).frames.at(-1)!
  expect(code.state).toMatchObject({mode:0})
  expect(code.source).toMatchObject({step:0,target:'xpdr-mode',state:{mode:2}})
  expect(replayExam('ground-B',recover).frames.at(-1)?.source).toMatchObject({step:0,target:'duct-press'})
})

test('缺项按各自证据修正，前置条件变化、同屏误页和无效动作都不覆盖修正时刻',()=>{
  const r=replayExam('modes-A',act(0,'fd',0,'nd','fd'))
  expect(r.frames[0].fixedAt).toBe(4)
  expect(r.frames[2].fixedAt).toBe(5)
  expect(replayExam('modes-A',act(0,'fd','nd','fd')).frames[0].fixedAt).toBe(3)
  const route=replayExam('avionics-B',act('cdu-rte',0,'cdu-legs','cdu',0,'cdu-rte','cdu'))
  expect(route.frames[1].fixedAt).toBe(7)
  expect(route.frames[4].fixedAt).toBe(6)
  const ground=replayExam('ground-A',act('bat-guard',1,'bat-guard',1,'ground-available','bat-guard'))
  expect(ground.frames[1].fixedAt).toBe(5)
  expect(ground.frames[3].fixedAt).toBe(6)
  const v=replayExam('modes-B',act('altitude','altitude','altitude',0,'fd','vs-mode','pfd','alt-hld','pfd'))
  expect(v.frames[3].fixedAt).toBe(9)
})

test('末次读回答对后重读仪表保留成绩，误答或证据被改动才失效，补练不沿用通过',()=>{
  const done=[...nav,...ap,...act('pfd','nd')]
  const result=replayExam('modes-A',done)
  expect(result.passed).toBe(true)
  expect(replayExam('modes-A',retryActions(result.frames,done.length)).passed).toBe(false)
  expect(replayExam('modes-A',[...done,...act(2)]).passed).toBe(false)
  expect(replayExam('modes-A',[...done,...act('hdg-sel')]).passed).toBe(false)
  const radio=[...routeA,...listen,...code,...act('cdu','xpdr')]
  expect(replayExam('avionics-A',radio).passed).toBe(true)
  expect(replayExam('avionics-A',[...radio,...act('audio-1')]).passed).toBe(false)
  expect(replayExam('ground-A',[...power,...start,...post,...turn,...act('pfd')]).passed).toBe(true)
})

test('六卷逐步插入提前读回，每个遗漏都在真实操作中补齐，不在整段读回时补记',()=>{
  const groundB=[...recover,...post.filter(a=>!('id'in a)||a.id!=='isolation'),...act('gpu'),...turn,...secure]
  const avB=[...routeB,...act('rtp-1','audio-1','audio-1/read','rtp-active','rtp-on-1',1,'xpdr-mode/back',
    'xpdr-mode/back','xpdr-select','xpdr-mode/read','xpdr-select/read','xpdr',0)]
  for(const [id,list] of [
    ['ground-A',[...power,...start,...post,...turn]],['ground-B',groundB],
    ['avionics-A',[...routeA,...listen,...code]],['avionics-B',avB],
    ['modes-A',[...nav,...ap]],['modes-B',[...vertical,...at]]
  ] as const) {
    for(const [i,step] of list.entries()) {
      if('answer'in step) continue
      const {frames,passed}=replayExam(id,[...list.slice(0,i),...act(0),...list.slice(i)])
      const missed=frames[i]
      const label=id+' / '+(i+1)+' / '+missed.target
      expect.soft(missed.missing,label).toBe(true)
      expect.soft(missed.fixedAt,label).toBeGreaterThan(i+1)
      if(missed.fixedAt) expect.soft(frames[missed.fixedAt-1].action,label).toHaveProperty('id')
      expect.soft(passed,label).toBe(true)
    }
  }
})

test('切换发电来源、错误副屏页面或断电确认不可补上原读数',()=>{
  const ext=act('bat-guard','ground-available',1,'gpu','grd-pwr','gpu','grd-pwr')
  expect(replayExam('ground-A',ext).frames[2].fixedAt).toBe(7)
  const apu=[...power.slice(0,-2),...act(1,'grd-pwr','pfd','apu-gen-1','apu-gen-2','pfd')]
  const r=replayExam('ground-A',apu)
  expect(r.frames.at(-6)).toMatchObject({target:'pfd',fixedAt:apu.length})
  const wrong=[...recover.slice(0,-2),...act(0,'mfd-sys','right-nd','mfd-eng','right-nd')]
  expect(replayExam('ground-B',wrong).frames.at(-5)).toMatchObject({target:'right-nd',fixedAt:wrong.length})
  const cdu=replayExam('avionics-B',act('lsk-1l','grd-off','cdu-clr'))
  expect(cdu.frames[0].fixedAt).toBeUndefined()
})

test('错误 VHF 窗、未选中的应答机、非 STBY 方式和错误代码均不能代替所缺读数',()=>{
  const vhf=[...routeA,...act('rtp-1','rtp-swap','audio-1','rtp-on-1',0,'rtp-0','rtp-active','rtp-1','rtp-active')]
  expect(replayExam('avionics-A',vhf).frames.at(-5)).toMatchObject({target:'rtp-active',fixedAt:vhf.length})
  for(const wrong of ['xpdr-select','xpdr-mode','xpdr-7']) {
    const undo=wrong==='xpdr-mode'?'xpdr-mode/back':wrong==='xpdr-select'?wrong:'xpdr-clr'
    const list=[...routeA,...listen,...code.slice(0,4),...act(2,wrong,'xpdr',undo,'xpdr')]
    expect.soft(replayExam('avionics-A',list).frames.at(-5),wrong).toMatchObject({target:'xpdr',fixedAt:list.length})
  }
})

test('断开按钮可用另一侧，误读告警和失效的预先读数必须重新取证',()=>{
  const off=[...nav,...act('pfd',0,'right-ap-disc',0,'reset-1/read','right-reset-0/read','pfd','reset-0','pfd',0)]
  const r=replayExam('modes-A',off)
  expect(r.frames[nav.length+1]).toMatchObject({target:'ap-disc',fixedAt:nav.length+3})
  expect(r.frames[nav.length+3]).toMatchObject({target:'reset-0',fixedAt:nav.length+6})
  expect(r.passed).toBe(true)
  const lost=[...nav,...act('pfd','ap-disc',0,'reset-0','disengage','cmd-b','reset-0/read')]
  expect(replayExam('modes-A',lost).frames.at(-5)?.fixedAt).toBeUndefined()
  const last=[...nav,...ap.slice(0,-2),...act(0,'cmd-a','pfd','ap-disc','pfd','reset-0/read','reset-0','pfd',0)]
  const again=replayExam('modes-A',last)
  expect(again.frames.at(-9)).toMatchObject({target:'pfd',fixedAt:last.length-1})
  expect(again.passed).toBe(true)
})

test('已补读的等待证据保留首次修正时刻，随后失去 LNAV、断电、关接收会阻止通过',()=>{
  const fixed=act('nd',0,'pfd','heading','heading','advance','pfd',0)
  const cleared=replayExam('modes-A',[...fixed,...ap,...act('hdg-sel','pfd')])
  expect(cleared.frames[1]).toMatchObject({target:'pfd',fixedAt:3})
  expect(cleared.passed).toBe(false)
  const result=[...routeA,...listen,...code]
  expect(replayExam('avionics-A',[...result,...act('grd-off','grd-pwr','advance')]).passed).toBe(false)
  expect(replayExam('avionics-A',[...result,...act('audio-1','audio-1','audio-1/read')]).passed).toBe(false)
})

test('外电可用灯须真实亮起，错误管压和错误速度的推进不能修正同一个目标',()=>{
  const lamp=replayExam('ground-A',act('bat-guard',1,'gpu','ground-available','gpu','ground-available'))
  expect.soft(lamp.frames[1]).toMatchObject({target:'ground-available',fixedAt:6})
  const list=[...power,...start,...post.slice(0,-5),...act('nd',1,'bleed-1','duct-press','bleed-1','duct-press')]
  expect.soft(replayExam('ground-A',list).frames.at(-5)).toMatchObject({target:'duct-press',fixedAt:list.length})
  const early=[...vertical.slice(0,10),...act(2,'vs/back','advance')]
  const r=replayExam('modes-B',early)
  expect(r.frames.at(-3)?.target).toBe('advance')
  expect.soft(r.frames.at(-3)?.fixedAt).toBeUndefined()
})

test('允许的等效接通操作也指向实物时刻，机械动作无效果时不提前记分',()=>{
  const cmd=replayExam('modes-A',act('ap-disc','reset-0',0,'disengage','cmd-b','reset-0','disengage','cmd-b'))
  expect.soft(cmd.frames[2]).toMatchObject({target:'cmd-a',fixedAt:8})
  const vs=replayExam('modes-B',[...vertical.slice(0,4),...act(2,'vs')])
  expect.soft(vs.frames[4]).toMatchObject({target:'vs-mode',fixedAt:6})
})

test('断开后关机长 F/D 或仅重开指引不能补末次读屏，重新完成同一侧取证后才算',()=>{
  for(const [id,begin,disconnect,restore] of [
    ['modes-A',[...nav,...act('right-fd')],ap,act('cmd-a')],
    ['modes-B',vertical,at,act('at-arm','speed-mode')]
  ] as const) {
    const early=[...begin,...disconnect.slice(0,-2),...act(2)]
    const lost=[...early,...act('fd','pfd','fd','pfd')]
    const r=replayExam(id,lost)
    expect(r.frames[early.length-1].target).toBe('pfd')
    expect.soft(r.frames[early.length-1].fixedAt,id).toBeUndefined()
    const again=replayExam(id,[...lost,...restore,...disconnect])
    expect.soft(again.frames[early.length-1].fixedAt,id).toBe(again.frames.length-1)
    expect(again.passed,id).toBe(true)
  }
})

test('副屏 ENG 和 SYS 的修正须双发稳定、页别正确且两列读数与目标相符',()=>{
  const eng=[...recover.slice(0,-2),...act(0,'start-2','right-nd')]
  const r=replayExam('ground-B',eng)
  expect(r.state).toMatchObject({eng:true,right:{phase:'stopping'}})
  expect.soft(r.frames.at(-3)?.fixedAt).toBeUndefined()
  const restarted=[...eng,...act('advance','eng-start-2','advance','start-2','advance','right-nd')]
  expect.soft(replayExam('ground-B',restarted).frames[eng.length-3]).toMatchObject({target:'right-nd',fixedAt:restarted.length})
  const sys=[...power,...start,...post.slice(0,-2),...act(2)]
  const stopped=replayExam('ground-A',[...sys,...act('start-1','right-nd')])
  expect(stopped.state).toMatchObject({sys:true,left:{phase:'stopping'}})
  expect.soft(stopped.frames.at(-3)?.fixedAt).toBeUndefined()
  const resumed=[...sys,...act('start-2','right-nd','advance','isolation','eng-start-2','advance','start-2','advance','right-nd')]
  const after=replayExam('ground-A',resumed)
  expect(after.state).toMatchObject({sys:true,right:{phase:'running'}})
  expect.soft(after.frames[sys.length-1].fixedAt).toBe(resumed.length)
  const hyd=[...sys,...act('hyd-3','hyd-2','right-nd','hyd-3','hyd-2','right-nd')]
  expect.soft(replayExam('ground-A',hyd).frames[sys.length-1]).toMatchObject({target:'right-nd',fixedAt:hyd.length})
})

test('从 VIA 翻回 RTE 的前后翻页键都能修正，其他页无效，随后的点读分别计时',()=>{
  for(const key of ['cdu-prev','cdu-next']) {
    const r=replayExam('avionics-B',act('cdu-rte','cdu-next',2,key,2,'cdu'))
    expect.soft(r.frames[2],key).toMatchObject({target:'cdu-rte',fixedAt:4})
    expect(r.frames[4]).toMatchObject({target:'cdu',fixedAt:6})
    expect(replayExam('avionics-B',act(2,key,'cdu-legs',key)).frames[0].fixedAt).toBeUndefined()
  }
})

test('两侧断开钮均可再次按下确认对应告警，修正定位在告警消失的实物帧',()=>{
  for(const [id,begin,disconnect,answer,target,buttons] of [
    ['modes-A',nav,ap,0,'reset-0',['ap-disc','right-ap-disc']],
    ['modes-B',vertical,at,2,'reset-1',['at-disc-1','at-disc-2']]
  ] as const) {
    const early=[...begin,...disconnect.slice(0,4),...act(answer)]
    for(const button of buttons) {
      const r=replayExam(id,[...early,...act(button+'/read',button,'pfd',answer)])
      expect(r.passed,button).toBe(true)
      expect.soft(r.frames[early.length-1],button).toMatchObject({target,fixedAt:early.length+2})
    }
  }
})

test('另一路断开钮确认不消除原告警，再次按断开钮也不能代替漏读的闪灯',()=>{
  for(const [id,begin,disconnect,answer,alarm,other] of [
    ['modes-A',nav,ap,0,'apAlert','at-disc-2'],
    ['modes-B',vertical,at,2,'atAlert','right-ap-disc']
  ] as const) {
    const cross=replayExam(id,[...begin,...disconnect.slice(0,4),...act(answer,other,other)])
    expect(cross.state).toMatchObject({[alarm]:true})
    expect(cross.frames.at(-3)?.fixedAt).toBeUndefined()
    const missed=replayExam(id,[...begin,...disconnect.slice(0,2),...act(answer),disconnect[1]])
    expect(missed.frames.at(-2)?.issue?.hint).toContain('闪灯')
    expect(missed.frames.at(-2)?.fixedAt).toBeUndefined()
  }
})

test('航电 A 漏读原航段，第一次撤回后点读不能兼作撤回证据，须恢复原航段再改再撤',()=>{
  const early=[...act('grd-pwr','bat-guard','advance'),...original.slice(0,-1),...first,...act('lsk-6l','cdu','cdu')]
  const send=[...first,...act('exec','cdu','nd',1)]
  const missed=[...early,...send]
  const r=replayExam('avionics-A',missed)
  expect(r.frames.at(-1)).toMatchObject({accepted:false,missing:true,target:'cdu-R'})
  expect(r.frames.at(-1)?.source).toBeUndefined()
  expect(replayExam('avionics-A',[...missed,...listen,...code]).passed).toBe(false)
  const restored=[...missed,...change('RINAX',2),...act('exec','cdu'),...first,...act('lsk-6l','cdu')]
  const done=replayExam('avionics-A',[...restored,...send,...listen,...code])
  expect(done.frames[missed.length-1].fixedAt).toBe(missed.length+1)
  expect(done.frames[restored.length+send.length-1].source).toMatchObject({
    step:restored.length,state:{pendingChange:false,active:['LUMAB','RINAX','VESIK']}
  })
  expect(done.passed).toBe(true)
})

test('地面 A 启动后换源同压、停转后恢复同压，均须在新状态点读后才能交接',()=>{
  for(const [target,setup,skip,expected] of [
    ['duct-press',act('bleed-1','duct-press','bleed-1'),['duct-press'],'L 38 / R 36 PSI'],
    ['right-nd',act('hyd-1','hyd-2','mfd-sys','start-2','advance','right-nd','eng-start-2','advance','start-2','advance'),
      ['hyd-1','hyd-2','mfd-sys','right-nd'],'A 3000 / B 2980 PSI']
  ] as const) {
    const missed=[...power,...start,...setup,...post.filter(a=>!('id'in a)||!skip.some(id=>id===a.id))]
    const r=replayExam('ground-A',missed)
    const early=r.frames.slice(power.length+start.length).find(f=>'id'in f.action&&f.action.id===target)?.state
    expect(early&&'eng'in early&&engineReading(early,target)).toContain(expected)
    expect('eng'in r.state&&engineReading(r.state,target)).toContain(expected)
    expect(r.frames.at(-1)).toMatchObject({target,accepted:false,missing:true})
    expect(replayExam('ground-A',[...missed,...turn]).passed).toBe(false)
    const done=replayExam('ground-A',[...missed,...act(target,2),...turn])
    expect(done.frames[missed.length-1].fixedAt).toBe(missed.length+1)
    expect(done.passed,target).toBe(true)
  }
})

test('地面 A 漏读交接后的双侧管压，重新换回 APU 读出同一组数字不能修正',()=>{
  const missing=[...power,...start,...post.slice(0,-5),...act('nd',2)]
  const opened=[...missing,...act('isolation','duct-press','isolation/back','duct-press')]
  expect.soft(replayExam('ground-A',opened).frames[missing.length-1].fixedAt).toBe(opened.length)
  const changes=act('apu','advance','apu-bleed','bleed-1','duct-press')
  const stale=replayExam('ground-A',[...missing,...changes])
  expect(stale.frames[missing.length-1].target).toBe('duct-press')
  expect('eng'in stale.state&&engineReading(stale.state,'duct-press')).toBe('L 38 / R 36 PSI')
  expect(stale.frames[missing.length-1].fixedAt).toBeUndefined()
  const fixed=[...missing,...changes,...act('bleed-1','apu-bleed','apu/back','advance','duct-press')]
  expect(replayExam('ground-A',fixed).frames[missing.length-1].fixedAt).toBe(fixed.length)
})

test('地面 A 旧卷仍按旧动作判定，新卷在发生偏差的帧指出分侧、准备或供电缺口',()=>{
  const preparation=start.slice(0,8),finish=start.slice(16)
  const overlap=act('eng-start-2','eng-start-1','advance','start-2','start-1','advance')
  const late=(part:string[])=>[...preparation.filter(a=>!('id'in a)||!part.includes(a.id)),
    ...start.slice(8,16),...preparation.filter(a=>'id'in a&&part.includes(a.id)),...finish]
  const blackout=act('parking-brake','park-light','start-1','start-2','advance','beacon','grd-pwr','advance','nd','pfd',1)
  for(const [section,shutdown,problem] of [
    [[...preparation,...overlap,...finish],turn,'同时预转'],
    [late(['pack-1','pack-2']),turn,'PACK'],[late(['beacon']),turn,'ANTI COLL'],
    [start,blackout,'交流供电中断']
  ] as const) {
    const actions=[...power,...section,...post,...shutdown]
    expect(replayExam('ground-A',actions,true).passed).toBe(true)
    const current=replayExam('ground-A',actions)
    expect.soft(current.passed,problem).toBe(false)
    expect.soft(current.frames.some(f=>'id'in f.action&&f.issue?.hint.includes(problem)),problem).toBe(true)
  }
  const opposite=act('eng-start-1','advance','start-1','advance','eng-start-2','advance','start-2','advance')
  const corrected=act('eng-start-2','eng-start-1','eng-start-2','eng-start-1')
  for(const section of [opposite,[...corrected,...opposite]]) {
    const result=replayExam('ground-A',[...power,...preparation,...section,...finish,...post,...turn])
    expect(result.passed).toBe(true)
    expect(result.frames.find(f=>f.accepted&&f.guide==='start')?.source?.state).toMatchObject({left:{phase:'running'},right:{phase:'stopped'}})
    expect(result.frames.at(-1)?.source?.state).toMatchObject({externalInUse:true})
  }
})

test('同一组迟开灯的历史输入带旧规则才通过，忽略存档 passed',()=>{
  const actions=[...power,...start.slice(1,16),...act('beacon'),...start.slice(16),...post,...turn]
  const record={id:'ground-A',kind:'solo',date:17,actions}
  const stored=new Map([[examPrefix+'old',JSON.stringify({...record,passed:false})],
    [examPrefix+'new',JSON.stringify({...record,passed:true,rules:2})]])
  const storage={length:stored.size,key:(i:number)=>[...stored.keys()][i],getItem:(k:string)=>stored.get(k)} as unknown as Storage
  expect(loadExams(storage).records.map(({legacy,passed})=>[legacy,passed])).toEqual([[true,true],[false,false]])
})

test('地面 A 先接外电后合 BAT、先关一发再交给外电均保留证据；短停只有 APU 连续供电不能冒充外电交接',()=>{
  const earlyPower=act('grd-pwr','ground-available','advance','pfd','bat-guard')
  const begin=[...earlyPower,...power.slice(6),...start,...post]
  const delayed=act('parking-brake','park-light','start-1','grd-pwr','start-2','advance','beacon','nd','pfd',1)
  expect(replayExam('ground-A',[...begin,...delayed]).passed).toBe(true)
  const apu=act('parking-brake','park-light','apu','advance','apu-gen-1','start-1','start-2','advance','grd-pwr','apu/back','advance','beacon','nd','pfd',1)
  const result=replayExam('ground-A',[...begin,...apu])
  expect(result.passed).toBe(false)
  expect(result.pending?.hint).toContain('最后一侧关断时尚未交给')
  expect(result.frames.at(-1)?.source?.state).toMatchObject({apuGen:[true,false],externalInUse:false})
})

test('短停失电后双发仍稳定，接回单台、两台发电机或外电都不能补签连续供电；退到失电前可重新交接',()=>{
  const beforeLoss=[...power,...start,...post,...act('gen-1/back')]
  for(const restore of [act('gen-1'),act('gen-2','gen-1'),act('grd-pwr')]) {
    const actions=[...beforeLoss,...act('gen-2/back'),...restore,...turn]
    expect(replayExam('ground-A',actions,true).passed).toBe(true)
    const failed=replayExam('ground-A',actions)
    expect.soft(failed.passed).toBe(false)
    expect.soft(failed.pending?.hint).toContain('交流供电中断')
    expect.soft(failed.frames[beforeLoss.length].fixedAt).toBeUndefined()
    const retry=retryActions(failed.frames,beforeLoss.length)
    expect(replayExam('ground-A',[...retry,...turn]).passed).toBe(true)
  }
})
