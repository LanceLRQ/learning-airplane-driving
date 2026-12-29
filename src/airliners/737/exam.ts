import { engineLabels, sides, type EngineAction } from './engines'
import { engineBrief, engineCases, nextEngineCheck, observe as operateGround, round as ground, type EngineRound } from './engineLesson'
import { systemCases, nextSystemCheck } from './systemsLesson'
import { systemIndications } from './systems'
import { avionicsParts, cduKeys, initialAvionics, type AvionicsAction } from './avionics'
import { avionicsCases, nextAvionicsCheck, observe as operateRadio, round as radio, type AvionicsRound } from './avionicsLesson'
import { modeNodes, operateModes, type ModeAction, type ModeStep } from './modes'
import { modeCases, nextModeCheck, observe as operateMode, round as modes, type ModeRound } from './modeLesson'
import { pickPart } from './cockpit'

const papers={
  'ground-A':'地面整套 A · 从冷舱到短停',
  'ground-B':'地面整套 B · 从单发到离机',
  'avionics-A':'航电修改 A · 撤回再执行',
  'avionics-B':'航电修改 B · 更换首点',
  'modes-A':'模式纠错 A · 航线跟随与断开',
  'modes-B':'模式纠错 B · 高度截获与断开'
}
export type ExamId=keyof typeof papers
export function examCases() {
  return Object.entries(papers).map(([id,title])=>({id:id as ExamId,title}))
}
export type ExamAction={id:string;step?:ModeStep}|{answer:number}
type Paper=
  |{type:'ground';round:EngineRound;power:boolean;usedExternal:boolean}
  |{type:'avionics';round:AvionicsRound;done:AvionicsRound['start'][]}
  |{type:'modes';round:ModeRound}
type Need={process?:boolean;target:string;region:string;hint:string;expected?:string;met?:(p:Paper)=>boolean}
type Frame={
  source?:{step:number;target:string;screen:string;state:Paper['round']['state'];label:string;question:string}
  outstanding?:boolean
  action:ExamAction;state:Paper['round']['state'];title:string
  label:string;target:string;screen:string;guide:string
  accepted?:boolean;completed?:boolean;issue?:Need;missing?:boolean;fixedAt?:number
}

function initial(id:ExamId,legacy:boolean):Paper {
  const a=id.endsWith('A')
  if(id.startsWith('ground')) return {type:'ground',round:ground(a?'cold':'right',legacy),power:a,usedExternal:false}
  if(id.startsWith('avionics')) {
    const round=radio(a?'A':'B')
    if(!a) {
      const {radios,monitor}=initialAvionics('radio-B')
      const {code,mode}=initialAvionics('atc-B')
      round.state={...round.state,radios,monitor,code,mode}
    }
    return {type:'avionics',round,done:[]}
  }
  const round=modes(a?'nav':'vertical')
  const start=operateModes(round.state,'lnav')
  round.state=a?start:operateModes({...start,heading:90},'advance')
  return {type:'modes',round}
}

function question(p:Paper) {
  if(p.type==='ground') {
    const {round:r}=p
    if(p.power) {
      const system=(q:typeof p)=>({...q.round,start:'cold' as const,usedExternal:q.usedExternal,history:[]})
      const check=nextSystemCheck(system(p))
      return {...systemCases.cold,title:'冷舱交接',guide:p.usedExternal?'apu':'power',readout:'pfd',
        pending:check&&{...check,met:(q:Paper)=>q.type==='ground'&&check.met(system(q))}}
    }
    const check=nextEngineCheck(r)
    const {stage}=r
    const met=(q:Paper)=>{
      if(q.type!=='ground'||!check?.met(q.round)) return false
      if(stage!=='post'||check.target!=='duct-press') return true
      // 本段要核实两台发动机各自供气，换回 APU 或打开跨供也可能显示同一组数字。
      const i=systemIndications(q.round.state)
      return !i.air&&i.isolated
    }
    const recovery=stage==='start'&&r.start==='right'
    const key=stage==='start'?recovery?'right':'ready':stage==='post'?'running':stage
    const item=engineCases[key]
    const {task,principle}=engineBrief({...r,start:recovery?'right':'cold'})
    const guide=stage==='start'?recovery?'recover':'start':stage
    const readout={start:recovery?'duct-press':'nd',post:'gen-off-1',turn:'pfd',secure:'parking-brake'}[stage]
    return {...item,title:{start:recovery?'恢复右发':'分侧启动',post:'启动后检查',turn:'短停交接',secure:'结束使用'}[stage],
      task,principle,guide,readout,pending:check&&{...check,met}}
  }
  if(p.type==='avionics') {
    const {start}=p.round
    const cdu=start==='A'||start==='B',vhf=start.startsWith('radio')
    const item=avionicsCases[start],check=nextAvionicsCheck(p.round)
    const readout=cdu?'cdu':vhf?(start==='radio-B'?'audio-1':'rtp-active'):start==='atc-B'?'xpdr-mode':'xpdr'
    return {...item,title:item.title.replace(/^[A-G]\s+/,''),guide:cdu?'plan':vhf?'radio':'code',readout,
      pending:check&&{...check,met:(q:Paper)=>q.type==='avionics'&&check.met(q.round)}}
  }
  const {round:r}=p,{start,state:s}=r
  const item=modeCases[start]
  const task=start==='nav'?'点读机长 ND 的有效点和 PFD 的当前、等待模式。修正到本题切入线 090°，推进到跟随再点读 PFD。':
    start==='vertical'?item.task+' 保持航线跟随。':(start==='at'?'保持航线跟随和 10300 ft。':'保持航线跟随和 10000 ft。')+item.task
  const check=nextModeCheck(r)
  let pending:Need|undefined=check&&{...check,met:q=>q.type==='modes'&&check.met(q.round)}
  if(!pending&&s.roll!=='LNAV') pending={target:'lnav',region:'遮光板 · MCP',hint:'恢复 LNAV 跟随。若已离开切入线，先回到 090° 再推进。',
    met:q=>q.type==='modes'&&q.round.state.roll==='LNAV'}
  const altitude=start==='at'?10300:10000
  if(!pending&&start!=='vertical'&&(s.pitch!=='ALT HOLD'||s.actualAltitude!==altitude))
    pending={target:'alt-hld',region:'遮光板 · MCP',hint:'保持本段的原高度。若已经离开，请撤销到改变高度之前再试。',
      met:q=>q.type==='modes'&&q.round.state.pitch==='ALT HOLD'&&q.round.state.actualAltitude===altitude}
  return {...item,title:item.title.replace(/^[A-G]\s+/,''),task,pending,readout:'pfd',guide:start}
}

// 各段只换观察目标。保持同一套开关、显示、输入和各段取证，旧值被改过后须重新核实。
function nextPart(p:Paper,id:ExamId):Paper|undefined {
  const a=id.endsWith('A')
  if(p.type==='ground') {
    const r=p.round
    const stage=p.power?'start':r.stage==='start'?'post':r.stage==='post'?'turn':!a&&r.stage==='turn'?'secure':undefined
    if(stage) return {...p,power:false,round:{...r,stage,seen:{},parked:stage==='secure'}}
  } else if(p.type==='avionics') {
    const done=[...p.done,p.round.start].filter(start=>!nextAvionicsCheck({...p.round,start}))
    const topics:AvionicsRound['start'][]=a?['A','radio-A','atc-A']:['B','radio-B','atc-B']
    const start=topics.find(key=>!done.includes(key))
    if(start) return {...p,done,round:{...p.round,start}}
  } else if(p.round.start==='nav'||p.round.start==='vertical') {
    return {...p,round:{...p.round,start:a?'ap':'at',seen:{}}}
  }
}

const keys=new Set<string>([...avionicsParts,...cduKeys,'gpu','advance'])
function operate(p:Paper,{id,step}:Extract<ExamAction,{id:string}>):Paper {
  if(step!==undefined&&step!=='back'&&step!=='forward'&&step!=='read') throw Error('无效的动作方向')
  if(p.type==='ground') {
    if(!Object.hasOwn(engineLabels,id)||step==='read') throw Error('无效的地面操作')
    const r=p.round
    const round=operateGround(r,id as EngineAction,step)
    // 独立考核只在作答时换段。发动机课的自动下一段不写进考卷。
    round.stage=r.stage
    round.history=[]
    if(r.stage!=='secure') round.parked=false
    if(systemIndications(r.state).source!==systemIndications(round.state).source) {
      for(const key of ['pfd','transfer-1','transfer-2','source-1','source-2','apu-off-bus'] as const) delete round.seen[key]
    }
    const usedExternal=p.usedExternal||!!round.seen.pfd&&round.state.externalInUse
    return {...p,round,usedExternal}
  }
  if(p.type==='avionics') {
    if(!keys.has(id)) throw Error('无效的航电操作')
    const round=operateRadio(p.round,{id:id as AvionicsAction,step},true)
    return {...p,round:{...round,history:[]}}
  }
  if(id!=='advance'&&!modeNodes.some(key=>key===id)) throw Error('无效的模式操作')
  const round=operateMode(p.round,{id:id as ModeAction,step})
  return {...p,round:{...round,history:[]}}
}

function screenFor(type:Paper['type'],target:string,defaultScreen:string) {
  if(target==='advance') return type==='ground'&&defaultScreen!=='pfd'?'nd':defaultScreen
  if(type==='modes') return target==='nd'?'nd':'pfd'
  if(type==='avionics') {
    if(/^(rtp|audio|mic)/.test(target)) return ['rtp-fine','rtp-coarse','rtp-standby'].includes(target)?'rtp-standby':'rtp-active'
    if(target.startsWith('xpdr')) return 'xpdr'
    return target==='nd'||target==='pfd'?target:'cdu'
  }
  if(/^(hyd|mfd-|right-nd)/.test(target)) return 'right-nd'
  if(/^(bleed|pack|apu-bleed|isolation|duct)/.test(target)) return 'duct-press'
  if(/^(parking|park-light)/.test(target)) return 'park-light'
  if(/^(bat|grd|gpu|source|ground|transfer|apu|pfd|meters)/.test(target)) return 'pfd'
  return 'nd'
}

export function retryActions(frames:Frame[],step:number) {
  return frames.slice(0,step).filter(f=>!f.completed).map(f=>f.action)
}

// 仅重放学员输入。读回不能操作飞机，也不能凭存档中的 passed 字段给分。
export function replayExam(id:ExamId,actions:ExamAction[],legacy=false) {
  let paper=initial(id,legacy)
  const frames:Frame[]=[],issues=new Set<Frame>()
  let item=question(paper)
  const initialState=paper.round.state
  let atc=false,passed=false
  let waiting:number|undefined,restored:number|undefined,firstVhf:number|undefined
  let singleStable:number|undefined,finalCutoff:number|undefined
  for(const action of actions) {
    const {title,readout,guide,pending}=item
    const previous=paper
    let frame:Frame
    if('answer'in action) {
      if(!Number.isInteger(action.answer)||!item.choices[action.answer]||'id'in action) throw Error('无效的读回')
      // 题目问的可能是操作前或中途读数。复盘保留作答现场，另指向当时的证据。
      const step=guide==='nav'?waiting:guide==='plan'&&id==='avionics-A'?restored:
        guide==='radio'&&id==='avionics-A'?firstVhf:
        guide==='start'?singleStable:guide==='turn'?finalCutoff:
        guide==='recover'||id==='avionics-B'&&(guide==='radio'||guide==='code')?0:undefined
      const source=step===undefined?undefined:{
        step,target:readout,screen:screenFor(paper.type,readout,readout),question:item.question,
        state:step?frames[step-1].state:initialState,
        label:!step?'初始状态':guide==='nav'?'等待时的读数':guide==='plan'?'撤回后的读数':guide==='start'?'单发稳定时刻':guide==='turn'?'最后一侧关断前的供电':'换频前的读数'}
      const issue=pending??(action.answer===item.correct?undefined:{
        target:readout,region:item.question,expected:item.choices[item.correct],hint:'读回有误，请重查「'+item.question+'」。'
      })
      const next=issue?undefined:nextPart(paper,id)
      const target=issue?.target??readout
      frame={action,state:paper.round.state,title,target,guide,screen:screenFor(paper.type,target,readout),
        source,issue,missing:!!pending,label:'读回 · '+item.choices[action.answer],accepted:!issue,completed:!issue&&!next}
      passed=!!frame.completed
      if(next) paper=next
    } else {
      const target=action.id
      if(typeof target!=='string') throw Error('无效的操作')
      const before=paper.round.state
      paper=operate(paper,action)
      const state=paper.round.state
      const label=paper.type==='ground'?engineLabels[target as EngineAction]:target==='advance'?'推进模拟':target==='gpu'?'地勤 GPU':pickPart(target).label||target
      let issue:Need|undefined
      if('message'in state&&'message'in before&&state.message&&!before.message)
        issue={target,region:'机长 CDU',hint:state.message+' · 按 CLR 退去提示，再检查暂存行和行键。'}
      if('eng'in state&&/^start-[12]$/.test(target)) {
        const motor=state[target==='start-1'?'left':'right']
        if(motor.idle&&motor.phase==='stopped') issue={target,region:'推力座',hint:'手柄到 IDLE，流量仍未建立。先回 CUTOFF，核对同侧气源、转速与供油。'}
      }
      if(previous.type==='ground'&&paper.type==='ground'&&paper.round.sequence) {
        const sequence=paper.round.sequence,prior=previous.round.sequence!
        const now=paper.round.state,was=previous.round.state
        const affected=sides.filter(side=>sequence[side]&&sequence[side]!==prior[side])
        if(affected.length) issue={target,region:'顶板 · 启动选择器',hint:sequence[affected[0]],
          met:p=>p.type==='ground'&&affected.every(side=>!p.round.sequence?.[side]&&p.round.state[side].phase==='running')}
        if(sequence.handoffIssue&&sequence.handoffIssue!==prior.handoffIssue) issue={target,region:'机长外屏',hint:sequence.handoffIssue,
          met:p=>p.type==='ground'&&!p.round.sequence?.handoffIssue}
        if(previous.round.stage==='start'&&sides.some(side=>was[side].phase!=='running'&&now[side].phase==='running'&&
          now[side==='left'?'right':'left'].phase==='stopped'&&!sequence[side])) singleStable=frames.length+1
        if(guide==='turn'&&(was.left.phase==='running'||was.right.phase==='running')&&now.left.phase!=='running'&&now.right.phase!=='running')
          finalCutoff=frames.length
      }
      frame={action,state,title,target,guide,screen:screenFor(paper.type,target,readout),label,issue}
    }
    frames.push(frame)
    item=question(paper)
    if('id'in action) {
      if(passed) passed=!item.pending&&!nextPart(paper,id)
      if(paper.type==='modes'&&paper.round.start==='nav'&&paper.round.seen.before) waiting??=frames.length
      if(paper.type==='avionics') {
        const {state,seen}=paper.round
        if(seen.restored) restored??=frames.length
        if(state.vhf===1&&systemIndications(state.systems).readable) firstVhf??=frames.length
      }
    }
    if(paper.type==='avionics') {
      if('answer'in action) atc=item.guide==='code'
      else if(/^(xpdr|cdu|exec|lsk)/.test(action.id)) atc=action.id.startsWith('xpdr')
    }
    for(const prior of issues) {
      let fixed=false
      if(prior.missing) {
        if('answer'in action) continue
        const {target}=prior,met=prior.issue?.met
        const match=action.id===target||action.id==='right-'+target||
          target==='cdu-rte'&&(action.id==='cdu-prev'||action.id==='cdu-next')||
          target==='cmd-a'&&action.id==='cmd-b'||target==='vs-mode'&&action.id==='vs'||
          target==='reset-0'&&(action.id==='ap-disc'||action.id==='right-ap-disc')||
          target==='reset-1'&&(action.id==='at-disc-1'||action.id==='at-disc-2')||
          target==='at-disc-1'&&action.id==='at-disc-2'||target==='grd-off'&&action.id==='grd-pwr'||
          action.id==='advance'&&(target==='apu'||target==='lnav'||target==='alt-hld')
        fixed=(match||!!prior.issue?.process)&&!!met&&!met(previous)&&met(paper)
        // 掉电也会清空消息和暂存行，读回时遗漏的 CLR 随之失效。
        if(target==='cdu-clr'&&!match&&met?.(paper)) issues.delete(prior)
      } else if(prior.issue?.met) fixed=prior.issue.met(paper)
      else if('answer'in prior.action) fixed=!!frame.accepted
      else if('id'in action&&paper.type==='avionics'&&!paper.round.state.message) {
        // 断电也会清空提示，只能把当前消息的 CLR 记成修正。
        fixed=action.id==='cdu-clr'
        if(!fixed) issues.delete(prior)
      }
      else if('id'in action&&paper.type==='ground')
        fixed=action.id===prior.target&&paper.round.state[prior.target==='start-1'?'left':'right'].phase==='igniting'
      if(fixed) {
        prior.fixedAt=frames.length
        issues.delete(prior)
      }
    }
    if(frame.accepted) issues.clear()
    if(frame.issue) issues.add(frame)
  }
  for(const frame of issues) frame.outstanding=true
  function view(item:ReturnType<typeof question>) {
    const target=item.pending?.target??item.readout
    return {...item,target,screen:screenFor(paper.type,target,item.readout)}
  }
  const current=view(item)
  // 末段读回之后仍可操作。交卷时指出失效的前段，继续作答则沿用当时展示的题目。
  const earlier=!passed&&!item.pending&&paper.type==='avionics'&&frames.some(frame=>frame.completed)
    ?nextPart(paper,id):undefined
  const submission=earlier?question(earlier):undefined
  return {...(submission?.pending?view(submission):current),current,type:paper.type,initialState,state:paper.round.state,frames,atc,passed}
}
