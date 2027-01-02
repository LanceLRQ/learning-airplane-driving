import { assess, capture, startIssues, type Answers, type Checks, type Finding, type Pick, type Topic, type Verdict } from './assessment'
import { atSetting, format, items } from './catalog'
import type { Device } from './devices'
import { matches, recognitionGoals } from './lessons'
import { readings, readyPrime, throttleOpen, type Panel } from './panelState'
import type { SegmentLesson } from './progress'
import type { Input } from './session'

export type Segment = {
  lesson:SegmentLesson
  fromLesson:boolean
  helped:boolean
  samples:Pick[]
  identified?:Device[]
  home?:boolean
  standby?:Pick
  column?:'M'|'S'|'不可用'
  mainRpm?:Pick
  flow?:Pick
  ignition?:{primed:boolean; issues:string[]; release?:'manual'|'interruption'}
}

export function newSegment(lesson:SegmentLesson,fromLesson=false):Segment {
  return {lesson,fromLesson,helped:false,samples:[]}
}

export function recordRecognition(s:Segment,device:Device):Segment {
  const identified=s.identified ?? []
  if (s.lesson!==1 || identified.length>=recognitionGoals.length) return s
  return {...s,identified:[...identified,device],home:false}
}

export function observeSegment(s:Segment,before:Panel,after:Panel,input?:Input):Segment {
  // 仅备用供电时也能看到零转速。断开 BAT 即便读数没变，也要接通后重新点读。
  if (s.lesson===3 && s.mainRpm && !after.controls.Bat) return {...s,mainRpm:undefined}
  if (s.lesson!==4) return s
  const wasLive=before.engine==='firing' || before.engine==='running'
  const live=after.engine==='firing' || after.engine==='running'
  if (!wasLive && live)
    return {...s,flow:s.ignition?undefined:s.flow,ignition:{primed:before.prime>=readyPrime,issues:startIssues(before,after)}}
  if (!s.ignition) return s
  // 点火才会消耗预注。停转后保留这次证据供回看，重新预注或带转时不再沿用。
  if (after.prime>before.prime || !live && after.controls.Key===4)
    return {...s,flow:undefined,ignition:undefined}
  if (before.controls.Key===4 && after.controls.Key===3 && input?.type==='RELEASE' && s.ignition.release!=='interruption')
    return {...s,ignition:{...s.ignition,release:input.cause ?? 'manual'}}
  return s
}

export function pickSegment(s:Segment,answers:Answers,topic:Topic,p:Panel,pick:Pick):{segment:Segment;answers:Answers} {
  if (s.lesson===3 && pick.row===680) {
    const r=readings(p)
    const valid=r.eis[pick.screen] && !p.controls.Bat && (r.standbyAmps ?? 0)<0
    return {segment:{...s,samples:[...s.samples,pick],standby:valid?pick:s.standby},answers}
  }
  if (s.lesson===4 && pick.row===281) {
    const r=readings(p)
    const valid=p.engine==='stopped' && p.controls.Key!==4 && p.prime>=readyPrime && r.eis[pick.screen] && r.flow
    return {segment:{...s,samples:[...s.samples,pick],flow:valid?pick:s.flow},answers}
  }
  if (s.lesson===3 && topic==='engine')
    s={...s,mainRpm:p.controls.Bat && pick.screen==='display' && pick.row===170 ? pick : undefined}
  const answer=answers[topic]
  const picks=topic==='power' && answer && !answer.stale && answer.picks.length===1 ? answer.picks : []
  return {segment:s,answers:{...answers,[topic]:{picks:[...picks,pick]}}}
}

export function segmentEvidence(s:Segment):Pick[] {
  return s.samples
}

export function assessSegment(s:Segment,p:Panel,checks:Checks,answers:Answers):Verdict {
  if (s.lesson===1) {
    const findings=recognitionGoals.map<Finding>((goal,i)=>{
      const picked=s.identified?.[i], title=goal.target.name
      const ok=!!picked && matches(goal,picked)
      return {lesson:1,title,ok,detail:!picked?'未点选'+title+'。':
        ok?'已找到'+picked.mark+'。':'点选了'+picked.name+'，应找'+title+'。'}
    })
    findings.push({lesson:1,title:'回正视角',ok:!!s.home,
      detail:s.home?'已回到左座正前方。':'点完五处后，使用「回正」回到左座正前方。'})
    return {passed:findings.every(f=>f.ok),findings}
  }
  if (s.lesson===2) {
    const c=p.controls, findings:Finding[]=[]
    function check(title:string,ok:boolean,yes:string,no:string) {
      findings.push({lesson:2,title,ok,detail:ok?yes:no})
    }
    check('停车刹车',!!c.ParkBrake,'停车刹车已锁定。','刹车未锁定，请拉出 PARK BRAKE。')
    check('选油器',!c.FuelSelector,'已选择 BOTH。','当前在 '+format('FuelSelector',c.FuelSelector)+'，请转到 BOTH。')
    check('燃油切断阀',!!c.FuelShutoff,'油路已打开。','油路已关闭，请推入 FUEL SHUTOFF。')
    check('混合比',atSetting('Mixture',c.Mixture,0),'混合比已切断。','混合比未切断，请拉出 MIXTURE 到底。')
    check('油门',throttleOpen(c) && c.Throttle<=.25,'油门保留了小开度。',
      '当前油门为 '+format('Throttle',c.Throttle)+'，请把 THROTTLE 调到约一成开度。')
    for (const [title,ids] of [
      ['两路航电',['Bus1','Bus2']],['点火钥匙与电泵',['Key','FuelPump']],['主备电源',['Bat','Alt','Standby']]
    ] as const) {
      const on=ids.filter(id=>c[id]).map(id=>items[id].mark)
      check(title,!on.length,'均已关闭。',on.join('、')+' 未关闭，请拨到 OFF。')
    }
    check('发动机',p.engine==='stopped' && !p.rpm,'发动机已停稳。','发动机尚未停稳，请切断供油并等待停转。')
    const answer=answers.engine, pick=answer?.picks[0]
    const problem=!pick?'未点读屏幕，请点读断电的 PFD。':
      answer.stale?'先前的读数已过期，请重新点读断电的 PFD。':
      pick.screen!=='display'?'点读了 MFD，请点读左侧 PFD。':
      readings(p).pfd!=='off' || pick.row!==0 || pick.value!==capture(p,'display',0,pick.at).value?
        '缺少断电的主屏记录，请断电后重新点读 PFD。':
      !answer.choice?'还未判断主屏能否提供转速读数。':
      answer.choice!=='读数不可用'?'断电时读数不可用，黑屏不能说明转速为零。':''
    findings.push({lesson:2,title:'主屏读数',topic:'engine',ok:!problem,
      detail:problem || 'PFD 未通电，读数不可用。'})
    return {passed:findings.every(f=>f.ok),findings}
  }
  const all=assess(p,checks,answers).findings
  if (s.lesson===5) {
    const findings=all.filter(f=>f.lesson===5)
    return {passed:findings.every(f=>f.ok),findings}
  }
  if (s.lesson===3) {
    const {standby,column,mainRpm}=s, c=p.controls
    const findings=all.filter(f=>f.lesson===3)
    const off=!c.Bus1 && !c.Bus2 && !c.FuelPump && !c.Key
    const stopped=p.engine==='stopped' && readings(p).rpm===0
    const engine=all.find(f=>f.topic==='engine')!
    findings.push(
      {lesson:3,title:'备用电池电流',ok:!!standby && column==='S',
        detail:!standby?'未在仅备用供电时点读 AMPS。':standby.value+'。'+
          (column==='S'?'S 列为负，备用电池正在放电。':(column?'选择了「'+column+'」':'未选择放电列')+'，负值在 S 列。')},
      {lesson:3,title:'启动前开关',ok:off,detail:off?'两路航电、电泵和点火开关均已关闭。':'核对 BUS 1、BUS 2、电泵和钥匙是否都在 OFF。'},
      {...engine,lesson:3,ok:stopped && !!mainRpm && engine.ok,
        detail:!stopped?'主屏尚未显示停稳的零转速。':!mainRpm?'未在主电接通后点读主屏 RPM。':
          engine.ok?engine.detail:answers.engine?.stale?'先前的转速读数已过期。':'请根据当前 RPM 判断发动机是否运转。'}
    )
    return {passed:findings.every(f=>f.ok),findings}
  }
  const {flow,ignition}=s
  const primed=ignition?.primed ?? p.prime>=readyPrime
  const ready=!!ignition && !ignition.issues.length && checks.startReady
  const manual=ignition?.release==='manual'
  const findings:Finding[]=[
    {lesson:4,title:'冷车预注',ok:primed && !!flow,detail:!primed?'缺少本次有效的预注记录。重新预注时点读 FFLOW。':
      flow?'预注时点读了 FFLOW，流量为 '+flow.value+'。':
      (s.samples.length?'这些读数不能代替本次预注时的 FFLOW。':'缺少预注时的读数。')+'下次在预注结束前点读 FFLOW。'},
    {lesson:4,title:'点火准备',ok:ready,detail:ready?'点火时准备齐全。':
      ignition?.issues.length?'点火时，'+ignition.issues.join('，')+'。':'缺少有效的点火准备记录。下次留意带转后 RPM 有没有明显跃升。'},
    {lesson:4,title:'松开钥匙',ok:manual,detail:manual?'点火后主动松开 START，钥匙回到 BOTH。':
      ignition?.release==='interruption'?'钥匙曾在中断时自动回位。发动机运转后再按一次 START 也无法补记。请重新练习点火后亲手松匙。':
      '缺少点火后亲手松开 START 的有效记录。'}
  ]
  for (const f of all) {
    if (f.title==='供油与点火' || f.title==='持续运转' || f.topic==='engine') findings.push({...f,lesson:4})
  }
  return {passed:findings.every(f=>f.ok),findings}
}
