import { initialSystems, operateSystems, systemIndications, systemLabels, type Step, type SystemAction, type Systems } from './systems'

export const engineLamps={
  'drive-1':'1 DRIVE','drive-2':'2 DRIVE',
  'valve-1-0':'1 ENG VALVE CLOSED','valve-2-0':'2 ENG VALVE CLOSED',
  'valve-1-1':'1 SPAR VALVE CLOSED','valve-2-1':'2 SPAR VALVE CLOSED'
} as const
const engineControls={...engineLamps,
  'eng-start-1':'ENGINE START 1','eng-start-2':'ENGINE START 2',
  'start-1':'启动手柄 1','start-2':'启动手柄 2',
  beacon:'ANTI COLL','parking-brake':'PARKING BRAKE','park-light':'驻车灯','mfd-eng':'MFD · ENG'
} as const
export const engineLabels={...systemLabels,...engineControls}
export type EngineAction=keyof typeof engineLabels
export type EngineStart='cold'|'ready'|'left'|'right'|'running'|'turn'|'secure'

// 各行都是独立编制的固定仪表样本。课堂按状态切换，不把读数或等待时间当作阈值。
const samples={
  stopped:{n1:0,n2:0,egt:15,ff:0,oil:0},
  motoring:{n1:1.1,n2:10.3,egt:15,ff:0,oil:4},
  ready:{n1:3.2,n2:26.5,egt:15,ff:0,oil:11},
  igniting:{n1:8.8,n2:39.2,egt:307,ff:.31,oil:24},
  running:{n1:20.6,n2:65.4,egt:435,ff:.28,oil:45},
  stopping:{n1:9.4,n2:32.1,egt:219,ff:0,oil:12}
}
export type Engine={phase:keyof typeof samples;grd:boolean;idle:boolean;gen:boolean}
export type Engines=Systems & {left:Engine;right:Engine;brake:boolean;beacon:boolean;eng:boolean}
export const sides=['left','right'] as const

export function initialEngines(start:EngineStart):Engines {
  const base=initialSystems(start==='cold'?'cold':'bleed')
  const parked=start==='secure',turn=start==='turn'
  const setup=start==='left'||start==='right'||start==='ready'
  const motor=(side:typeof sides[number]):Engine=>{
    const running=turn||start==='running'||(start==='left'||start==='right')&&side!==start
    return {phase:running?'running':'stopped',idle:running,grd:side===start,gen:turn}
  }
  if(start!=='cold') {
    base.externalAvailable=base.externalInUse=parked
    base.switches['apu-bleed']=setup&&start!=='left'||start==='running'
    if(setup||start==='running') base.air['pack-1']=base.air['pack-2']=0
    if(start==='left'||start==='right') base.air.isolation=0
    if(turn||parked) {
      base.apu='off'
      base.apuGen=[false,false]
      base.air.isolation=1
      base.switches['hyd-1']=base.switches['hyd-2']=true
    }
  }
  return {...base,left:motor('left'),right:motor('right'),brake:parked,beacon:start!=='cold'&&!parked,eng:false}
}

export function engineDisplay(s:Engines) {
  if(!systemIndications(s).readable) return null
  const primary=sides.map(side=>{
    const {phase}=s[side]
    const {n1,n2,egt,ff}=samples[phase]
    return {n1,n2,egt,ff,valve:phase==='motoring'||phase==='ready'||phase==='igniting',motoring:phase==='motoring'}
  })
  return {primary,oil:s.eng?sides.map(side=>samples[s[side].phase].oil):null}
}

export function startSelector(engine:Engine,step?:Step) {
  if(engine.phase==='running'||engine.phase==='stopping') return engine.grd
  return step?step==='back':!engine.grd
}

export function operateEngines(s:Engines,id:EngineAction,step?:Step):Engines {
  if(id==='park-light'||id in engineLamps) return s
  const systems=id in engineControls?undefined:operateSystems(s,id as SystemAction,step)
  if(systems===s) return s
  const next={...s,...systems}
  if(id==='beacon') next.beacon=step?step==='forward':!s.beacon
  if(id==='parking-brake') next.brake=step?step==='back':!s.brake
  if(id==='mfd-eng'&&systemIndications(s).readable) {
    next.eng=!s.eng
    next.sys=false
  }
  // 先更新操纵件与供气侧，另一侧必须读取本次关断后的管压和电源。
  for(const [j,side] of sides.entries()) {
    const m=next[side]={...next[side]}
    if(id==='eng-start-'+(j+1)) m.grd=startSelector(m,step)
    if(id==='start-'+(j+1)) m.idle=step?step==='back':!m.idle
    if(m.phase==='running'&&!m.idle) {
      m.phase='stopping'
      m.gen=false
    }
  }
  const indications=systemIndications(next)
  for(const [j,side] of sides.entries()) {
    const prev=s[side],m=next[side]
    if(prev.phase==='running') continue
    const n=j===0?1:2
    const air=m.grd&&!!indications.duct?.[j]
    const fuel=next.switches[`fuel-aft-${n}`]||next.switches[`fuel-fwd-${n}`]
    if(prev.phase==='igniting') {
      if(!m.idle||!air||!fuel) {
        m.phase='stopping'
        m.grd=m.gen=false
      } else if(id==='advance') {
        m.phase='running'
        m.grd=false
      }
    } else if(prev.phase==='stopping') {
      if(id==='advance') m.phase='stopped'
    } else if(!air) m.phase='stopped'
    else if(m.idle) {
      m.phase=prev.phase==='ready'&&!prev.idle&&fuel?'igniting':'stopped'
    } else if(prev.phase==='stopped') m.phase='motoring'
    else if(id==='advance') m.phase='ready'
  }
  if(!systemIndications(next).readable) next.eng=next.sys=false
  else if(next.sys) next.eng=false
  return next
}
