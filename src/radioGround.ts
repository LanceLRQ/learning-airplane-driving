import type { Screen } from './assessment'
import type { GroundRound, GroundStep } from './ground'
import { details, explain, type Device } from './guide'
import { comPair, initialPanel, mhz, readings, type Panel, type RadioScene } from './panel'

export function radioStep(scene:RadioScene,round:GroundRound,p:Panel):GroundStep {
  const r=readings(p)
  if (!p.controls.Bat) return {title:'恢复主电池供电',help:'接通红色 MASTER 右半片 BAT。备用电池单独供电时，第二台仍无电。',target:explain('Bat')}
  if (!p.controls.Bus2) return {title:'恢复 COM2 供电',help:'打开白色 AVIONICS 右半片 BUS 2，等右屏自检后重新核对。',target:explain('Bus2')}
  if (r.pfd!=='on' || r.mfd!=='on') return {title:'等屏幕完成自检',help:'红叉处没有可用读数。等两行频率出现再操作。'}

  const start=initialPanel(scene)
  const [initial,spare]=comPair(start,1)
  const single=scene.startsWith('com1')
  const first=single && !round.restored
  const fixFirst=p.com.active1!==initial || p.controls.COM!==spare
  const radio=single || fixFirst ? 1 : 2
  const [active,standby]=comPair(p,radio)
  const wantActive=first?spare:radio===1?initial:120825
  const wantStandby=first?initial:radio===1?spare:start.com.active2
  const prefix='COM'+radio
  const knob=explain('COM')!
  const swap=details.find(d=>d.mark==='COM ↔')!
  if (active!==wantActive || standby!==wantStandby) {
    if (p.com.selected!==radio) return {
      title:radio===1?'切回 COM1':'选中 COM2',
      help:'点右侧 COM 小旋钮中心 PUSH 1–2。青框和箭头应移到'+(radio===1?'上':'下')+'排。绿色仍表示 COM1 发话。',
      target:knob
    }
    if (standby===wantActive && active!==wantActive) return {
      title:first?'交换 COM1':single?'换回 COM1':radio===1?'还原 COM1':'交换 COM2',
      help:'左边现用 '+mhz(active)+'，右边待用 '+mhz(standby)+'。短按右侧 VOL 下方的双箭头，把 '+mhz(standby)+' 换到左边。',
      target:swap
    }
    const target=active!==wantActive?wantActive:wantStandby
    const coarse=Math.floor(target/1000)!==Math.floor(standby/1000)
    const up=coarse?target>standby:target%1000>standby%1000
    return {
      title:!single && fixFirst?'先还原 COM1':prefix+' 调'+(coarse?'整数':'小数'),
      help:'右边待用 '+mhz(standby)+'，调到 '+mhz(target)+'。'+(coarse?'在旋钮左缘拖外圈，每格 1 MHz。':'拖内圈，每格 0.025 MHz。')+
        (up?'向上加':'向下减')+'，轻拖一格后松手。',
      // 外圈本身会转。固定在左侧可见边缘，避免标记随旋钮转到小旋钮背后。
      target:coarse?{...knob,node:undefined,point:[119,-48,-605]}:knob
    }
  }
  if (round.picks.length===2) return {title:prefix+' 核对完成',help:single?'两次短按后恢复原值。下一步练 COM2，保留第一台。':'第一台保持原值，COM2 原现用已退到待用栏。'}
  const right=round.picks.length===1
  const label=right?'待用':'现用'
  const target:Device={no:'05',name:prefix+label,mark:prefix+' '+label,view:'display',note:'',
    point:[((right?895:763)-512)*211/1024,(384-(single?20:52))*158/768-100,-619]}
  return {title:'核对 '+prefix+' '+label,help:'在任一屏右上角'+(single?'上':'下')+'排，点'+(right?'右':'左')+'边的 '+mhz(right?standby:active)+'。',
    target,screen:'display',row:(single?1:3)+Number(right)}
}

export function radioRead(round:GroundRound,p:Panel,step:GroundStep,screen:Screen,row:number,at:number):GroundRound {
  if (!step.row) return round
  if (row!==step.row) return {...round,message:'请核对行号和栏位，点频率数字。'}
  const value=mhz(comPair(p,row<=2?1:2)[row%2?0:1])
  const pick={screen,row,at,label:step.target!.mark,value}
  return {...round,message:undefined,picks:[...round.picks,pick]}
}

export function radioTransition(scene:RadioScene,round:GroundRound,before:Panel,after:Panel):GroundRound {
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
