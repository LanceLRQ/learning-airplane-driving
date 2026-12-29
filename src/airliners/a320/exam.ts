import { engineLabels, type EngineAction } from './engines'
import { engineCases, engineTasks, initialEngineRound, nextEngineCheck, observeEngine, type EngineRound } from './enginesLesson'
import { exercises, initialAvionicsRound, nextAvionicsCheck, observeAvionics, readback, type AvionicsRound, type Exercise } from './avionicsLesson'
import { keyLabels } from './avionicsInput'
import { initialModes, modeControls, type ModeControl } from './modes'
import { initialModeRound, modeTask, modeTopics, nextModeCheck, observeMode, readLabels, type ModeRead, type ModeRound } from './modesLesson'
import { systemIndications } from './systems'
import type { Action } from './cockpit'

const papers={
  'ground-A':'地面整套 A · 冷舱至短停',
  'ground-B':'地面整套 B · 冷舱至离机',
  'avionics-A':'航电修改 A · 暂存行',
  'avionics-B':'航电修改 B · 临时计划',
  'modes-A':'模式纠错 A · 航段交汇',
  'modes-B':'模式纠错 B · 下降截获'
}
export type ExamId=keyof typeof papers
export const examCases=()=>Object.entries(papers).map(([id,title])=>({id:id as ExamId,title}))
export type ExamAction={id:string;action?:Action}|{answer:number}
export type Need={target:string;hint:string;region:string;expected?:string;met?:(paper:Paper)=>boolean}
type Paper=
  |{type:'ground';round:EngineRound;external:boolean}
  |{type:'avionics';round:AvionicsRound;done:Exercise[]}
  |{type:'modes';round:ModeRound}
type Frame={
  outstanding?:boolean
  action:ExamAction
  state:Paper['round']['state']
  title:string
  guide:string
  target:string
  screen?:string
  label:string
  issue?:Need
  missing?:boolean
  fixedAt?:number
  accepted?:boolean
  completed?:boolean
}

// 只在选题时加载初始条件。之后连段沿用上一段的机型状态，教练不写开关、页码或读数。
function startPaper(id:ExamId,legacy:boolean):Paper {
  const variant=id.endsWith('A')?'A':'B'
  if(id.startsWith('ground')) {
    const round=initialEngineRound('cold')
    round.state.externalAvailable=variant==='A'
    return {type:'ground',round,external:false}
  }
  if(id.startsWith('avionics')) {
    const round=initialAvionicsRound({start:variant,topic:variant==='A'?'init':'route'})
    round.legacy=legacy
    if(variant==='A') Object.assign(round.state,{bat1:true,bat2:true,externalInUse:true,terminal:'INIT',scratch:'SK24'})
    return {type:'avionics',round,done:[]}
  }
  const round=initialModeRound({topic:variant==='A'?'track':'profile',variant})
  if(variant==='A') round.state=initialModes('heading',variant)
  return {type:'modes',round}
}

function externalCheck({state:s}:EngineRound) {
  function need(target:string,hint:string,met:(round:EngineRound,external:boolean)=>boolean) {
    return {target,hint,region:'机外电源 · 顶板与中央下屏',met}
  }
  if(!s.bat1||!s.bat2) return need(!s.bat1?'bat-1':'bat-2','把两只电瓶选到 AUTO。',r=>!s.bat1?r.state.bat1:r.state.bat2)
  if(!s.externalAvailable) return need('gpu','请求地勤 GPU，核对 EXT PWR 上半窗。',r=>r.state.externalAvailable)
  if(!s.externalInUse) return need('ext-pwr','选用外电，核对蓝色 ON。',r=>r.state.externalInUse)
  if(s.selfTest) return need('advance','推进模拟，等待显示自检结束。',r=>systemIndications(r.state).readable)
  if(s.page!=='ELEC') return need('ecam-elec','在中央台选择 ELEC 页。',r=>r.state.page==='ELEC')
  return need('sd','点读下屏，确认外电接入两条交流母线。',(_,external)=>external)
}

function question(paper:Paper) {
  if(paper.type==='ground') {
    const {round}=paper,item=engineTasks[round.stage]
    const check=paper.external?nextEngineCheck(round):externalCheck(round)
    const guide=!paper.external?'power':round.stage==='prep'?'prepare':round.stage==='dual'?'start':round.stage
    return {...item,correct:item.correct,guide,readout:round.stage==='prep'?'sd':round.stage==='secure'?'bat-1':'ewd',
      task:(round.stage==='prep'?'先用外电供电，点读 ELEC。再完成交接。':'')+item.task,
      pending:check&&{...check,met:(p:Paper)=>p.type==='ground'&&check.met(p.round,p.external)}}
  }
  if(paper.type==='avionics') {
    const {round}=paper,item=exercises[round.topic],{choices,correct}=readback(round)
    const check=nextAvionicsCheck(round,true)
    return {...item,choices,guide:round.topic==='route'?'plan':round.topic,correct:choices.indexOf(correct),
      pending:check&&{...check,met:(p:Paper)=>p.type==='avionics'&&check.met(p.round)},
      readout:{init:'mcdu',route:'nd',radio:'rmp',code:'xpdr'}[round.topic]}
  }
  const {round}=paper,{task,choices,correct}=modeTask(round)
  const s=round.state
  const altitude=round.variant==='A'?s.sample.altitude:s.sample.target
  const lost=round.topic==='manual' && (!s.navActive || s.vertical!=='ALT' || s.altitude!==altitude)
  const check=lost?{target:!s.navActive?'hdg':'alt',region:'遮光板 · FCU',
    hint:'接管时改变了航段或高度保持。撤销到 NAV 和 ALT 均生效的画面再试。',
    met:(r:ModeRound)=>!s.navActive?r.state.navActive:r.state.vertical==='ALT' && r.state.altitude===altitude}:nextModeCheck(round)
  return {...modeTopics[round.topic],question:'FMA · 读回',choices,correct:choices.indexOf(correct),
    guide:round.topic==='track'?'heading':round.topic==='manual'?'handover':'profile',
    readout:round.topic==='manual'?'status':round.topic==='track'?'lateral':'vertical',
    pending:check&&{...check,met:(p:Paper)=>p.type==='modes'&&!!check.met?.(p.round)},
    task:round.topic==='manual'?'保持当前航段，先退出 AP 和自动推力，只留两侧指引。'+task:
      round.topic==='track'?'HDG 已生效，NAV 已预位。修正到 242° 交汇航向，点读横向预位及截获后的引导。':task}
}

function nextPart(paper:Paper,id:ExamId):Paper|undefined {
  if(paper.type==='ground') {
    const {round:r}=paper,route=engineCases.cold.route
    const stage=route[route.findIndex(k=>k===r.stage)+1]
    if(!stage || stage==='secure' && id==='ground-A') return
    return {...paper,round:{...r,stage,seen:{},shortStop:stage==='secure'}}
  }
  if(paper.type==='avionics') {
    // 暂存或切页期间允许先完成当前小题，再回查之前的有效值和读回。
    const done=[...paper.done,paper.round.topic].filter(topic=>!nextAvionicsCheck({...paper.round,topic},true))
    const topic=(Object.keys(exercises) as Exercise[]).find(k=>!done.includes(k))
    if(topic) return {...paper,done,round:{...paper.round,topic}}
    return
  }
  if(paper.round.topic!=='manual') return {...paper,round:{...paper.round,topic:'manual',seen:{}}}
}

function operate(paper:Paper,{id,action}:Extract<ExamAction,{id:string}>):Paper {
  if(paper.type==='ground') {
    const round={...paper.round,...observeEngine(paper.round,id as EngineAction),history:[]}
    const s=round.state,i=systemIndications(s)
    const external=paper.external || id==='sd' && s.bat1 && s.bat2 && i.sd==='ELEC' && i.source==='EXT PWR'
    return {...paper,round,external}
  }
  if(paper.type==='avionics') {
    const event={type:'touch' as const,id,direction:action==='left'?-1 as const:1 as const}
    const round={...paper.round,...observeAvionics(paper.round,event),history:[]}
    return {...paper,round}
  }
  const event=id==='tick'?{type:'tick' as const}:id in readLabels?{type:'read' as const,id:id as ModeRead}:
    {type:'control' as const,id:id as ModeControl,action}
  return {...paper,round:{...paper.round,...observeMode(paper.round,event),history:[]}}
}

export function validAction(type:Paper['type'],action:ExamAction) {
  if('answer' in action) return Number.isInteger(action.answer) && action.answer>=0 && action.answer<3
  const {id,action:motion}=action
  if(typeof id!=='string') return false
  if(type==='ground') return Object.hasOwn(engineLabels,id) && !motion
  if(type==='avionics') return (Object.hasOwn(keyLabels,id)||id==='advance'||id==='gpu') &&
    (!motion||motion==='left'||motion==='right')
  if(id==='tick'||Object.hasOwn(readLabels,id)) return !motion
  if(!Object.hasOwn(modeControls,id)) return false
  if(id.startsWith('thrust-')) return motion==='advance'||motion==='retard'
  if(['speed','hdg','alt','vs','alt-step'].includes(id))
    return motion==='left'||motion==='right'||id!=='alt-step' && (motion==='pull'||motion==='push')
  return !motion || motion==='press'
}

// 只有整段的读回应使用该段的默认仪表。页键、操作和遗漏各自对应当时的设备。
function evidenceScreen(paper:Paper,target:string,readout:string) {
  if(paper.type==='ground') {
    if(target==='advance') return paper.round.state.selfTest||paper.round.state.starting?'sd':'ewd'
    if(target==='gpu'||target==='efb') return 'efb'
    if(target.startsWith('rud-trim-')) return 'rud-trim-read'
    if(/^(sd$|ecam-|bat-|ext-pwr|apu-|fuel-|elec-pump-)/.test(target)) return 'sd'
    if(/^(ewd$|eng-|thrust-|park-brk|speed-brake|flaps|seat-belts)/.test(target)) return 'ewd'
    return
  }
  if(paper.type==='avionics') {
    if(target.startsWith('mcdu')) return 'mcdu'
    if(target.startsWith('efb')) return 'efb'
    if(target.startsWith('xpdr')) return 'xpdr'
    if(target.startsWith('rmp')) return ['rmp-inner','rmp-outer','rmp-stby'].includes(target)?'rmp-stby':'rmp'
    return target==='nd'||target==='pfd'?target:'sd'
  }
  if(target in readLabels) return target
  if(target==='play'||target==='tick'||target==='reset') return readout
  if(target==='hdg'||target==='reference') return 'lateral'
  if(target==='alt'||target==='alt-step'||target==='vs') return 'vertical'
  if(target==='speed') return 'speed-band'
  return target.startsWith('thrust-')?'thrust':'status'
}

// 补练复用操作和各段证据。末题通过的读回没有改变飞机，也不能替学员在新一轮作答。
export function retryActions(frames:Frame[],step:number) {
  return frames.slice(0,step).filter(frame=>!frame.completed).map(frame=>frame.action)
}

// 存档只写输入。复盘、补练和计分按同一串输入重新求值，绝不信任存档里的通过标志。
export function replayExam(id:ExamId,actions:ExamAction[],legacy=false) {
  let paper=startPaper(id,legacy)
  const frames:Frame[]=[]
  const unresolved=new Set<Frame>()
  let item=question(paper)
  for(const action of actions) {
    if(!validAction(paper.type,action)) throw Error('无效的座舱记录')
    const previous=paper
    const {title,guide,readout,pending}=item
    let frame:Frame
    if('answer' in action) {
      const issue=pending ?? (action.answer===item.correct?undefined:{
        target:readout,region:item.question,expected:item.choices[item.correct],hint:'读回不符。核对「'+item.question+'」，当时应为 '+item.choices[item.correct]+'。'
      })
      const target=issue?.target??readout
      const next=issue?undefined:nextPart(paper,id)
      frame={action,state:paper.round.state,title,guide,screen:evidenceScreen(paper,target,readout),target,issue,
        label:'读回 · '+item.choices[action.answer],missing:!!pending,accepted:!issue,completed:!issue&&!next}
      if(next) paper=next
    } else {
      const target=action.id
      const screen=evidenceScreen(paper,target,readout)
      const before=paper.round.state
      paper=operate(paper,action)
      const state=paper.round.state
      const label=paper.type==='ground'?engineLabels[target as EngineAction]:paper.type==='avionics'?
        keyLabels[target]??(target==='gpu'?'地勤 GPU':'推进模拟'):
        readLabels[target as ModeRead]??modeControls[target as ModeControl]??'仪表推进'
      let issue:Need|undefined
      if(paper.type==='ground' && (target==='eng-1'||target==='eng-2') &&
        paper.round.state[target==='eng-1'?'left':'right'].phase==='blocked')
        issue={target,region:'启动面板',hint:'主开关已接通，发动机未带转。检查点火选择与引气，关回该侧再请求。'}
      if(paper.type==='avionics' && 'message' in before && paper.round.state.message && !before.message)
        issue={target,region:'左 MCDU',hint:paper.round.state.message+' · 先清消息，核对暂存行和目标栏。'}
      frame={action,state,title,guide,target,screen,label,issue}
    }
    frames.push(frame)
    item=question(paper)
    // 错答要重新读回。错行看消息消失，启动请求看对应侧重新带转，遗漏看具体证据。
    for(const prior of unresolved) {
      const target=prior.target
      let fixed=false
      if(prior.missing) {
        if('answer' in action) continue
        const met=prior.issue?.met
        const match=action.id===target || target==='trim-l' && action.id==='trim-r' ||
          target==='disc-1' && action.id==='disc-2' || paper.type==='modes' && (
            target==='thrust-1' && action.id==='thrust-2' ||
            action.id==='tick' && (target==='play'||target==='hdg'||target==='alt'))
        fixed=match && !!met && !met(previous) && met(paper)
      } else if('answer' in prior.action) fixed=!!frame.accepted
      else if(paper.type==='avionics' && 'id' in action)
        fixed=action.id==='mcdu-clr' && !paper.round.state.message
      else if(paper.type==='ground' && (target==='eng-1'||target==='eng-2'))
        fixed=paper.round.state[target==='eng-1'?'left':'right'].phase==='motoring'
      if(fixed) {
        prior.fixedAt=frames.length
        unresolved.delete(prior)
      }
    }
    if(frame.accepted) unresolved.clear()
    if(frame.issue) unresolved.add(frame)
  }
  for(const frame of unresolved) frame.outstanding=true
  const target=item.pending?.target??item.readout
  return {...item,type:paper.type,state:paper.round.state,frames,passed:!!frames.at(-1)?.completed,
    target,screen:evidenceScreen(paper,target,item.readout)}
}
