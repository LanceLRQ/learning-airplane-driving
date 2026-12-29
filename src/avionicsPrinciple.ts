import { captureCom, captureMode, captureNavigation, type Screen } from './assessment'
import { captureCdi } from './cdiGround'
import { instrumentData } from './instrumentData'
import { readings, type Panel } from './panelState'
import type { PrinciplePath } from './Principle'
import type { View } from './seatViews'

export function comPoint(p:Panel,screen:Screen,row:number):string|undefined {
  const d=instrumentData(p)
  const page=screen==='display'?d.pfd:d.mfd
  if (page==='off' || page==='boot') return
  if (row===1 && d.comActive) return 'com1'
  if (row===3 && d.com2Active) return 'active'
  if (captureCom(p,screen,row,0)) return row===2?'com1':row===4?'standby':row===13?'rx':undefined
}

export function comPath(p:Panel):PrinciplePath<View> {
  const d=instrumentData(p)
  const {power,audio}=readings(p)
  const listen=power.audio && !!p.controls.Listen2
  const unavailable=d.mfd==='boot'?'右屏自检中':'COM2 未通电'
  const volume=d.com2.startsWith('VOL')
  const note=!d.com2Active?unavailable+'，等第二排频率可读后再核对。':
    audio.tx?'正在用 COM'+audio.tx+' 发话。松开 PTT 后再核对接收。':
    volume?'VOL 暂时盖住待用频率。等音量提示消失，再读右栏。':
    d.signal2!=='RX'?d.com2==='120.825'?'目标还在待用栏。核对青框选中 COM2，再交换两栏。':
      '青框选择调谐行。把 120.825 调到 COM2 待用栏，保留 COM1 两栏。':
    !listen?'RX 表示收到信号，音频板还未加听 COM2。':
    !audio.volume?'RX 仍可见。检查 COM2 音量，机内音量为零时没有字幕。':
    audio.source!==2?'当前播报来自 COM1。核对两台的现用频率和音量。':
    d.mic!==1?'MIC 2 选择第二台发话。要保留 COM1 发话，选回 MIC 1。':
    'COM2 正在加听，MIC 1 保留 COM1 发话。再核对 COM1 两栏频率。'
  return {
    question:'COM2 有 RX，为什么还听不到？',
    nodes:[
      {id:'com1',label:'COM1',target:'display',state:d.comActive?'on':'off',
        detail:d.comActive?d.comActive+' / '+d.com:d.pfd==='boot'?'左屏自检中':'未通电'},
      {id:'tune',label:'调谐行',target:'display',state:!d.tuning?'off':d.tuning===2?'on':'wait',
        detail:d.tuning?'青框 · COM'+d.tuning:'青框不可见'},
      {id:'standby',label:'COM2 待用',target:'display',state:!d.com2||volume?'off':'on',detail:d.com2||unavailable},
      {id:'active',label:'COM2 现用',target:'display',state:d.com2Active?'on':'off',detail:d.com2Active||unavailable},
      {id:'listen',label:'COM 2 监听',target:'center',state:listen?'on':'off',detail:!power.audio?'音频板无电':listen?'灯亮':'灯灭'},
      {id:'mic',label:'MIC',target:'center',state:!power.audio?'off':p.controls.Mic1?'on':'wait',
        detail:!power.audio?'音频板无电':p.controls.Mic1?'MIC 1':'MIC 2'},
      {id:'rx',label:'COM2 RX',target:'display',state:!d.com2Active?'off':d.signal2==='RX'?'on':'wait',
        detail:!d.com2Active?unavailable:d.signal2||'未见 RX'}
    ],
    note
  }
}

export function trackPoint(p:Panel,screen:Screen,row:number):string|undefined {
  if (!p.afcs?.track) return
  // 两屏共用顶栏的活动目标，右屏没有目标时实际显示地速。
  if (row===20 && instrumentData(p).gps.target && captureNavigation(p,'display',row,0)) return 'leg'
  if (row===18 || row===19) {
    if (!captureCdi(p,screen,row,0)) return
    if (row===18) return 'source'
    if (instrumentData(p).cdi.deviation!==null) return 'deviation'
  }
  const mode=captureMode(p,screen,row,0)
  if (mode && mode.value!=='空白') return row===30?'lateral':row===36?'armed':row===31?'ap':undefined
}

export function trackPath(p:Panel):PrinciplePath<View> {
  const d=instrumentData(p)
  const blocked=!p.afcs?.track?'未进入导航样例':d.pfd==='off'?'左屏未通电':d.pfd==='boot'?'左屏自检中':''
  const leg=!blocked && captureNavigation(p,'display',20,0)?.value
  const approach=leg && p.plan.approach
  const source=!blocked && captureCdi(p,'display',18,0)?.value
  const deviation=source && captureCdi(p,'display',19,0)?.value
  const lateral=!blocked && captureMode(p,'display',30,0)?.value
  const armed=!blocked && captureMode(p,'display',36,0)?.value
  const ap=!blocked && captureMode(p,'display',31,0)?.value
  const note=blocked?blocked+(p.afcs?.track?'，等左屏就绪再核对。':'，请选择「GPS 跟随」固定起点。'):
    !source?'窗口挡住了 CDI。收起窗口后重新核对来源与偏差。':
    !leg?'备份布局下请先恢复双屏，再核对活动航段。':
    !d.gps.target?'顶栏没有活动航段，无法跟随航线。':
    source!=='GPS'?'活动航段已显示，CDI 仍选用 '+source+'。核对来源后再按 NAV。':
    d.cdi.deviation===null?'GPS 无有效偏差。恢复信号后，重新核对横向模式。':
    !lateral?'左屏没有横向模式读数。请先核对飞行指引。':
    ap!=='AP'?'未见绿色 AP。横向指引仍可显示，不能据此判断自动驾驶已接通。':
    armed==='GPS'?'白色 GPS 仅预位，当前仍是 '+lateral+'。等待不会缩小本例偏差。':
    lateral==='GPS'?'绿色 GPS 表示横向已截获。中央绿色 AP 表示自动驾驶接通。':
    approach && !approach.active?'LD 表示仅装入进近，仍需激活。先对照顶栏当前航段和横向模式。':
    '当前跟随 '+lateral+'。按 '+(approach?'APR':'NAV')+' 后分开核对绿色生效模式与白色预位。'
  return {
    question:'航段已经显示，正在跟随 GPS 吗？',
    nodes:[
      {id:'leg',label:'活动航段',target:'display',state:leg && d.gps.target?'on':'off',detail:
        approach?approach.name+(approach.active?' · ACT':' · LD')+' · '+leg:blocked||leg||'请恢复双屏'},
      {id:'source',label:'CDI 来源',target:'display',state:!source?'off':source==='GPS'?'on':'wait',detail:blocked||source||'窗口遮挡'},
      {id:'deviation',label:'航道偏差',target:'display',state:deviation && d.cdi.deviation!==null?'on':'off',
        detail:blocked||deviation||'窗口遮挡'},
      {id:'lateral',label:'横向生效',target:'display',state:lateral?'on':'off',detail:blocked||(lateral?'绿色 '+lateral:'无显示')},
      {id:'armed',label:'横向预位',target:'display',state:armed?'wait':'off',detail:blocked||(armed?'白色 '+armed:'无显示')},
      {id:'ap',label:'AP',target:'display',state:ap==='AP'?'on':ap && ap!=='空白'?'wait':'off',
        detail:blocked||(ap==='AP'?'绿色 AP':ap||'无显示')}
    ],
    note
  }
}
