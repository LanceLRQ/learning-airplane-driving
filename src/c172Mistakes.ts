import { communicationGuide, coldPractice, drillRoute, paperPractice } from './courseRoutes'
import { coldChapter, courseInfo, lessonByFinding } from './courses'
import { items } from './catalog'
import { deviceId, devices, details } from './devices'
import { readProgress } from './progress'
import { readColdNote } from './coldNote'
import { avionicsExams, exams, radioExams, readAvionicsLog, readGroundLog, readRadioLog } from './groundProgress'
import { targets as avionicsTargets, avionicsGoal } from './avionicsExam'
import { tasks } from './groundExam'
import { radioGoal } from './radioExam'
import { avionicsDrillRoute, examHash } from './taskBookmark'
import type { MistakeAttempt, MistakeCategory, MistakeEvidence } from './mistakeBook'

const paperNames={cold:'冷舱启动',...exams,...radioExams,...avionicsExams}
const supportedDevices=[...details,...devices]
const subjectDevices:Record<string,string>={
  '备用电源':'备用电池','滑油压力范围':'滑油压力','滑油压力':'滑油压力','持续运转':'发动机转速',
  '通信换频':'通信换频','导航换频':'导航换频','监听与发话':'音频面板','台标识别':'导航音量',
  '应答机代码':'屏幕软键','应答机模式':'屏幕软键','主屏读回':'主飞行显示器','单屏转速':'主飞行显示器',
  '有效来源':'导航源','向台归中':'航道','计算余量':'计算剩余油量','主表指示':'主飞行显示器','断开确认':'自动驾驶断开键',
  '横向模式':'主飞行显示器','纵向模式':'主飞行显示器','预位模式':'主飞行显示器','截获模式':'主飞行显示器',
  '切换前 AP 栏':'主飞行显示器','切换后 AP 栏':'主飞行显示器','自动断开告警':'主飞行显示器',
  '导航来源':'导航源','当前引导':'主飞行显示器','地图路线':'多功能显示器','返回地图':'多功能显示器',
  '直飞确认':'直飞','计划修改':'飞行计划','停车刹车未锁定':'停车刹车','燃油切断阀未打开':'燃油切断阀',
  '选油器未在 BOTH':'选油器','AP 已断开':'自动驾驶','右屏自检未结束':'多功能显示器'
}
function locate(name:string) {
  const device=supportedDevices.find(d=>d.view&&d.name===name)
  if(device) return {companionControl:deviceId(device),locateHref:'#/cockpit/locate/'+encodeURIComponent(device.name),principle:device.note}
}

function summaryEvidence(paper:keyof typeof paperNames,title:string):MistakeEvidence {
  const info:MistakeEvidence={title,category:'待核对',reason:'原卷只保留了「'+title+'」这项评分摘要。'}
  let device=subjectDevices[title]??title
  if(paper==='cold') {
    const lesson=lessonByFinding.get(title)
    if(lesson) {
      info.companionChapter=coldChapter(lesson,title)
      if(title==='发动机') info.companionControl='rpm'
      if(title==='冷车预注') info.companionControl='fuel-flow'
      info.practiceHref=coldPractice([title])?.href
      info.principle=courseInfo[lesson].summary
    }
  } else if(Object.hasOwn(avionicsExams,paper)) {
    const href=Object.entries(avionicsTargets).filter(([,label])=>label===title)
      .map(([target])=>'#/cockpit/drill/'+paper+'/'+target).find(url=>avionicsDrillRoute(url))
    const drill=href&&avionicsDrillRoute(href)
    if(drill) {
      info.practiceHref=href
      info.principle=avionicsGoal(drill.paper)
      if(drill.paper==='trackA') {
        info.companionChapter=drill.target==='navSource'?'workshop/route-a':'workshop/route-b'
        info.companionControl=drill.target
      }
      if(drill.paper.startsWith('direct')||drill.paper==='altA'&&drill.target!=='altitude')
        info.companionChapter='workshop/turnaround/setup'
      if(drill.target==='baro') info.companionControl='Baro'
    }
  } else {
    const link=paperPractice(paper,[title])
    const drill=link.label.startsWith('补练')?drillRoute(link.href):undefined
    if(drill?.kind==='ground') {
      // 例如备用供电卷的襟翼对照没有对应伴学步骤，保留该控件卡即可。
      const targets={dual:['Bat','Bus1','Bus2'],reserve:['Standby'],stop:['Throttle','ParkBrake','Mixture','Bus1','Bus2','Key'],charge:['Alt']}
      if(drill.target==='reading'||targets[drill.paper].includes(drill.target))
        info.companionChapter={dual:'workshop/mfd-a',reserve:'2',stop:'workshop/turnaround/park',charge:'5'}[drill.paper]
      const kind=title.split(' · ')[0]
      const reading=drill.target==='reading'
      if(kind==='找错控件') info.category='位置'
      if(kind==='读错') info.category='误读'
      if(kind==='证据不足') info.category=reading?'未确认':'遗漏'
      if(info.category==='位置') info.reason='原卷记录了对其他控件的操作，本项要求核对 '+title.split(' · ')[1]+'。'
      if(info.category==='误读') info.reason='原卷判定所取读数或所选结论与本题证据不符。'
      if(info.category==='遗漏') info.reason='原卷没有记录到本项要求的控件操作。'
      if(info.category==='未确认') info.reason='交卷时缺少能支持目标机况的有效判读证据。'
      info.principle=tasks[drill.paper].explanation
      device=drill.target==='reading'?'':items[drill.target].name
    } else if(drill?.kind==='radio') {
      info.principle=radioGoal(drill.paper)
      const guide=communicationGuide(drill.paper,drill.target)
      if(guide) {
        info.companionChapter=guide.chapter
        info.companionControl=guide.control
      }
    }
    if(drill) info.practiceHref=link.href
  }
  const location=info.practiceHref?locate(device):undefined
  const communication=paper==='comA'||paper==='comB'
  return {...info,companionControl:info.companionControl??location?.companionControl,
    principle:communication?info.principle:location?.principle??info.principle,
    locateHref:location?.locateHref && location.locateHref+(communication||paper==='altB'?'?paper='+paper:'')}
}

function integrationCategory(title:string):MistakeCategory {
  if(title==='取证前改变了起点') return '顺序'
  if(title==='初查证据不全'||title==='纠正后复读不全'||title.startsWith('缺少 ')&&title.endsWith(' 读回')) return '未确认'
  if(title==='尚未完成后续段落'||title.startsWith('缺少准备齐全的预注点火')) return '遗漏'
  if(title==='右屏自检未结束'||title==='两路航电与双屏未就绪') return '系统理解'
  return '待核对'
}

export async function c172Mistakes() {
  const cold=readProgress(),ground=readGroundLog(),radio=readRadioLog(),avionics=readAvionicsLog()
  const warnings=[cold.warning,ground.warning,radio.warning,avionics.warning]
  const attempts:MistakeAttempt[]=[...cold.data.attempts.map(a=>({...a,paper:'cold' as const})),
    ...ground.data.attempts,...radio.data.attempts,...avionics.data.attempts].map(({paper,date,passed,duration,mistakes})=>({
      paper,paperTitle:paperNames[paper],date,passed,duration,summary:mistakes,source:'summary',
      retryHref:paper==='cold'?'#/cockpit/c172/cold/exam':examHash('c172',paper),
      mistakes:(mistakes.length?mistakes:passed?[]:['未记录错项']).map(title=>summaryEvidence(paper,title))
    }))
  const note=readColdNote(cold.data)
  if(note) for(const issue of attempts[0].mistakes) {
    if(issue.title==='点火准备' && note.beacon) issue.reason='点火时 BCN 未开（仅本机）。'
    if(issue.title==='滑油压力' && note.flow) issue.reason='选中了燃油流量，本项要看 OIL PRES 色区（仅本机）。'
  }
  try {
    if(!Object.keys(localStorage).some(key=>key.startsWith('c172.integration.v1:'))) return {attempts,warnings}
  } catch {return {attempts,warnings:[...warnings,'本机存储不可用，无法读取综合练习记录。']}}
  const {readHistory,reviewAttempt}=await import('./integrationHistory')
  const {workshopCards}=await import('./companion/workshopCards')
  const history=readHistory()
  warnings.push(history.warning)
  for(const entry of history.attempts) {
    if(entry.kind!=='independent') continue
    const card=workshopCards.find(c=>c.id===entry.id)!
    const reviewHref='#/cockpit/review/'+entry.key
    const mistakes:MistakeEvidence[]=[]
    if(!entry.passed) {
      const review=reviewAttempt(entry.id,entry.events,entry.date)
      for(const title of review.issues) {
        const index=review.frames.findIndex(f=>f.deviation===title&&!f.recovered)
        const frame=review.frames[index]
        const scene=reviewHref+'/step/'+(index<0?review.frames.length-1:index)
        const segment=card.segments[frame?.stage??review.frames.at(-1)!.stage]
        const device=locate(subjectDevices[title]??title)
        mistakes.push({title,category:integrationCategory(title),reason:title+(frame?'（'+frame.text+'）':''),
          companionChapter:segment?.target,companionControl:device?.companionControl,
          principle:device?.principle??segment?.observe,locateHref:device?.locateHref??(frame?.camera?scene:undefined),
          locateLabel:!device&&frame?.camera?'回看三维视角':undefined,practiceHref:scene,practiceLabel:'回看现场并补练'})
      }
    }
    attempts.push({paper:entry.id,paperTitle:card.title,date:entry.date,passed:entry.passed,reviewHref,
      source:'integration',retryHref:card.origin,mistakes})
  }
  return {attempts,warnings}
}
