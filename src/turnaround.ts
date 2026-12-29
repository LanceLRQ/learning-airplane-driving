import { createActor } from 'xstate'
import { capture, captureCom, emptyChecks, observe, type Checks, type Pick, type Screen } from './assessment'
import { captureAltitude } from './altimeterGround'
import { atSetting } from './catalog'
import { shutdownIssue } from './engineGround'
import { instrumentData } from './instrumentData'
import { greenOil, initial, panel, readings, supplied, type Panel } from './panel'
import { validView, type PracticeView } from './seatViews'
import { recorder, type Input } from './session'

export const groundFlow=[
  {id:'cold',title:'冷舱检查',task:'核对驻车、油路与冷舱开关。'},
  {id:'start',title:'启动',task:'完成备用电池测试与供电检查，预注后冷启动，确认松手后仍能稳定运转。'},
  {id:'running',title:'启动后判读',task:'点读转速、滑油压力、母线电压与电池电流，接通两路航电，核对双屏就绪。'},
  {id:'setup',title:'航电准备',task:'用 COM2 加听 120.825，保留 MIC 1。主表和备用表都设 29.96 inHg，激活直飞 SIMB。'},
  {id:'cross',title:'交叉检查',task:'点读 COM2 现用和 RX，核对监听。点读主表气压、备用高度表和 GPS 顶栏目标。'},
  {id:'park',title:'停妥关车',task:'正常关车。点读停转后的 RPM，再断开点火与电源，完成停放。操纵锁留到游戏自查。'}
] as const
export const groundFlowIds=()=>groundFlow.map(s=>s.id)

type Action={type:'next'|'guide'|'drill'|'submit'} | {type:'read';screen:Screen;row:number}
type Event={at:number;input:Input|Action;camera?:PracticeView}
type Flow={
  stage:number;checks:Checks;cut:boolean;guided:boolean;drill:boolean
  picks:Pick[];archive:Pick[][];message:string;result?:{issues:string[]}
}
export type Snapshot={version:1;events:Event[];flow:Flow;p:Panel;at:number}

function running(p:Panel) {
  const c=p.controls,r=readings(p)
  return r.steady && c.Key===3 && supplied(c) && greenOil(p.oil) && r.charging && (r.amps??0)>0
}

// 两台同时接收时播放器只播一路，核对加听要看 COM2 自身。
function monitoringCom2(p:Panel,{audio}:ReturnType<typeof readings>) {
  return audio.rx2 && !audio.tx && audio.mic===1 && p.com.active2===120825 && p.controls.Listen2 && p.com.volume2>0
}

function prepared(p:Panel) {
  const c=p.controls,r=readings(p)
  return running(p) && c.ParkBrake && c.Bus1 && !r.backup && monitoringCom2(p,r) &&
    Math.round(c.Baro)===2996 && c.StandbyBaro===2996 &&
    p.altimeter.unit==='IN' && p.direct.active?.id==='SIMB'
}

function sample(flow:Flow,p:Panel,screen:Screen,row:number,at:number) {
  if (flow.stage===2 && running(p) && [170,366,604,680].includes(row)) {
    const pick=capture(p,screen,row,at)
    if (pick.row) return pick
  }
  if (flow.stage===4 && prepared(p)) {
    if (row===3) return {screen,row,at,label:'COM2 现用',value:instrumentData(p).com2Active}
    if (row===13) return captureCom(p,screen,row,at)
    if (row===14 || row===17) return captureAltitude(p,screen,row,at)
    if (row===20) return {screen,row,at,label:'GPS',value:instrumentData(p).gps.status}
  }
  if (flow.stage===5 && flow.cut && row===170 && p.engine==='stopped' && readings(p).rpm===0 &&
      atSetting('Mixture',p.controls.Mixture,0)) {
    const pick=capture(p,screen,row,at)
    if (pick.row) return pick
  }
}

export type FlowCheck='supply'|'start'|'instruments'|'radio'|'plan'|'stop'|'secure'
export function flowIssues(flow:Flow,p:Panel,record?:(id:FlowCheck,detail:string)=>void) {
  const {stage,checks,picks}=flow,c=p.controls,r=readings(p)
  const fail=(id:FlowCheck|undefined,detail:string)=>{
    if(!detail) return
    issues.push(detail)
    if(id) record?.(id,detail)
  }
  const missing=(row:number,id:FlowCheck,name:string)=>{
    if(!picks.some(pick=>pick.row===row)) fail(id,'缺少 '+name+' 读回')
  }
  const issues:string[]=[]
  if (!c.ParkBrake) fail(stage===5?'secure':undefined,'停车刹车未锁定')
  if (!c.FuelShutoff) fail(stage===5?'stop':stage?'start':undefined,'燃油切断阀未打开')
  if (stage<5 && c.FuelSelector!==0) fail(stage?'start':undefined,'选油器未在 BOTH')
  if (!stage) {
    if (p.engine!=='stopped' || c.Key || c.Bat || c.Standby || c.FuelPump || c.Bus1 || c.Bus2 || !atSetting('Mixture',c.Mixture,0))
      fail(undefined,'核对点火、主备电源、电泵与航电均关，混合比切断')
  } else if (stage<5) {
    if (!checks.tested || c.Standby!==1) fail('supply','核对 STBY BATT 的 TEST 和 ARM')
    if (!checks.primed || !checks.startReady) fail('start','缺少准备齐全的预注点火，检查双路航电、电泵和 BCN')
    if (!c.Beacon || c.FuelPump) fail('start','核对 BCN 开、电泵关')
    if (!running(p)) fail('start','核对 BOTH、持续供油、稳定转速、滑油压力和充电')
    if (stage===2) {
      missing(170,'instruments','RPM');missing(366,'instruments','OIL PRES')
      missing(604,'instruments','VOLTS');missing(680,'instruments','AMPS')
    }
    if (stage>=2 && (!c.Bus1 || r.backup)) fail('supply','两路航电与双屏未就绪')
    if (stage>=3) {
      if (!monitoringCom2(p,r)) fail('radio','核对 COM2 现用 120.825、监听、音量与 MIC 1')
      if (Math.round(c.Baro)!==2996 || c.StandbyBaro!==2996 || p.altimeter.unit!=='IN') fail('instruments','两表未对齐 29.96 inHg')
      if (p.direct.active?.id!=='SIMB') fail('plan','直飞 SIMB 未激活')
    }
    if (stage===4) {
      missing(3,'radio','COM2 现用');missing(13,'radio','RX')
      missing(14,'instruments','BARO');missing(17,'instruments','备用高度表');missing(20,'plan','GPS 目标')
    }
  } else {
    fail('stop',shutdownIssue(c,true))
    if (!flow.cut || !picks.length) fail('stop','先卸载慢车并用 MIXTURE 断油，点读停转的 0 RPM 后再关点火与电源')
    if (p.engine!=='stopped' || c.Key || c.Bat || c.Standby || !atSetting('Mixture',c.Mixture,0))
      fail('secure','核对 MIXTURE 切断、点火和主备电源关闭')
    if (!c.FuelSelector) fail('secure','停放时选油器选 LEFT 或 RIGHT')
  }
  return issues
}

function transition(flow:Flow,a:Panel,b:Panel):Flow {
  const checks=observe(flow.checks,a,b),c=b.controls
  let cut=flow.cut
  if (flow.stage===5) {
    if (a.engine==='running' && supplied(a.controls) && !supplied(c))
      cut=!!c.FuelShutoff && !shutdownIssue(c,true)
    if (supplied(c) || !c.FuelShutoff || c.Key===4 || !flow.picks.length && (c.Key!==3 || !c.Bat || c.Standby!==1))
      cut=false
  }
  // 航电接通会把发动机栏从左屏移到右屏，保留仍然成立的启动后读数。
  const stale=flow.picks.length && (flow.stage===2 ?
    !running(b) || a.rpm!==b.rpm || a.oil!==b.oil || readings(a).amps!==readings(b).amps || a.controls.Standby!==c.Standby :
    flow.stage===4 ? !prepared(b) : !cut)
  if (checks===flow.checks && cut===flow.cut && !stale && !flow.message) return flow
  return {...flow,checks,cut,picks:stale?[]:flow.picks,message:stale?'条件已变化，请重新读回。':''}
}

// 按发生顺序保存输入、点读和过段操作。机型独立推进，回放期间 recorder 不通知教练。
export function beginTurnaround(session:ReturnType<typeof recorder>,saved?:Snapshot,changed=()=>{},camera?:()=>PracticeView) {
  const events:Event[]=[]
  let sourceView:PracticeView|undefined
  let restoring=false
  function record(at:number,input:Event['input']) {
    const view=restoring?sourceView:camera?.()
    events.push(view?{at,input,camera:view}:{at,input})
  }
  let flow:Flow={stage:0,checks:emptyChecks,cut:false,guided:false,drill:false,picks:[],archive:[],message:''}
  session.listen((at,before,after,input)=>{
    if (input) record(at,input)
    flow=transition(flow,before,after)
  })
  function act(input:Action) {
    if (session.playing() || flow.result) return
    const at=session.elapsed(),p=session.state()
    record(at,input)
    if (input.type==='guide' || input.type==='drill') {
      flow={...flow,guided:true,drill:flow.drill || input.type==='drill'}
    } else if (input.type==='read') {
      const pick=sample(flow,p,input.screen,input.row,at)
      flow=pick?{...flow,picks:[...flow.picks.filter(x=>x.row!==pick.row),pick],message:''}:
        {...flow,message:'这里没有本段所需的有效读数。'}
    } else {
      const issues=flowIssues(flow,p)
      if (input.type==='submit') {
        if (!flow.drill && flow.stage<5) issues.push('尚未完成后续段落')
        flow={...flow,result:{issues}}
        session.freeze()
      } else if (issues.length) {
        flow={...flow,message:flow.guided?issues.join('。'):'本段条件未满足，请复核或交卷查看遗漏。'}
      } else if (!flow.drill && flow.stage<5) {
        flow={...flow,stage:flow.stage+1,archive:[...flow.archive,flow.picks],picks:[],message:''}
      }
    }
    changed()
  }
  function snapshot():Snapshot {
    return {version:1,events:events.slice(),flow,p:session.state(),at:session.elapsed()}
  }
  function play(source:Event[],end:number,until?:number) {
    restoring=true
    for (const {at,input,camera} of source) {
      sourceView=camera
      if (flow.stage===until) break
      session.step(at-session.elapsed())
      switch (input.type) {
        case 'guide': case 'drill': case 'next': case 'submit': case 'read': act(input);break
        default: session.send(input)
      }
    }
    if (until===undefined) session.step(end-session.elapsed())
    else act({type:'drill'})
    restoring=false
    return snapshot()
  }
  if (saved) play(saved.events,saved.at)
  return {get flow(){return flow},act,snapshot,play,segment:(stage:number)=>rebuild(events,session.elapsed(),stage)}
}

function rebuild(events:Event[],at:number,until?:number) {
  const actor=createActor(panel,{input:'cold'}).start()
  const run=beginTurnaround(recorder(actor))
  const snapshot=run.play(events,at,until)
  actor.stop()
  return snapshot
}

// 只向状态机重放已知的地面玩家输入。黑屏、半途编辑的航点和曾经有效的读数都能从头核实。
export function validInput(input:unknown):boolean {
  if (!input || typeof input!=='object' || !('type' in input)) return false
  const screen='screen' in input && (input.screen==='display' || input.screen==='mfd')
  switch (input.type) {
    case 'next':case 'submit':case 'guide':case 'drill':return true
    case 'read':return screen && 'row' in input && Number.isInteger(input.row)
    case 'SET':return 'id' in input && typeof input.id==='string' && Object.hasOwn(initial,input.id) &&
      'value' in input && Number.isFinite(input.value) && (!('screen' in input) || screen)
    case 'RELEASE':return (!('id' in input) || input.id==='PttL' || input.id==='PttR') &&
      (!('cause' in input) || input.cause==='interruption')
    case 'CRS':case 'HDG':return !('screen' in input) || screen
    case 'EIS':case 'PFD':case 'XPDR':return (input.type!=='EIS' || screen) && 'key' in input &&
      typeof input.key==='number' && Number.isInteger(input.key) && input.key>=1 && input.key<=12
    case 'COM':case 'NAV':case 'FMS': {
      if (!screen || !('steps' in input) || typeof input.steps!=='number' || !Number.isInteger(input.steps) ||
          Math.abs(input.steps)>2048 || !('action' in input) || typeof input.action!=='string') return false
      return input.type==='FMS'?['proc','actLeg','fpl','direct','nrst','inner','outer','push','ent','clr','home','menu','apt','freq','detail','pointer','panX','panY'].includes(input.action):
        ['push','inner','outer','swap'].includes(input.action) || input.type==='NAV' && input.action==='id'
    }
    default:return false
  }
}

export function decodeTurnaround(raw:string):Snapshot|undefined {
  try {
    const value=JSON.parse(raw)
    if (value?.version!==1 || !Number.isSafeInteger(value.at) || value.at<0 || value.at>864000 || !Array.isArray(value.events)) return
    let last=0
    for (const event of value.events) {
      if (!Number.isSafeInteger(event?.at) || event.at<last || event.at>value.at || !validInput(event.input) ||
          event.camera!==undefined && !validView(event.camera)) return
      last=event.at
    }
    const snapshot=rebuild(value.events,value.at)
    if (JSON.stringify(value)===JSON.stringify(snapshot)) return snapshot
  } catch {
    return
  }
}

const key='c172.turnaround.v1'
export function loadTurnaround() {
  try {
    const raw=localStorage.getItem(key)
    const saved=raw && decodeTurnaround(raw) || undefined
    return {raw,saved,warning:raw!==null && !saved?'地面现场损坏，原记录已保留。':''}
  } catch {
    return {raw:null,saved:undefined,warning:'本机存储不可用，现场仅本次有效。'}
  }
}

export function saveTurnaround(base:ReturnType<typeof loadTurnaround>,saved:Snapshot) {
  if (base.warning) return base
  try {
    if (localStorage.getItem(key)!==base.raw)
      return {...base,warning:'其他页面已更新现场，请刷新后恢复。'}
    const raw=JSON.stringify(saved)
    localStorage.setItem(key,raw)
    return {raw,saved,warning:''}
  } catch {
    return {...base,warning:'现场保存失败，仍可继续本次练习。'}
  }
}
