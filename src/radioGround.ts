import { registeredCode, softkeys } from './transponder'
import type { Screen } from './assessment'
import type { GroundRound, GroundStep } from './ground'
import { details, explain, type Device } from './devices'
import { comPair, initialPanel, mhz, navMHz, navPair, navVolume, readings, type Command, type Panel, type RadioScene } from './panel'

export function radioStep(scene:RadioScene,round:GroundRound,p:Panel):GroundStep {
  const r=readings(p)
  if (!p.controls.Bat) return {title:'恢复主电池供电',help:'接通红色 MASTER 右半片 BAT。备用电池单独供电时，第二台仍无电。',target:explain('Bat')}
  if (!p.controls.Bus2) return {title:scene.startsWith('xpdr')?'恢复应答机供电':scene==='nav'?'恢复 NAV2 供电':'恢复 COM2 供电',help:'打开白色 AVIONICS 右半片 BUS 2，等右屏自检后重新核对。',target:explain('Bus2')}
  if (r.pfd!=='on' || r.mfd!=='on') return {title:'等屏幕完成自检',help:'红叉处没有可用读数。等两行频率出现再操作。'}

  if (scene.startsWith('xpdr')) return xpdrStep(round,p)
  if (scene==='nav') return navStep(round,p)
  const start=initialPanel(scene)
  const [initial,spare]=comPair(start,1)
  const single=scene.startsWith('com1')
  const first=single && !round.restored
  const audio=scene==='monitor' || scene==='transmit'
  const fixFirst=!audio && (p.com.active1!==initial || p.controls.COM!==spare)
  const radio=single || fixFirst ? 1 : 2
  const [active,standby]=comPair(p,radio)
  const wantActive=first?spare:radio===1?initial:120825
  const wantStandby=first?initial:radio===1?spare:start.com.active2
  const prefix='COM'+radio
  const knob=explain('COM')!
  const swap=details.find(d=>d.mark==='COM ↔')!
  if (audio && active===wantActive) {
    const desired=scene==='monitor'?1:2
    if (r.audio.tx) return {title:'COM'+r.audio.tx+' TX · 松开 PTT',help:'松开后 TX 消失，恢复接收。'}
    if (r.audio.mic!==desired) return {title:'选 MIC '+desired,help:'两屏之间的音频板，点左列第'+desired+'排。绿色现用值跟随发话台，青框不动。',target:explain(desired===1?'Mic1':'Mic2')}
    if (!p.controls.Listen2) return {title:'加听 COM 2',help:'点两屏之间音频板第二排右键 COM 2。保留左列 MIC 1，确认右列两灯都亮。',target:explain('Listen2')}
    if (!p.com.volume2) return p.com.selected!==2 ?
      {title:'选中 COM2 调音量',help:'第二台音量为零。按右侧 COM 小旋钮，青框移到下排。',target:knob} :
      {title:'调高 COM2 音量',help:'向上拖屏框右上角的 VOL。看到 RX 只说明有信号，音量为零时没有字幕。',target:explain('COMVolume')}
    if (round.restored) return {complete:true,title:'COM'+desired+' 发话完成',help:desired===1?'COM1 发话，COM2 加听。接下来试试改用第二台发话。':'MIC 2 同时选中 COM 2 接收。松开 PTT，第二台又能听到天气。'}
    return {title:'按住 PTT · COM'+desired,help:'按住左座驾驶盘右握把顶端的 PTT，看 COM'+desired+' 行出现 TX 后松开。也可聚焦右栏 PTT 按住空格。不使用麦克风。',target:explain('PttL')}
  }
  const volume=radio===1?p.com.vol1Ticks:p.com.vol2Ticks
  const wait={title:'等待待用频率恢复',help:'左边现用 '+mhz(active)+'，右边 VOL 暂时显示本台音量。等频率重新出现再核对。'}
  if (active!==wantActive || standby!==wantStandby) {
    if (p.com.selected!==radio) return {
      title:radio===1?'切回 COM1':'选中 COM2',
      help:'点右侧 COM 小旋钮中心 PUSH 1–2。青框应移到'+(radio===1?'上':'下')+'排。绿色表示 MIC 所选发话台。',
      target:knob
    }
    const canSwap=standby===wantActive && active!==wantActive
    if (volume) return {...wait,target:canSwap?swap:undefined}
    if (canSwap) return {
      title:first?'交换 COM1':single?'换回 COM1':radio===1?'还原 COM1':'交换 COM2',
      help:'左边现用 '+mhz(active)+'，右边待用 '+mhz(standby)+'。短按右侧 VOL 下方的双箭头，把 '+mhz(standby)+' 换到左边。',
      target:swap
    }
    const target=active!==wantActive?wantActive:wantStandby
    const coarse=Math.floor(target/1000)!==Math.floor(standby/1000)
    const up=coarse?target>standby:target%1000>standby%1000
    return {
      title:!single && fixFirst?'先还原 COM1':prefix+' 调'+(coarse?'整数':'小数'),
      help:'右边待用 '+mhz(standby)+'，调到 '+mhz(target)+'。'+(coarse?'在旋钮左缘拖外圈，每格 1 MHz。':'本网页内圈按 25 kHz 调节。游戏先看 Channel Spacing（25 或 8.33 kHz）。')+
        (up?'向上加':'向下减')+'，看待用栏是否到达目标。',
      // 外圈本身会转。固定在左侧可见边缘，避免标记随旋钮转到小旋钮背后。
      target:coarse?{...knob,node:undefined,point:[119,-48,-605]}:knob
    }
  }
  if (round.picks.length===2) return {complete:true,title:prefix+' 核对完成',help:single?'两次短按后恢复原值。下一步练 COM2，保留第一台。':'第一台保持原值，COM2 原现用已退到待用栏。'}
  const right=round.picks.length===1
  if (right && volume) return wait
  const label=right?'待用':'现用'
  const target:Device={no:'05',name:prefix+label,mark:prefix+' '+label,view:'display',note:'',
    point:[((right?895:763)-512)*211/1024,(384-(single?20:52))*158/768-100,-619]}
  return {title:'核对 '+prefix+' '+label,help:'在任一屏右上角'+(single?'上':'下')+'排，点'+(right?'右':'左')+'边的 '+mhz(right?standby:active)+'。',
    target,screen:'display',row:(single?1:3)+Number(right)}
}

export function radioRead(round:GroundRound,p:Panel,step:GroundStep,screen:Screen,row:number,at:number):GroundRound {
  if (!step.row) return round
  if (round.scene.startsWith('xpdr')) {
    if (screen!=='display' || row!==11) return {...round,message:'点左屏右下的 XPDR 读数。'}
    return {...round,message:undefined,picks:[{screen,row,at,label:'XPDR',value:p.xpdr.code+' '+p.xpdr.mode}]}
  }
  if (row!==step.row) return {...round,message:step.row===7?'请点现用频率右侧的台标。':'请核对行号和栏位，点频率数字。'}
  const value=row===5?navMHz(p.controls.NAV):row===6?navMHz(p.nav.active1):
    row===7?readings(p).nav1.station:row===9?navMHz(p.nav.active2)+' · 无信号':
    mhz(comPair(p,row<=2?1:2)[row%2?0:1])
  const pick={screen,row,at,label:step.target!.mark,value}
  return {...round,message:undefined,picks:[...round.picks,pick]}
}

export function radioTransition(scene:RadioScene,round:GroundRound,before:Panel,after:Panel,input?:Command):GroundRound {
  if (scene.startsWith('xpdr')) {
    const x=after.xpdr
    if (!readings(after).xpdr) return {scene,picks:[]}
    if (registeredCode(before.xpdr,x,input)) return {scene,picks:[],xpdrRegistered:x.code==='0421'}
    if (x.mode!=='ALT' || x.page==='code') return round.restored?{scene,picks:[],xpdrRegistered:round.xpdrRegistered}:round
    const ident=x.ident>before.xpdr.ident || input?.type==='XPDR' && input.key===9 && x!==before.xpdr && x.ident>0
    return round.xpdrRegistered && ident?{...round,restored:true}:round
  }
  if (scene==='nav') {
    const a=before.nav,b=after.nav
    if (!after.controls.Bat || !after.controls.Bus2 || a.active1!==b.active1 || before.controls.NAV!==after.controls.NAV)
      return {...round,picks:[],message:undefined}
    if (round.picks.length===4 && a.active2!==b.active2) return {...round,picks:round.picks.slice(0,3)}
    return round.message && (before.controls!==after.controls || a.selected!==b.selected || a.id1!==b.id1 || a.id2!==b.id2)?{...round,message:undefined}:round
  }
  if (scene==='monitor' || scene==='transmit') {
    const desired=scene==='monitor'?1:2
    const {audio,mfd,pfd}=readings(after)
    if (audio.tx || audio.mic!==desired || mfd!=='on' || pfd!=='on' || !audio.rx2 || !after.controls.Listen2 || !after.com.volume2)
      return round.restored?{...round,restored:false}:round
    return input?.type==='SET' && (input.id==='PttL' || input.id==='PttR') && readings(before).audio.tx===desired ? {...round,restored:true} : round
  }
  if (scene.startsWith('com1') && !round.restored) {
    const [initial,spare]=comPair(initialPanel(scene),1)
    if (after.com.active1===spare && after.controls.COM===initial) return {...round,restored:true}
  }
  if ((round.picks.length || round.message) && (before.controls.COM!==after.controls.COM ||
      before.com.active1!==after.com.active1 || before.com.active2!==after.com.active2 ||
      before.com.standby2!==after.com.standby2 || !after.controls.Bat || !after.controls.Bus2))
    return {...round,picks:[],message:undefined}
  return round
}

const waitNav={title:'等待待用频率恢复',help:'VOL 替代待用值两秒。等频率重新显示再核对。'}
function selectNav(radio:1|2):GroundStep {
  return {title:'选中 NAV'+radio,help:'按屏框左上角 NAV 小旋钮中心，青框移到'+(radio===1?'上':'下')+'排。只改变调谐行，不会切换导航源。',target:explain('NAV')}
}

export function navTuneStep(p:Panel,radio:1|2,want:number,spare?:number):GroundStep|undefined {
  const knob=explain('NAV')!
  const [active,standby]=navPair(p,radio)
  const prefix='NAV'+radio
  if (active!==want || spare!==undefined && standby!==spare) {
    if (p.nav.selected!==radio) return selectNav(radio)
    if (radio===1?p.nav.vol1Ticks:p.nav.vol2Ticks) return waitNav
    if (standby===want && active!==want) return {title:'交换 '+prefix,help:'短按左上角 VOL 下的双箭头，把左边待用 '+navMHz(standby)+' 换到右边现用。',target:details.find(d=>d.mark==='NAV ↔')}
    const target=active!==want?want:spare!
    const outer=Math.floor(target/100)!==Math.floor(standby/100)
    return {title:prefix+' 调'+(outer?'整数':'小数'),help:'左边待用 '+navMHz(standby)+'，调到 '+navMHz(target)+'。'+
      (outer?'在双层旋钮右缘拖外圈，每格 1 MHz。':'拖内圈，每格 0.05 MHz。')+(target>standby?'向上加':'向下减')+'，轻拖一格松手。',
      target:outer?{...knob,node:undefined,point:[-119,-48,-605]}:knob}
  }
}

function navStep(round:GroundRound,p:Panel):GroundStep {
  const knob=explain('NAV')!
  if (round.navFind===0) return {title:'找 NAV 航行灯',help:'先认三处 NAV，只辨认，不改变开关。点灯光排 TAXI 与 STROBE 之间的拨杆。',target:explain('NavLight')}
  if (round.navFind===1) return {title:'找 NAV 导航模式键',help:'点屏框左列的 NAV 按键。它属于自动驾驶，课堂只辨认，不接通模式。',target:details.find(d=>d.name==='导航模式')}
  if (round.navFind===2) return {title:'找 NAV 调台旋钮',help:'点屏框左上方的双层旋钮。认完后再操作，观察屏幕左上角。',target:knob}

  const count=round.picks.length
  const {audio}=readings(p)
  const radio=count<3?1:2
  const [active,standby]=navPair(p,radio)
  const prefix='NAV'+radio
  const tune=navTuneStep(p,radio,radio===1?11395:11220,radio===1?11260:undefined)
  if (tune) return tune
  if (!count && p.nav.vol1Ticks) return waitNav
  if (count>=2) {
    if (audio.tx) return {title:'松开 PTT',help:'课堂发话期间暂停接收音频。'}
    const listen=radio===1?'NavListen1':'NavListen2'
    if (!p.controls[listen]) return {title:'加听 NAV '+radio,help:'点两屏之间音频板右列的 NAV '+radio+'。看对应灯亮，MIC 保持不变。',target:explain(listen)}
    const volume=explain('NAVVolume')
    if (!navVolume(p,radio)) return p.nav.selected!==radio?selectNav(radio):{title:'调高 '+prefix+' 音量',help:'本台音量为零，向上拖左上角 VOL。',target:volume}
    if (!(radio===1?p.nav.id1:p.nav.id2)) return p.nav.selected!==radio?selectNav(radio):{title:'开 '+prefix+' 识别音',help:'按左上角 VOL/ID，白色 ID 会替代箭头。它只表示已选识别音。',target:volume}
    if (count===4) return {complete:true,title:'NAV 识别完成',help:'NAV1 收到 LAB。NAV2 虽有 ID，112.20 旁没有台标，课堂此频率无信号。调谐和监听不会切换导航源。'}
  }
  const [row,label,x]=([[5,'待用',121],[6,'现用',251],[7,'台标',326],[9,'现用',251]] as const)[count]
  const target:Device={no:'05',name:prefix+label,mark:prefix+' '+label,view:'display',note:'',
    point:[(x-512)*211/1024,(384-(radio===1?20:52))*158/768-100,-619]}
  return {title:count===3?'对照 NAV2 无信号':'核对 '+prefix+' '+label,screen:'display',row,target,
    help:count===3?'下排虽有 ID，右侧没有三字母台标。点现用 '+navMHz(active)+' 记录对照。':
      count===2?'听识别音或读字幕，再点上排现用右侧的三字母台标。':
      '点任一屏左上角上排'+(count?'右边的现用 '+navMHz(active):'左边的待用 '+navMHz(standby))+'。'}
}

function xpdrStep(round:GroundRound,p:Panel):GroundStep {
  const {page,code,draft,mode,timeout}=p.xpdr
  function button(key:number,title:string,help:string):GroundStep {
    const mark=softkeys[p.altimeter.menu ?? page][key-1]
    return {title,help,target:{no:'05',name:'屏幕软键',mark,view:'display',point:[(key-6.5)*16.85,-186.7,-609],note:''}}
  }
  if (p.altimeter.menu) return button(11,'退出主屏选项','按第 11 键 Back，直到看到 XPDR。')
  if (page==='code') {
    if (!'0421'.startsWith(draft)) return button(10,'用 BKSP 退一位','目标 0421。按第 10 键 BKSP 删除末位。想放弃可按第 11 键 Back，原代码保留。')
    if (draft.length===4) return {title:'等待 0421 生效',help:'青色是编辑码。本组约 '+Math.ceil(timeout/10)+' 秒后登记。先看有效码。若已回到模式页，可直接选 ALT。'}
    const next=Number('0421'[draft.length])
    return button(next+1,'输入 0421 · 第 '+(draft.length+1)+' 位','看屏底标签，按数字 '+next+' 下的实体键。第一键是 0，输错按 BKSP。看有效码和当前菜单。若仍有草稿，继续输入或退格。')
  }
  if (page==='home' && (!round.xpdrRegistered || mode!=='ALT'))
    return button(8,'找到 XPDR 应答机','左屏下方一排黑键叫软键，功能看屏底标签。从左数第 8 键 XPDR，按它打开应答机菜单。')
  if (!round.xpdrRegistered) return button(8,'打开 Code',code==='0421'?'复电后仍显示原码。本轮需要重新输入 0421，核对登记结果。':'按 Code 输入课堂分配的四位码。')
  if (mode!=='ALT') return button(5,'选 ALT 高度报告','第 3 键 STBY 待机，第 4 键 ON 应答，第 5 键 ALT 加报高度。按 ALT，右下角模式应变为白色 ALT。')
  if (!round.restored) return button(9,'短按 Ident','第 9 键 Ident 模拟按要求突出识别。右下角会短显 IDENT。待机时无效，网页不会发射。')
  if (!round.picks.length) return {title:'读回应答机',help:'点左屏右下角 XPDR 一栏的白色代码与模式。IDENT 熄灭后也能读回。',screen:'display',row:11,
    target:{no:'05',name:'应答机读数',mark:'XPDR',view:'display',point:[80,-163,-619],note:''}}
  return {complete:true,title:'应答机核对完成',help:'0421 是有效代码，ALT 是当前模式。IDENT 仅短时显示，没有改变代码。'}
}
