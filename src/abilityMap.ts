import { coldPractice, diagnosticGroups, paperPractice, practiceGroups, practiceHash, practiceRoute, drillRoute, diagnosticRoute, turnaroundHash } from './courseRoutes'
import { avionicsExams, exams, radioExams, readAvionicsLog, readGroundLog, readRadioLog, type AvionicsLog, type GroundLog, type RadioLog } from './groundProgress'
import type { Aircraft, Airliner } from './homeStudy'
import { locateHash, locateLevels, locateTargets, readLocateHistory } from './locateTraining'
import { lessonByFinding } from './courses'
import { readProgress, type Progress } from './progress'
import { airlinerReviewHash, airlinerTaskRoute, examHash, lessonDestination, readTaskBookmark, coldTaskRoute, avionicsDrillRoute } from './taskBookmark'

export const abilityTitles={
  locate:'座舱辨认',power:'电气',start:'启动',readings:'读表',navigation:'无线电与导航',autopilot:'自动驾驶',shutdown:'关车'
}
export const abilityStatuses={new:'尚未学习',guided:'正在带练',partial:'部分独立通过',review:'需要补练',passed:'独立通过'}
export type AbilityId=keyof typeof abilityTitles
type State=Exclude<keyof typeof abilityStatuses,'partial'>
type Action={href:string;label:string}
export type AbilityCheck={
  id:string;label:string;state:State;source:string;date?:number;practiceHref:string;examHref:string;reviewHref?:string
}
export type Ability={
  id:AbilityId;title:string;status:keyof typeof abilityStatuses;checks:AbilityCheck[];action:Action;lesson?:string
}
export type AbilityMap={abilities:Ability[];warnings:string[]}
export type CurrentC172={data:Progress;log?:GroundLog;radioLog?:RadioLog;avionicsLog?:AvionicsLog;warning?:string}

function criteria(model:Aircraft) {
  const checks:Record<string,AbilityCheck>={}
  const areas:Record<AbilityId,AbilityCheck[]>={locate:[],power:[],start:[],readings:[],navigation:[],autopilot:[],shutdown:[]}
  function add(area:AbilityId,id:string,label:string,practiceHref:string,examHref:string) {
    const item:AbilityCheck={id,label,practiceHref,examHref,state:'new',source:''}
    checks[id]=item
    areas[area].push(item)
  }
  for(const t of locateTargets[model]) add('locate',t.id,t.name,locateHash(model,t.id),locateHash(model,t.id)+'/independent')
  const exam=(id:string)=>examHash(model,id)
  if(model==='c172') {
    add('power','supply','辨认供电来源',practiceHash('standby'),exam('reserve'))
    add('start','start','冷舱启动并维持运转',practiceHash('primed-start'),'#/cockpit/c172/cold/exam')
    add('readings','instruments','核对仪表读数',practiceHash('eis'),exam('eisA'))
    add('navigation','radio','调谐与通信',practiceHash('com1'),exam('comA'))
    add('navigation','plan','设定导航电台、导航源或航段',practiceHash('cdi'),exam('cdiA'))
    add('navigation','code','核对应答机',practiceHash('xpdr'),exam('xpdrA'))
    add('autopilot','modes','判读当前模式和引导',practiceHash('pilot'),exam('pilotA'))
    add('autopilot','manual','断开自动驾驶并确认',practiceHash('disconnect'),exam('disconnectA'))
    add('shutdown','stop','停转取证',practiceHash('shutdown'),exam('stop'))
    add('shutdown','secure','关电与停放',turnaroundHash,turnaroundHash)
  } else {
    const a=model==='a320'
    const lesson=(group:Parameters<typeof lessonDestination>[1],id:string)=>lessonDestination(model,group,id,false)
    add('power','supply','从外电交接到机上供电',lesson('power','available'),exam('ground-A'))
    add('start','start','双发启动或恢复',lesson('engines',a?'one':'ready'),exam('ground-A'))
    add('readings','instruments','启动后核对系统读数',lesson('engines',a?'after':'running'),exam('ground-A'))
    add('navigation','radio','无线电调谐与读回',lesson('avionics','radio-A'),exam('avionics-A'))
    add('navigation','plan','修改并核对有效航线',lesson('avionics',a?'route-A':'A'),exam('avionics-A'))
    if(a) add('navigation','init','核对资料与航班号',lesson('avionics','init-A'),exam('avionics-A'))
    add('navigation','code','核对应答机',lesson('avionics',a?'code-A':'atc-A'),exam('avionics-A'))
    add('autopilot','modes','辨认等待、跟随或截获',lesson('modes',a?'track-A':'nav'),exam('modes-A'))
    add('autopilot','manual','断开与接管',lesson('modes',a?'manual-A':'ap'),exam('modes-A'))
    if(!a) add('autopilot','autothrottle','保持 AP 并退出自动油门',lesson('modes','at'),exam('modes-B'))
    add('shutdown','stop','双发关断与短停交接',lesson('engines',a?'parking':'turn'),exam('ground-A'))
    add('shutdown','secure','离机断电',lesson('engines','secure'),exam('ground-B'))
  }
  return {areas,checks}
}

const groundChecks={dual:'supply',reserve:'supply',charge:'supply',stop:'stop'}
const avionicsChecks:Record<string,string>={
  freq:'radio',alt:'instruments',eis:'instruments',cdi:'plan',direct:'plan',fpl:'plan',leg:'plan',proc:'plan',
  pilot:'modes',hold:'modes',track:'modes',disconnect:'manual'
}

// guide 是机型判卷时返回的当前段。两机从不同起点开始，B 卷才要求离机断电。
const stageChecks:Record<Airliner,Record<string,string>>={
  a320:{power:'supply',prepare:'supply',start:'start',after:'instruments',parking:'stop',secure:'secure',
    init:'init',plan:'plan',radio:'radio',code:'code',heading:'modes',profile:'modes',handover:'manual'},
  '737':{power:'supply',apu:'supply',start:'start',recover:'start',post:'instruments',turn:'stop',secure:'secure',
    plan:'plan',radio:'radio',code:'code',nav:'modes',vertical:'modes',ap:'manual',at:'autothrottle'}
}

function lessonCheck(href:string) {
  const task=airlinerTaskRoute(href)
  if(task) {
    const {group,stage,aircraft}=task
    const id=stage??task.question.replace(/-[AB]$/,'')
    switch(group) {
      case 'power':return 'supply'
      case 'systems':return ['cold','battery','generator','lights'].includes(id)?'supply':'instruments'
      case 'engines':
        if(['after','post','running'].includes(id)) return 'instruments'
        if(['parking','turn'].includes(id)) return 'stop'
        return id==='secure'?'secure':'start'
      case 'avionics':
        if(id.startsWith('radio')) return 'radio'
        if(id==='code'||id==='atc') return 'code'
        return id==='init'?'init':'plan'
      case 'modes':
        if(id==='at') return 'autothrottle'
        return id==='ap'||id==='bar'||aircraft==='a320'&&id==='manual'?'manual':'modes'
    }
    return
  }
  const scene=practiceRoute(href)
  if(scene) {
    const name=scene.replace(/-alt$/,'')
    if(practiceGroups.radio.some(p=>p.scene===name)) return name==='xpdr'?'code':name==='nav'?'plan':'radio'
    if(practiceGroups.autopilot.some(p=>p.scene===name)) return name==='disconnect'?'manual':'modes'
    if(practiceGroups.avionics.some(p=>p.scene===name)) {
      if(['eis','altimeter'].includes(name)) return 'instruments'
      return name==='nearest'?'radio':'plan'
    }
    if(name==='shutdown') return 'stop'
    if(['dry-start','primed-start','fuel-cut','magnetos'].includes(name)) return 'start'
    return name==='configuration'?'locate':'supply'
  }
  const diagnostic=diagnosticRoute(href)
  if(diagnostic) return diagnostic.startsWith('com2')?'radio':diagnostic.startsWith('mfd')?'supply':'modes'
  const drill=drillRoute(href)
  const lesson=drill?.kind==='cold'?drill.target:coldTaskRoute(href)
  if(typeof lesson==='number') return ['','locate','start','supply','start','instruments'][lesson]
  if(drill?.kind==='ground') return groundChecks[drill.paper]
  const paper=drill?.kind==='radio'?drill.paper:avionicsDrillRoute(href)?.paper
  if(paper) {
    const family=paper.slice(0,-1)
    return family==='com'?'radio':family==='nav'?'plan':family==='xpdr'?'code':avionicsChecks[family]
  }
}
export async function readAbilityMap(model:Aircraft,current?:CurrentC172):Promise<AbilityMap> {
  const {areas,checks}=criteria(model),warnings=new Set<string>()
  const lessons:Partial<Record<AbilityId,string>>={}
  const bookmark=readTaskBookmark(model)
  function note(id:string|undefined,state:Exclude<State,'new'>,source:string,date?:number,reviewHref?:string) {
    const item=id&&checks[id]
    if(!item) return
    // 带提示的正确操作可以补充空白，不能结清错项，也不能覆盖独立取证。
    if(state==='guided' && (item.state==='review'||item.state==='passed')) return
    if((item.state!=='guided'||state==='guided') && (item.date??-1)>(date??-1)) return
    Object.assign(item,{state,source,date,reviewHref})
  }
  for(const r of readLocateHistory(model).reverse()) {
    note(r.target,!r.correct?'review':r.level==='independent'?'passed':'guided',
      locateLevels[r.level]+'指认'+(r.correct?'正确':'有误'),r.at,locateHash(model,r.target))
  }

  const prefix='learning-airplane-driving:'+model+':'
  let keys:string[]=[]
  try {keys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)??'')}
  catch {warnings.add('无法读取本机学习记录。')}
  if(model==='c172') {
    const {data,warning}=current??readProgress()
    if(warning) warnings.add(warning)
    if(data.completed>=1) lessons.locate='已完成第 1 课「找到自己」'
    if(data.completed>=3) note('supply','guided','已完成「理解电源」')
    if(data.completed>=4) note('start','guided','已完成「理解供油和点火」')
    if(data.completed>=5) note('instruments','guided','已完成「启动后检查」')
    for(const mark of data.attempts) {
      if(mark.passed) {
        note('start','passed','冷舱启动考核 · 持续运转',mark.date)
        note('supply','passed','冷舱启动考核 · 发电与供电判读',mark.date)
        note('instruments','passed','冷舱启动考核 · 转速与滑油压力',mark.date)
      }
      else for(const finding of mark.mistakes) {
        const lesson=lessonByFinding.get(finding)
        const id=lesson===3||finding==='供电'||finding==='发电状态'?'supply':
          lesson===4||finding==='持续运转'?'start':lesson===5?'instruments':undefined
        note(id,'review','冷舱启动考核 · '+finding,mark.date,coldPractice([finding])?.href)
      }
    }
    const ground=current?.log??readGroundLog(),radio=current?.radioLog??readRadioLog(),avionics=current?.avionicsLog??readAvionicsLog()
    for(const log of [ground,radio,avionics]) if(log.warning) warnings.add(log.warning)
    const papers={...exams,...radioExams,...avionicsExams}
    for(const mark of [...ground.data.attempts,...radio.data.attempts,...avionics.data.attempts]) {
      const family=mark.paper.slice(0,-1)
      const check=Object.hasOwn(groundChecks,mark.paper)?groundChecks[mark.paper as keyof typeof groundChecks]:
        family==='com'?'radio':family==='nav'?'plan':family==='xpdr'?'code':avionicsChecks[family]
      note(check,mark.passed?'passed':'review',papers[mark.paper]+(mark.mistakes.length?' · '+mark.mistakes[0]:''),
        mark.date,paperPractice(mark.paper,mark.mistakes).href)
    }
    if(keys.some(k=>k.startsWith('c172.integration.v1:'))) {
      const {readHistory,reviewAttempt}=await import('./integrationHistory')
      const history=readHistory()
      if(history.warning) warnings.add(history.warning)
      for(const r of history.attempts) {
        const href=/^[a-f0-9-]{36}$/.test(r.key)?'#/cockpit/review/'+r.key:undefined
        const success=r.kind==='independent'?'passed':'guided'
        if(r.id==='turnaround') {
          const {frames}=reviewAttempt(r.id,r.events,r.date)
          const stages=[[],['start'],['instruments'],['radio','plan','instruments'],['radio','plan','instruments'],['stop','secure']]
          for(const [i,f] of frames.entries()) {
            const accepted=(frames[i+1]?.stage??f.stage)>f.stage || i===frames.length-1 && r.passed
            if(accepted) for(const id of stages[f.stage]) {
              // 航电准备核对的是设置，下一段交叉检查才逐项要求读回。
              note(id,f.stage===3?'guided':success,'地面综合 · '+['冷舱','启动','启动后判读','航电准备','交叉检查','停妥关车'][f.stage],r.date,href)
            }
            for(const gap of f.gaps??[]) note(gap.id,'review','地面综合 · '+gap.detail,r.date,href)
          }
        } else {
          const group=diagnosticGroups.find(g=>g.ids.some(id=>id===r.id))!
          const check=r.id.startsWith('mfd')?'supply':r.id.startsWith('com2')?'radio':'modes'
          note(check,r.passed?success:'review',group.title+' · '+r.id.slice(-1).toUpperCase(),r.date,href)
        }
      }
    }
  } else {
    const modelKeys=keys.filter(key=>key.startsWith(prefix))
    for(const key of modelKeys) {
      const [group,question,...tail]=key.slice(prefix.length).split(':')
      const variant=model==='a320' && (group==='avionics'||group==='modes')
      const singleKey=model==='a320' && group==='power'
      if(singleKey?tail.length!==0:tail.length!==(variant?2:1)||!['guided','solo'].includes(tail.at(-1)!)) continue
      const value=localStorage.getItem(key)
      const complete=singleKey?value==='guided'||value==='solo':value===(model==='737'?'passed':'1')
      if(!complete) continue
      const id=variant?question+'-'+tail[0]:question
      const check=lessonCheck('#/cockpit/'+model+'/learn/'+group+'/'+id)
      if(check) note(check,'guided','已在课内核对 · '+checks[check].label)
    }
    if(modelKeys.some(k=>k.startsWith(prefix+'exam:v1:'))) {
      const log=model==='a320'?await import('./airliners/a320/examLog'):await import('./airliners/737/examLog')
      const {records,warning}=log.loadExams()
      if(warning) warnings.add(warning)
      for(const r of records) {
        const replay=log.replayExam(r.id,r.actions,r.legacy)
        const href=airlinerReviewHash(model,r.id,r.key)
        const title=log.examCases().find(p=>p.id===r.id)!.title
        for(const frame of replay.frames) if(frame.accepted) {
          note(stageChecks[model][frame.guide],r.kind==='solo'?'passed':'guided',title+' · '+frame.title,r.date,href)
        }
        if(!r.passed) note(stageChecks[model][replay.guide],'review',title+' · '+replay.title,r.date,href)
      }
    }
  }
  const resumedCheck=bookmark && lessonCheck(bookmark.href)
  const abilities=(Object.keys(areas) as AbilityId[]).map((id):Ability=>{
    const checks=areas[id],miss=checks.filter(c=>c.state==='review').sort((a,b)=>(b.date??0)-(a.date??0))[0]
    const passed=checks.filter(c=>c.state==='passed').length
    const resume=bookmark && (resumedCheck===id || checks.some(c=>c.id===resumedCheck || c.practiceHref===bookmark.href && c.examHref!==c.practiceHref))
    const lesson=resume?'续学起点 · '+bookmark.label:lessons[id]
    const status=miss?'review':passed===checks.length?'passed':passed?'partial':(lesson||checks.some(c=>c.state==='guided'))?'guided':'new'
    const next=miss??checks.find(c=>c.state==='guided')??checks.find(c=>c.state==='new')??checks[0]
    const action=miss?{href:miss.reviewHref??miss.practiceHref,label:id==='locate'?'重练指认':'复习本项'}:
      resume && status==='guided'?{href:bookmark.href,label:'继续带练'}:
      status==='new'?{href:next.practiceHref,label:'开始带练'}:
      {href:next.examHref,label:id==='locate'?'独立指认':status==='passed'?'独立重做':'独立核对'}
    return {id,title:abilityTitles[id],status,checks,action,lesson}
  })
  return {abilities,warnings:[...warnings]}
}
