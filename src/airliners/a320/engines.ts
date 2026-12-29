import { enginePages, initialSystems, operateSystems, systemIndications, systemLabels, type Systems } from './systems'

export const engineLabels={
  ...systemLabels,...enginePages,'eng-1':'ENG 1 MASTER','eng-2':'ENG 2 MASTER','eng-mode':'ENG MODE',
  'park-brk':'PARK BRK','speed-brake':'SPEED BRAKE',flaps:'FLAPS','trim-l':'PITCH TRIM L','trim-r':'PITCH TRIM R',
  'rud-trim-reset':'RUD TRIM RESET','rud-trim-read':'RUD TRIM','thrust-1':'THRUST 1','thrust-2':'THRUST 2',
  'adirs-1':'IR 1','adirs-3':'IR 3','adirs-2':'IR 2',efb:'EFB'
} as const
export type EngineAction=keyof typeof engineLabels
export type EngineStart='cold'|'air'|'one'|'after'|'parking'|'secure'
type Phase='off'|'blocked'|'motoring'|'light'|'avail'|'idle'|'coasting'|'stopping'
type Engine={master:boolean;phase:Phase;running:boolean}
export const inertial=['adirs-1','adirs-3','adirs-2'] as const
export type Engines=Systems & {
  left:Engine
  right:Engine
  ignition:boolean
  brake:boolean
  armed:boolean
  flap1:boolean
  trimUp:boolean
  rudder:number
  ir:Record<typeof inertial[number],boolean>
}

export function isEngines(s:Systems):s is Engines {
  return 'ignition' in s
}

function windingDown(phase:Phase) {
  return phase==='coasting'||phase==='stopping'
}

export function masterLocked(s:Systems,id:string) {
  return (id==='eng-1'||id==='eng-2') && isEngines(s) && windingDown(s[id==='eng-1'?'left':'right'].phase)
}

function engine(phase:Phase):Engine {
  return {master:phase!=='off' && !windingDown(phase),phase,running:phase==='idle'||phase==='avail'}
}

export function initialEngines(start:EngineStart):Engines {
  const ready=start!=='cold',parking=start==='parking',secure=start==='secure'
  const powered=ready && !parking
  const lit=ready && !secure
  const both=parking||start==='after'
  return {
    ...initialSystems(powered?'bleed':'cold'),bat1:ready,bat2:ready,externalAvailable:!ready,
    page:start==='air'?'BLEED':parking||secure||!ready?'ELEC':'ENG',
    bleed:powered && start!=='air',pumps:{'fuel-l1':lit,'fuel-l2':lit,'fuel-r1':lit,'fuel-r2':lit},
    beacon:lit,belts:lit,nav:ready,brake:true,armed:parking,flap1:parking,trimUp:parking,rudder:lit && !parking?.3:0,
    ignition:lit && !parking,ir:{'adirs-1':ready,'adirs-3':ready,'adirs-2':ready},
    left:engine(both||start==='one'?'idle':'off'),right:engine(both?'idle':start==='air'?'blocked':'off')
  }
}

// 固定课堂样本，不外推真实转速、温度、启动阈值或时长。上屏和回放共用同一组数据。
export function engineReadings(s:Engines) {
  if(!systemIndications(s).readable) return null
  function column({phase}:Engine,right:boolean) {
    const idle=right?[19.7,429,68.3,320,64]:[19.5,425,68.1,310,62]
    const [n1,egt,n2,ff,oil]=phase==='motoring'?[.8,14,12,0,12]:
      phase==='coasting'?[.4,14,6,0,6]:
      phase==='light'?[11,412,46,190,41]:
      phase==='stopping'?[8,299,33,0,21]:
      phase==='idle'||phase==='avail'?idle:[0,14,0,0,0]
    return {n1,egt,n2,ff,oil,avail:phase==='avail'}
  }
  return {left:column(s.left,false),right:column(s.right,true)}
}

const sides=['left','right'] as const
export function canAdvance(s:Engines) {
  return s.selfTest || s.starting || sides.some(k=>windingDown(s[k].phase)||['motoring','light','avail'].includes(s[k].phase))
}

// 仅按真实操作和显式的课堂画面推进。缺气后本题要求重新请求，不暗示游戏必然自动或手动重试。
export function operateEngines(s:Engines,id:EngineAction):Engines {
  const before=systemIndications(s)
  let next={...s}
  switch(id) {
    case 'eng-mode':next.ignition=!s.ignition;break
    case 'eng-1':case 'eng-2':{
      const k=id==='eng-1'?'left':'right'
      const side=s[k]
      if(masterLocked(s,id)) return s
      if(side.master) next[k]=engine(side.phase==='blocked'?'off':side.phase==='motoring'?'coasting':'stopping')
      else next[k]=engine(s.ignition && before.ac && before.air?'motoring':'blocked')
      break
    }
    case 'ecam-eng':case 'ecam-door':case 'ecam-sts':
      return before.readable?{...s,page:enginePages[id]}:s
    case 'adirs-1':case 'adirs-2':case 'adirs-3':return {...s,ir:{...s.ir,[id]:!s.ir[id]}}
    case 'speed-brake':return {...s,armed:!s.armed}
    case 'flaps':return {...s,flap1:!s.flap1}
    case 'trim-l':case 'trim-r':return {...s,trimUp:!s.trimUp}
    case 'rud-trim-reset':return before.ac?{...s,rudder:0}:s
    case 'park-brk':return {...s,brake:!s.brake}
    case 'rud-trim-read':case 'thrust-1':case 'thrust-2':case 'efb':return s
    default:{
      const changed=operateSystems(s,id)
      if(changed===s && id!=='advance') return s
      next={...s,...changed,left:s.left,right:s.right}
    }
  }
  const after=systemIndications(next)
  for(const k of sides) {
    const phase=next[k].phase
    if(phase==='motoring'||phase==='light') {
      if(!after.air || !after.ac || !next.ignition) next[k]=engine('blocked')
      else if(id==='advance') next[k]=engine(phase==='motoring'?'light':'avail')
    } else if(id==='advance' && (phase==='avail'||windingDown(phase))) {
      next[k]=engine(phase==='avail'?'idle':'off')
    }
  }
  if(!after.ac) {
    next.page='ELEC'
    next.selfTest=false
  }
  return next
}
