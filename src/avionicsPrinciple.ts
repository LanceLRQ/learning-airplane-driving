import { captureCom, captureMode, captureNavigation, type Screen } from './assessment'
import { captureCdi } from './cdiGround'
import { instrumentData } from './instrumentData'
import { readings, type Panel, type Start } from './panelState'
import type { PrinciplePath } from './Principle'
import type { View } from './seatViews'

type ComScene=Start|'comA'|'comB'

export function comChannel(scene:ComScene) {
  return scene==='comB'||scene==='nearest-alt'||scene==='com1'||scene==='com1-alt'?1:2
}

export function comPoint(p:Panel,screen:Screen,row:number,scene:ComScene='powered'):string|undefined {
  const d=instrumentData(p)
  const page=screen==='display'?d.pfd:d.mfd
  if (page==='off' || page==='boot') return
  const first=comChannel(scene)===1
  if (row===1 && d.comActive) return first?'active':'com1'
  if (row===3 && d.com2Active) return first?'com2':'active'
  if (!captureCom(p,screen,row,0)) return
  if (row===2) return first?'standby':'com1'
  if (row===4) return first?'com2':'standby'
  if (row===(first?12:13)) return 'rx'
}

export function comPath(p:Panel,scene:ComScene='powered'):PrinciplePath<View> {
  const d=instrumentData(p)
  const {power,audio}=readings(p)
  const radio=comChannel(scene), mic=scene==='transmit'||scene==='comB'?2:1
  const first=radio===1, name='COM'+radio, other=first?'COM2':'COM1'
  const map=scene==='map'||scene==='map-alt'
  const single=scene==='com1'||scene==='com1-alt'
  const nearest=scene==='nearest'||scene==='nearest-alt'
  const active=first?d.comActive:d.com2Active, standby=first?d.com:d.com2
  const otherActive=first?d.com2Active:d.comActive, otherStandby=first?d.com2:d.com
  const signal=first?d.signal1:d.signal2, listen=power.audio && !!(first?p.controls.Listen1:p.controls.Listen2)
  const unavailable=(first?d.pfd:d.mfd)==='boot'?(first?'左':'右')+'屏自检中':name+' 未通电'
  const volume=standby.startsWith('VOL')
  const note=!active?unavailable+'，等频率可读后再核对。':
    first && !otherActive?d.mfd==='boot'?'右屏自检中，等 COM2 就绪再核对。':'右屏未就绪，先查 BUS 2。音频板无电时左座直通 COM1。':
    audio.tx?'正在用 COM'+audio.tx+' 发话。松开 PTT 后再核对接收。':
    volume?'VOL 暂时盖住待用频率。等音量提示消失，再读右栏。':
    scene==='map-start'?'下排是 COM2。确认右屏启动页和对照显示备份时，无需调频。':
    map?'从右屏列表装入 COM2 待用并点读，保留 COM2 现用、COM1 两栏和 MIC 1。':
    single?'核对 COM1 两栏，短按交换，观察两栏对调。再交换还原后，依次点读现用与待用。':
    nearest?'从左屏列表装入 '+name+' 待用，先点读待用，再换到现用。保留 MIC 1，'+(first?'COM1 随发话台接收。':'COM 2 监听灯灭时才加听。')+'最后点读 '+name+' RX。':
    signal!=='RX'?standby==='120.825'?'目标还在待用栏。核对青框选中 '+name+'，再交换两栏。':
      '青框选择调谐行。把 120.825 调到 '+name+' 待用栏，保留 '+other+' 原现用。':
    !listen?'RX 表示收到信号，音频板还未加听 '+name+'。':
    !audio.volume?'RX 仍可见。检查 '+name+' 音量，机内音量为零时没有字幕。':
    audio.source!==radio?'当前播报来自 '+other+'。核对两台的现用频率和音量。':
    !d.mic?'发话台未就绪，先核对供电与自检。':
    d.mic!==mic?'当前 MIC '+d.mic+'，本题要求 MIC '+mic+' 选中 COM'+mic+' 发话。':
    scene==='transmit'?'MIC 2 同时接收 COM2。松开 PTT 后恢复收听。':
    name+' 正在加听，MIC '+mic+' 保留 COM'+mic+' 发话。再核对 '+other+' 原现用。'
  return {
    question:map?'为什么只装入 COM2 待用？':single?'怎样交换并还原 COM1？':nearest?'怎样从列表装入 '+name+'？':name+' 有 RX，为什么还听不到？',
    nodes:[
      {id:first?'com2':'com1',label:other,target:'display',state:otherActive?'on':'off',
        detail:otherActive?otherActive+' / '+otherStandby:(first?d.mfd:d.pfd)==='boot'?(first?'右':'左')+'屏自检中':'未通电'},
      {id:'tune',label:'调谐行',target:'display',state:!d.tuning?'off':d.tuning===radio?'on':'wait',
        detail:d.tuning?'青框 · COM'+d.tuning:'青框不可见'},
      {id:'standby',label:name+' 待用',target:'display',state:!standby||volume?'off':'on',detail:standby||unavailable},
      {id:'active',label:name+' 现用',target:'display',state:!active?'off':'on',detail:active||unavailable},
      {id:'listen',label:'COM '+radio+' 监听',target:'center',state:listen?'on':'off',detail:!power.audio?'音频板无电':listen?'灯亮':'灯灭'},
      {id:'mic',label:'MIC',target:'center',state:!power.audio?'off':d.mic===mic?'on':'wait',
        detail:!power.audio?'音频板无电':p.controls.Mic1?'MIC 1':'MIC 2'},
      {id:'rx',label:name+' RX',target:'display',state:!active?'off':signal==='RX'?'on':'wait',
        detail:!active?unavailable:signal||'未见 RX'}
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
