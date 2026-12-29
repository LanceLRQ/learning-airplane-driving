import type { PrinciplePath } from '../../Principle'
import { avionicsReading, type Avionics } from './avionics'
import { radioReception } from './avionicsPanel'
import { modeDisplay, modeReading, type Modes } from './modes'
import { modeLamps } from './modePanel'
import { systemIndications } from './systems'

export type AvionicsTopic='radio'|'route'|'nav'|'cmd'
type Point=PrinciplePath<string>['nodes'][number]&{readable:boolean}

export function avionicsPath(s:Avionics|Modes,topic:AvionicsTopic) {
  const nodes:Point[]=[]
  const live=systemIndications(s.systems).readable
  const unavailable=s.systems.selfTest?'显示自检中':'仪表未受电'
  function add(id:string,label:string,detail:string,status:Point['state'],readable=false,target=id) {
    nodes.push({id,label,target,detail:live?detail:unavailable,state:live?status:'off',readable:live&&readable})
  }
  if('page' in s) {
    if(topic==='radio') {
      const lamp=avionicsReading(s,'rtp-on-1')
      const second=lamp==='亮'
      const selected=second?'VHF 2':'VHF 1'
      const audio=avionicsReading(s,'audio-1')
      const mic=avionicsReading(s,'mic-on-0')
      add('rtp-1','RTP · VHF 2','按键选择调谐对象，不改发话台',second?'on':'wait')
      add('rtp-on-1','VHF 2 选台灯',lamp+' · 正在调 '+selected,second?'on':'off',true)
      add('rtp-standby','STANDBY',selected+' · '+avionicsReading(s,'rtp-standby'),'wait',true)
      add('rtp-swap','RTP · 换频','交换同一台的两窗频率','wait')
      add('rtp-active','ACTIVE',selected+' · '+avionicsReading(s,'rtp-active'),'on',true)
      add('audio-1','ACP · VHF 2',audio??'',!s.monitor?'off':s.volume?'on':'wait',true)
      add('mic-on-0','VHF 1 MIC',mic+' · 保留 VHF 1 发话','on',true)
      const note=!live?unavailable+'，待显示恢复后重新核对。':
        !second?'机长 RTP 当前显示 VHF 1。要核对第二台频率，先选 VHF 2。':
        !s.monitor?'VHF 2 接收关闭。换频不会打开接收。':
        !s.volume?'接收已选，音量为零，仍是静音。':
        radioReception(s)?'现用频率、接收和音量已具备课堂试音条件。':'VHF 2 接收已开，ACTIVE 还不是课堂试音频率。'
      return {nodes,question:'选了 VHF 2，能听到第二台吗？',note}
    }
    const exec=avionicsReading(s,'exec-light')
    const pending=exec==='亮'
    add('cdu-legs','LEGS','查看机长 CDU 上的航段顺序',s.page==='LEGS'?'on':'wait')
    add('cdu','机长 CDU',avionicsReading(s,'cdu')??'',pending?'wait':'on',true)
    add('exec-light','EXEC 灯',exec??'',pending?'wait':'off',true)
    add('exec','EXEC',pending?'等待执行 · 先核对暂存行和 MOD':'没有待执行的修改',pending?'wait':'off')
    add('nd','机长 ND',avionicsReading(s,'nd')??'','on',true)
    const note=!live?unavailable+'，不能判断活动航段。':pending?'EXEC 灯亮，修改仍待执行。ND 保留当前生效的顺序。':
      s.page==='LEGS'?'核对 ACT LEGS 和 ND。暂存行输入不会改动有效航段。':'先打开 LEGS，再对照 ND 上的有效航段。'
    return {nodes,question:'CDU 的修改已经生效了吗？',note}
  }

  const d=modeDisplay(s)
  const lamps=modeLamps(s)
  if(topic==='nav') {
    const active=d.roll==='LNAV'
    add('nd','机长 ND',modeReading(s,'nd')??'',s.leg?'on':'off',true)
    add('lnav','LNAV',lamps.lnavAnnunciator?'灯亮 · 预位或生效':'灯灭',active?'on':d.armedRoll?'wait':'off')
    add('heading','HEADING 窗',modeReading(s,'heading')??'','on',true,'headingWindow')
    add('pfd','PFD · 横向模式','横向 '+(d.roll||'—')+(d.armedRoll?' / 预位 '+d.armedRoll:'')+
      ' · 实际航向 '+d.hdg+'° · AFDS '+(d.afds||'—'),d.armedRoll?'wait':'on',true)
    const note=!live?unavailable:!s.leg?'无有效航段，LNAV 无法跟随。':
      active?'LNAV 已在横向栏上行生效。另看 AFDS，确认谁在操纵。':
      !d.armedRoll?'ND 上有航段，还要看主屏横向栏。上行是当前模式，下行是预位。':
      d.afds!=='CMD'?'手飞时指引不会带动实际航向。只见 LNAV 预位不能判定已截获。':
      '仍在等待截获。对照本题切入线 090°、航向窗和实际航向，推进后再读上行模式。'
    return {nodes,question:'LNAV 灯亮，飞机已经跟随航段了吗？',note}
  }
  add('fd','机长 F/D',modeReading(s,'fd')??'',s.fd?'on':'off',true)
  for(const channel of ['a','b']) {
    const id='cmd-'+channel
    const on=lamps[id+'Annunciator']
    add(id,'CMD '+channel.toUpperCase(),on?'灯亮':'灯灭',on?'on':'off')
  }
  add('ap-disc','A/P DISENGAGE','驾驶盘上的自动驾驶断开钮',d.afds==='CMD'?'on':'off')
  add('reset-0','A/P 灯',modeReading(s,'reset-0')??'',s.apAlert?'wait':'off',true)
  add('at-arm','A/T ARM',modeReading(s,'at-arm')??'',d.thrust?'on':'off',true)
  add('at-disc-1','A/T DISENGAGE','推力手柄上的自动油门断开钮',d.thrust?'on':'off')
  add('reset-1','A/T 灯',modeReading(s,'reset-1')??'',s.atAlert?'wait':'off',true)
  add('pfd','PFD · 控制状态','A/T '+(d.thrust||'—')+' · AFDS '+(d.afds||'—')+(d.bars?' · 有指引杆':' · 无指引杆'),'on',true)
  const note=!live?unavailable:(d.afds==='CMD'?'CMD 表示自动驾驶已接通。':d.afds==='FD'?'FD 提供指引，仍需手飞。':'自动驾驶未接通，机长指引关闭。')+
    (d.thrust==='MCP SPD'?'A/T 正按 MCP SPD 调速。':d.thrust==='ARM'?'A/T 仅预位。':'A/T 未接通。')
  return {nodes,question:'自动驾驶、指引和自动油门，哪项在工作？',note}
}
