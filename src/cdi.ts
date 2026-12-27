import { guidance } from './flightPlan'
import { readings, type Panel } from './panelState'

export const cdiCases={
  cdi:{radio:1,station:'LAB',frequency:11395,initial:350,turn:354},
  'cdi-alt':{radio:2,station:'EDU',frequency:11225,initial:10,turn:6}
} as const
export type CdiScene=keyof typeof cdiCases
export function isCdiScene(scene:string):scene is CdiScene {
  return scene==='cdi' || scene==='cdi-alt'
}

export const sources=['GPS','VOR1','VOR2'] as const
export function cycleSource(p:Panel):Partial<Panel> {
  const navSource=p.navSource===0?1:p.navSource===1?2:0
  return {navSource,nav:navSource?{...p.nav,selected:navSource}:p.nav}
}

// 固定机位到两个虚构台的方位。取航道右侧为正，背台时折回倒数航道，正侧方不判向背。
const bearings={LAB:358,EDU:2}
export function cdiData(p:Panel,r=readings(p)) {
  const n=p.navSource,source=sources[n]
  const station=n===1?r.nav1.station:n===2?r.nav2.station:''
  if (!station) {
    const ready=(n===2?r.mfd:r.pfd)==='on'
    if (!n && ready && guidance(p).target) {
      const track=p.afcs?.track
      const feedback=track?track.dots===null?'NO SIG':'R '+track.dots.toFixed(1)+' DOT':
        p.direct.active?'D→ '+p.direct.active.id:'→ '+guidance(p).target!.id
      return {source,station,bearing:null,direction:null,deviation:track?.dots ?? null,feedback}
    }
    return {source,station,bearing:null,direction:null,deviation:null,feedback:!ready?'OFF':n?'NO SIG':'NO LEG'}
  }
  const bearing=bearings[station]
  const angle=(bearing-p.controls.Course+540)%360-180
  const direction=Math.abs(angle)===90?null:Math.abs(angle)<90?'TO':'FROM'
  const deviation=direction==='FROM'?Math.sign(angle)*180-angle:angle
  const feedback=(direction?direction+' ':'')+(deviation===0?'CTR':deviation>0?'R':'L')+(Math.abs(deviation)>10?' MAX':'')
  return {source,station,bearing,direction,deviation,feedback}
}

// 与 HSI 右侧的实际绘制窗口共用坐标。备份模式要给左侧发动机栏腾出空间。
export const cdiX=(backup:boolean)=>backup?768:704
export const cdiWindows=[
  {row:18,y:582,label:'导航源'},
  {row:19,y:616,label:'航道偏差'}
]
