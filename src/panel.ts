import { operateProcedure } from './procedures'
import { guidance, operatePlan } from './flightPlan'
import { canOpenDirect, operateDirect } from './directTo'
import { assign, setup } from 'xstate'
import { trackMode } from './autopilotTrack'
import { disconnect, setGuidance, cancelTracking, pressMode } from './autopilot'
import { actualHeading, altimeterData, pressOption } from './altimeter'
import { cdiData, cycleSource } from './cdi'
import { pressEis } from './eis'
import { operateMfd } from './mfdPages'
import { operateFms } from './pfdNearest'
import { pressKey } from './transponder'
import { readings, advance, initialPanel, operateRadio, setControl, type Command, type FmsInput, type Panel, type Start } from './panelState'
export * from './panelState'

function navigate(p:Panel,input:FmsInput):Partial<Panel> {
  const {screen,action}=input
  if (p.eis[screen]!=='home') return {}
  let change:Partial<Panel>
  if (p.proc[screen]) change=operateProcedure(p,input)
  else if (p.direct[screen]) change=operateDirect(p,input)
  else if (p.plan[screen]) change=operatePlan(p,input)
  else if (action==='proc' || action==='fpl') {
    if (!canOpenDirect(p,screen)) return {}
    change=action==='proc'?operateProcedure(p,input):operatePlan(p,input)
  } else if (action==='direct') return operateDirect(p,input)
  else return screen==='mfd'?operateMfd(p,input):operateFms(p,input)

  // 改动共享计划或引导才撤销另一屏的旧确认。普通浏览和未确认的独立输入保留。
  const plan=change.plan??p.plan,direct=change.direct??p.direct
  const newProcedure=!!p.proc[screen] && plan.approach!==p.plan.approach
  const newLeg=p.plan[screen]?.activate==='confirm' && action==='ent'
  const newDirect=p.direct[screen]?.phase==='activate' && action==='ent' && !direct[screen]
  if (!newProcedure && !newLeg && !newDirect && plan.points===p.plan.points && direct.active===p.direct.active) return change
  if (p.afcs?.track) {
    const previous=guidance(p),next=guidance({...p,plan,direct})
    if (newProcedure || previous.from!==next.from || previous.target!==next.target)
      change.afcs={...cancelTracking(p.afcs),track:{...p.afcs.track,mode:null,path:'before'}}
  }
  const other=screen==='mfd'?'display':'mfd'
  const proc=p.proc[other],w=plan[other],d=direct[other]
  if (proc) change.proc={...change.proc??p.proc,[other]:{...proc,phase:'modified'}}
  if (newProcedure && (w?.activate || w?.entry || w?.remove))
    change.plan={...plan,[other]:{cursor:w.cursor,row:w.row,modified:true}}
  if (newProcedure && d && d.phase!=='preview') change.direct={...direct,[other]:null}
  return change
}

export const panel = setup({
  types: { input: {} as Start, context: {} as Panel, events: {} as Command }
}).createMachine({
  context: ({ input }) => initialPanel(input),
  on: {
    TRACK: { actions: assign(({context,event}) => {
      const {afcs}=context
      if (!afcs?.track || !readings(context).pilotReady) return {}
      const {approach}=context.plan
      if (event.path && !(approach?.active && approach.lpv)) return {}
      const {dots=afcs.track.dots,path=afcs.track.path}=event
      if (dots===afcs.track.dots && path===afcs.track.path) return {}
      return {afcs:trackMode({...context,afcs:{...afcs,track:{...afcs.track,dots,path}}})}
    }) },
    DISC: { actions: assign(({context}) => {
      const {afcs}=context
      return afcs && readings(context).pilotReady?{afcs:disconnect(afcs)}:{}
    }) },
    GUIDANCE: { actions: assign(({context,event}) => {
      const {afcs}=context
      return afcs && readings(context).pilotReady?{afcs:setGuidance(afcs,event.available)}:{}
    }) },
    AFCS: { actions: assign(({context,event}) => {
      const {afcs}=context
      const r=readings(context)
      if (!afcs || !r.pilotReady || event.screen==='mfd' && r.mfd!=='on') return {}
      if (event.key==='NAV' || event.key==='APR') return {afcs:trackMode(context,event.key)}
      return {afcs:pressMode(afcs,event.key,altimeterData(context).indicated)}
    }) },
    EIS: { actions: assign(({context,event}) => pressEis(context,event.screen,event.key)) },
    FMS: { actions: assign(({context,event}) => navigate(context,event)) },
    PFD: { actions: assign(({context,event}) => {
      if (context.proc.display || context.plan.display || context.direct.display || context.eis.display!=='home' || readings(context).pfd!=='on' || context.xpdr.page!=='home') return {}
      if (!context.altimeter.menu && event.key===6) return {...cycleSource(context),afcs:context.afcs && cancelTracking(context.afcs)}
      return pressOption(context,event.key)
    }) },
    CRS: { actions: assign(({context,event}) => {
      const {bearing}=cdiData(context)
      return bearing===null?{}:setControl(context,{type:'SET',id:'Course',value:bearing,screen:event.screen})
    }) },
    HDG: { actions: assign(({context,event}) => setControl(context,{type:'SET',id:'Heading',value:actualHeading(context),screen:event.screen})) },
    XPDR: { actions: assign(({context,event}) => {
      if (context.proc.display || context.plan.display || context.direct.display || context.eis.display!=='home' || context.altimeter.menu || !readings(context).xpdr) return {}
      const xpdr=pressKey(context.xpdr,event.key)
      return xpdr.page!=='home' && context.nearest.list ? {xpdr,nearest:{...context.nearest,list:null}} : {xpdr}
    }) },
    COM: { actions: assign(({context,event}) => operateRadio(context,event)) },
    NAV: { actions: assign(({context,event}) => operateRadio(context,event)) },
    SET: { actions: assign(({context, event}) => setControl(context, event)) },
    RESET: { actions: assign(({event}) => initialPanel(event.input)) },
    RESTORE: { actions: assign(({event}) => ({...event.state,controls:{...event.state.controls,PttL:0,PttR:0}})) },
    TICK: { actions: assign(({context,event}) => advance(context,event.ticks)) },
    RELEASE: { actions: assign(({context,event}) => {
      if (event.id) return {controls:{...context.controls,[event.id]:0}}
      const c = { ...context.controls, PttL:0, PttR:0, Roll: 0, Pitch: 0, Rudder: 0, BrakeL: 0, BrakeR: 0 }
      if (c.Key === 4) c.Key = 3
      if (c.Standby === -1) c.Standby = 0
      return { controls: c, crankTicks: 0 }
    }) }
  }
})
