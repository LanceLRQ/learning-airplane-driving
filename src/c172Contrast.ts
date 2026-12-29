import { capture, invalidate, type Pick, type Screen } from './assessment'
import { format, items } from './catalog'
import type { C172Contrast } from './courseRoutes'
import { details, devices, explain } from './devices'
import { diagnosticPhase, diagnostics } from './diagnostics'
import { engineStep, engineTransition } from './engineGround'
import { groundRead, type GroundRound, type GroundStep } from './ground'
import { examPanel } from './groundExam'
import { beginDiagnostic } from './integrationHistory'
import { diagnosticPanel, greenOil, initialPanel, readyPrime, readings, setControl, type Control, type Panel } from './panel'
import type { recorder } from './session'

export function contrastPanel({key,side}:C172Contrast) {
  if(key==='mfd') return diagnosticPanel(side==='a'?'mfd-a':'mfd-b')
  if(key==='charge') return {start:'cold',state:examPanel('charge',side==='a'?'Alt':'reading')} as const
  const start=key==='rpm' && side==='b'?'primed-start':'dry-start'
  const p=initialPanel(start)
  const state=key==='start' && side==='a'?setControl(p,{type:'SET',id:'Bat',value:0}):p
  return {start,state} as const
}

type Target=Control|number
type Step=GroundStep & {identify?:boolean;done?:boolean}
const meter=(row:number)=>details.find(d=>d.readout===row)
const summary=(entries:{label:string;value:string}[])=>entries.map(e=>e.label+' '+e.value).join(' / ')

// 取证只读机型，重新开始或换组会新建一轮。补练不交卷，也不接管续学书签。
export function beginContrast(session:ReturnType<typeof recorder>,route:C172Contrast) {
  const {key,side}=route
  const origin=session.state()
  const mfd=key==='mfd'?beginDiagnostic(session,side==='a'?'mfd-a':'mfd-b'):undefined
  mfd?.practice([])
  const charge=key==='charge'
  const required:Target[]=charge?['Alt',604,680]:key==='start'?['Bat',170,'FuelSelector','FuelShutoff','Mixture']:[170,366]
  const checked=new Map<Target,Pick|string>()
  const primed=key==='rpm' && side==='b'
  let message:string|undefined
  let after:Pick[]=[]
  let first:string|undefined, release:string|undefined, flow:string|undefined
  let engine:GroundRound|undefined
  let retry=false
  const initial=(p:Panel)=>charge?readings(p).steady && !!p.controls.Bat &&
    p.controls.Throttle===origin.controls.Throttle && p.controls.Alt===origin.controls.Alt:
    p.engine==='stopped' && !p.rpm && !p.oil && p.prime===origin.prime && p.controls.Key===3 &&
    (['Bat','Alt','Standby','FuelSelector','FuelShutoff','Mixture','FuelPump','Throttle','Bus1','Bus2'] as const)
      .every(id=>p.controls[id]===origin.controls[id])
  const charging=(p:Panel)=>{
    const r=readings(p)
    return r.steady && r.charging && r.mainVolts!==null && r.amps!==null && r.amps>0
  }

  if(!mfd) session.listen((at,before,p,input)=>{
    if(input) message=undefined
    const c=p.controls
    if(charge) {
      const stale=(picks:Pick[])=>invalidate({power:{picks}},before,p).power?.stale
      const incomplete=checked.size>0 && checked.size<required.length
      if (!c.Bat || c.Throttle!==origin.controls.Throttle || !readings(p).steady || incomplete && (!initial(p) || stale([...checked.values()].filter(e=>typeof e!=='string')))) {
        if(checked.size) message='机况已变，请重新初查。'
        checked.clear()
      }
      if (after.length && (!charging(p) || stale(after))) {
        after=[]
        message='电源或示值已变，请重新读表。'
      }
      return
    }
    const turn=before.controls.Key!==4 && c.Key===4
    const released=before.controls.Key===4 && c.Key!==4
    if(!first && !engine && !turn && !released && c.Key!==4 && !initial(p)) checked.clear()
    if(turn && (checked.size<required.length || !engine && !initial(before))) checked.clear()
    if(checked.size<required.length) return
    if(first && !engine && after.length && !initial(p)) after=[]
    if(!engine && !first && c.Key===4 && (c.Mixture || c.FuelPump || c.Bat!==origin.controls.Bat)) retry=true
    if(engine) {
      if(turn && (!primed && !flow || c.Mixture || c.FuelPump)) retry=true
      engine=engineTransition(engine,before,p)
    }
    if(!released) return
    // 按住钥匙时无法同时点表。松手时保留最后一帧可见值，回到 BOTH 后由学员亲手复读。
    const picks=[170,366].map(row=>capture(before,'display',row,at))
    if(picks.some(e=>!e.row) || c.Key!==3 || input?.type==='RELEASE' && input.cause==='interruption') retry=true
    else if(before.engine==='firing' && !before.controls.Mixture && (primed || engine && flow)) {
      release=summary(picks)
      engine={scene:'primed-start',picks:[]}
    } else if(!primed && !first && (origin.controls.Bat?before.engine==='cranking' && before.rpm>0:!before.rpm)) {
      first=summary(picks)
    } else retry=true
  })

  function point(target?:Target,screen:Screen='display') {
    if(session.playing() || session.frozen() || step().done) return
    const p=session.state(), at=session.elapsed()
    if(mfd) {
      if(typeof target==='number') mfd.act({type:'read',row:target,screen})
      else mfd.act({type:'identify',target:target==='Bat' || target==='Bus2'?target:null})
      return
    }
    message='这里没有本步所需的可见读数。'
    const pick=typeof target==='number'?capture(p,screen,target,at):undefined
    if(target===undefined || pick && !pick.row || retry) return
    if(checked.size<required.length) {
      if(!initial(p) || !required.includes(target) || checked.has(target)) return
      const sample=typeof target==='number'?pick!:items[target].mark+' '+format(target,p.controls[target])
      checked.set(target,sample)
    } else if(charge) {
      if(!charging(p) || !pick || ![604,680].includes(pick.row) || after.some(e=>e.row===pick.row)) return
      after.push(pick)
    } else if(engine) {
      if(!pick) return
      const prev=engine.picks
      engine=groundRead(engine,p,screen,pick.row,at)
      if(prev===engine.picks) return
      if(target===281 && p.engine==='stopped') flow=pick.value
    } else if(first && pick && p.engine==='stopped' && !p.rpm && !p.oil && initial(p)) {
      if(![170,366].includes(pick.row) || after.some(e=>e.row===target)) return
      after.push(pick)
      if(after.length===2) engine={scene:'primed-start',picks:[]}
    } else return
    message=undefined
  }

  function step():Step {
    const p=session.state()
    if(mfd) {
      const round=mfd.round, phase=diagnosticPhase(round,p), question=diagnostics[round.id]
      const target=question.before.find(t=>!round.before.some(e=>e.target===t))
      const check=phase==='check'
      const title={check:typeof target==='string'?'指认 '+items[target].mark:'点读右屏',retry:'先恢复起点再取证',missed:'错过自检或供电中断，请重新开始',
        wait:'保持供电，等右屏自检结束',correct:'核对 BUS 2 供电',read:'复读右屏 VOLTS',done:'右屏电压可读'}[phase]
      return {title,done:phase==='done',identify:check && typeof target==='string',
        help:check?'先核对右屏现状及开关位置，不改变供电。右屏自检时点 SYSTEM SELF TEST。':phase==='done'?
        (side==='a'?'刚才 BUS 2 断开。接通后，右屏自检结束才有读数。':'刚才 BUS 2 已接通。保持供电等自检结束即可。'):question.help,
        target:check?typeof target==='string'?explain(target):target===37?{...devices[9],point:[346,-104.5,-620]}:devices[9]:phase==='read'?meter(604):phase==='correct'?explain('Bus2'):undefined}
    }
    if(retry) return {title:'重新开始',help:'按住 START，按提示松手回 BOTH。点着后再推混合比，确保松匙前后都能读表。'}
    if(checked.size<required.length) {
      if(!initial(p)) return {title:'起点已改变',help:'请恢复本轮起点或重新开始，先取证再调整。'}
      const missing=required.find(t=>!checked.has(t))!
      if(typeof missing==='string') return {title:'指认 '+items[missing].mark,help:'选「指认实物」后点座舱里的'+items[missing].name+'，先不拨动它。',target:explain(missing),identify:true}
      const target=meter(missing)!
      return {title:'初查 · '+target.mark,help:'点读'+target.name+'。'+(charge?'看 M 列，横线表示没有示值。':'屏幕未就绪时不能把无示值当作零。'),target}
    }
    if(charge) {
      if(!charging(p)) return {title:'恢复主电池充电',help:'发动机已稳定。核对红色 MASTER 左片 ALT，留意 M 列电压和电流。',target:explain('Alt')}
      if(after.length<2) return {title:'复读 VOLTS 和 AMPS',help:'保持当前供电，分别点读主母线电压和主电池电流。',target:meter(after.some(e=>e.row===604)?680:604)}
      return {title:'主电池正在充电',done:true,help:(side==='a'?'ALT 原来断开，主电池在放电。':'ALT 原来已接通，无需切换。')+'主母线有发电电压，M 电流为正。'}
    }
    if(!first && !engine) {
      if(p.controls.Key===4) return engineStep({scene:primed?'primed-start':'dry-start',picks:[]},p)
      return {title:'按住 START',help:'观察左屏 RPM。出现带转后按提示松手，先保持混合比位置。',target:explain('Key')}
    }
    if(!engine) {
      if(p.engine!=='stopped' || p.rpm || p.oil) return {title:'等转速与油压回落',help:'松匙后还有余转，暂不能判断自持。'}
      if(!initial(p)) return {title:'起点已改变',help:'复读前请恢复原条件，或重新开始。'}
      return {title:'松匙后复读 RPM 和 OIL PRES',help:'点读两项，比较钥匙回到 BOTH 前后的变化。',target:meter(after.some(e=>e.row===170)?366:170)}
    }
    const next=engineStep(engine,p)
    if(release && !next.target && p.engine==='running' && readings(p).steady && greenOil(p.oil) && engine.picks.length===3)
      return {title:'已确认自持和滑油压力',done:true,help:'钥匙回到 BOTH 后转速稳定，仍有燃油流量，滑油压力已进入绿色区。'}
    if(release && p.engine==='stopped') return {title:'未能保持运转',help:'复核持续供油。重新开始，点着松匙后立即推入混合比。'}
    if(!primed && !flow && p.prime>=readyPrime && !p.controls.FuelPump && p.engine==='stopped')
      return {title:'先核对预注流量',help:'钥匙置 OFF，开启电泵，推入混合比，点 FFLOW 核对流量。',target:explain(p.controls.Key?'Key':'FuelPump')}
    return next
  }

  function samples() {
    if(mfd) return [mfd.round.before.length?'初查 · '+summary(mfd.round.before):'',mfd.round.after.length?'复读 · '+summary(mfd.round.after):''].filter(Boolean)
    return [
      checked.size?'初查 · '+[...checked.values()].map(e=>typeof e==='string'?e:summary([e])).join(' / '):'',
      first?'松匙前 · '+first:'',
      after.length?(charge?'复读':'松匙后')+' · '+summary(after):'',
      first && after.length===2?(origin.controls.Bat?'带转后回零，复核预注和持续供油。':'未带转。BAT 未接通。备用电源维持左屏，带不动起动机。'):'',
      flow?'预注 · '+flow:'',
      release?(first?'再次':'')+'松匙前 · '+release:'',
      engine?.picks.length && release?'松匙后 · '+summary(engine.picks):''
    ].filter(Boolean)
  }
  return {route,origin,point,step,samples,get message(){return mfd?.round.message ?? message}}
}
