import { capture, type Screen } from './assessment'
import { items } from './catalog'
import { controlValue } from './controlFeedback'
import type { ObservationTopic } from './courseRoutes'
import { diagnosticPhase, diagnosticRead, diagnostics, diagnosticTransition, evidence, newDiagnostic } from './diagnostics'
import { instrumentData } from './instrumentData'
import { readings, type Control, type Panel } from './panel'
import type { recorder } from './session'
import { appendMoment, type Moment } from './timeline'

export type ObservationId=`${ObservationTopic}-${'a'|'b'}`
export const mapPredictions=['会','不会','还缺证据'] as const
type Frame=Pick<Moment,'at'|'title'|'detail'|'snapshot'>

// 保留每次实际点读。原题只用其中符合机况、时机和表位的证据判定，核对前不显示筛选结果。
export function beginObservation(session:ReturnType<typeof recorder>,id:ObservationId,waiting=false) {
  const topic:ObservationTopic=id.startsWith('mfd')?'mfd':'com2'
  let round=newDiagnostic(id)
  let checked=false, guided=false, hint=false, message=''
  let result:{issue:string;summary:string;correction?:string;switches?:string;basis?:string}|undefined
  let prediction:typeof mapPredictions[number]|null|undefined
  const switches:string[]=[]
  let detour=''
  let actions:Moment[]=[]
  const frames:Frame[]=[]
  const initial=new Map<Control|number,string>(), final=new Map<Control|number,string>()
  const missed=()=>initial.has(37)?'自检期间或之后供电中断，请从本段起点再来。':'未取得当时读数。自检已结束或供电中断，请从本段起点再来。'
  session.listen((at,before,p,input)=>{
    // 第一次改动就结束预测机会。即使拨回原位，核对时仍按实际顺序回看。
    if (topic==='mfd' && input) {
      for (const key of ['Bat','Alt','Standby','Bus1','Bus2','Backup'] as const) {
        if (before.controls[key]!==p.controls[key])
          switches.push(items[key].mark+' '+controlValue(key,before)+' → '+controlValue(key,p))
      }
    }
    if (topic==='com2' && !detour) {
      if (before.com.active2===120825 && p.com.active2!==120825) detour='曾把 120.825 从现用换走'
      else if (before.controls.Listen2 && !p.controls.Listen2) detour='曾关闭 COM2 监听'
    }
    actions=appendMoment(actions,at,before,p,input)
    round=diagnosticTransition(round,before,p)
  })

  function point(target?:Control|number,screen:Screen='display') {
    if (session.frozen()) return
    const p=session.state(), at=session.elapsed()
    const key=typeof target==='number' || target==='Bat' || target==='Bus2' || target==='Listen2'?target:undefined
    const pick=key!==undefined && evidence(p,key,screen,at)
    let detail=''
    if (pick) detail=pick.label+' '+pick.value
    else if (target===2 || target===4 || target===12 || target===13) {
      const d=instrumentData(p)
      const value=target===2?d.com:target===4?d.com2:target===12?d.signal1:d.signal2
      const page=screen==='display'?d.pfd:d.mfd
      if (value && page!=='off' && page!=='boot') detail=(target===2 || target===12?'COM1 ':'COM2 ')+value
    } else if (typeof target==='string' && ['Alt','Bus1','Listen1','Mic1','Mic2','NavListen1','NavListen2'].includes(target))
      detail=items[target].mark+' '+controlValue(target,p)
    else if (typeof target==='number') {
      const reading=capture(p,screen,target,at)
      if (reading.row) detail=reading.label+' '+reading.value
    }
    if (key!==undefined && diagnosticPhase(round,p)===(checked?'read':'check'))
      round=diagnosticRead(round,p,key,screen,at)
    message=detail?'':'这里没有可见读数。'
    if (detail && target!==undefined) (checked?final:initial).set(target,detail)
    frames.push(...actions,{at,snapshot:p,title:checked?'复读':'初查',detail:detail || message})
    actions=[]
  }

  function toggleInitial() {
    if (session.frozen()) return
    if (checked) {
      checked=false
      prediction=undefined
      round={...round,after:[]}
      final.clear()
      message=''
      return
    }
    const phase=diagnosticPhase(round,session.state())
    if (phase==='missed') message=missed()
    else if (phase==='retry' || phase==='check') message='初查记录不足。可以继续点读，或从本段起点再来。'
    else {
      checked=true
      message=''
    }
  }

  function canPredict() {
    return topic==='mfd' && !waiting && checked && prediction===undefined && !switches.length &&
      !session.frozen() && readings(session.state()).mfd!=='on'
  }

  function check() {
    if (session.frozen()) return
    session.freeze()
    hint=false
    const p=session.state(), phase=diagnosticPhase(round,p)
    const issue=phase==='missed'?missed():
      phase==='retry'?'取得初查读数前，现场已改变。':
      phase==='check'?missing('before'):
      !checked?'未结束初查，本轮没有复读记录。':
      phase==='wait'?'核对时右屏还在自检。':
      phase==='correct'?deviation(p):
      phase==='read'?missing('after'):''
    const d=instrumentData(p)
    const voltage=capture(p,'mfd',604,session.elapsed())
    const summary=topic==='com2'?
      'COM2 现用 '+(d.com2Active || '—')+'，'+(d.signal2==='RX'?'有 RX':'未见 RX')+'，监听'+controlValue('Listen2',p)+'。RX 只表示接收到信号，能否听见还取决于监听和音量。':
      'BUS 2 '+controlValue('Bus2',p)+' · '+(voltage.row?'右屏 VOLTS '+voltage.value:d.mfd==='off'?'右屏黑屏':'右屏未显示电压')
    // 作答时展示最近点读，核对后按原题留存的证据区分初查、复读。所有点读仍可逐帧回看。
    for (const e of round.before) initial.set(e.target,e.label+' '+e.value)
    for (const e of round.after) final.set(e.target,e.label+' '+e.value)
    frames.push(...actions)
    result={issue,summary,correction:!issue && detour?detour+'，已纠正。':undefined}
    if (topic==='mfd') {
      result.switches=switches.join(' / ') || '供电和显示开关未变'
      if (checked && round.before.some(e=>e.target===0)) result.basis='初查时右屏全黑，BUS 2 断开。保持原位，右屏不会显示地图。'
      if (checked && round.before.some(e=>e.target===37)) result.basis='初查时右屏已在自检。保持供电，自检结束就会显示地图。'
    }
  }

  function missing(stage:'before'|'after') {
    const target=diagnostics[id][stage].find(key=>!round[stage].some(e=>e.target===key ||
      stage==='after' && id==='com2-a' && key==='Listen2' && e.target===13))!
    const label=target===0?'右屏黑屏':target===37?'右屏自检':target===3?'COM2 现用频率':target===4?'COM2 待用频率':
      target==='Listen2'?(stage==='after' && id==='com2-a'?'COM 2 监听灯或 RX':'COM 2 监听灯'):
      target==='Bat'?'BAT':target==='Bus2'?'BUS 2':'右屏 VOLTS'
    return label+(stage==='before'?'缺少有效的初查读数。':'缺少纠正后的有效复读。')
  }

  function deviation(p:Panel) {
    const c=p.controls
    if (topic==='mfd') return '双屏或供电未恢复到题设状态。'
    const {backup,audio}=readings(p)
    if (backup) return '当前为备份显示，请核对双屏和 DISPLAY BACKUP。'
    if (audio.tx) return '发话仍在进行，未能确认收听。'
    if (p.com.active1!==118300 || c.COM!==121700) {
      const d=instrumentData(p)
      return 'COM1 频率已改变。现用 '+(d.comActive || '—')+'，待用 '+(d.com || '—')+'。'
    }
    if (!c.Mic1) return '发话台没有保留 MIC 1。'
    if (!c.COMVolume || !p.com.volume2) return '有一台机内音量为零。'
    return 'COM2 还未收听到 120.825。'
  }

  return {id,topic,waiting,initial,final,point,toggleInitial,check,frames,
    canPredict,get prediction(){return prediction ?? undefined},
    predict(choice?:typeof mapPredictions[number]){if (canPredict()) prediction=choice ?? null},
    get checked(){return checked},get result(){return result},
    get missed(){return !!round.missed},get message(){return hint && round.missed?missed():message},
    get guided(){return guided},get hint(){return hint},
    guide(){if (!session.frozen()) {guided=true;hint=!hint}}
  }
}
