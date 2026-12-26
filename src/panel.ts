import { operatePlan } from './flightPlan'
import { canOpenDirect, operateDirect } from './directTo'
import { assign, setup } from 'xstate'
import { actualHeading, pressOption } from './altimeter'
import { cdiData, cycleSource } from './cdi'
import { pressEis } from './eis'
import { operateMfd } from './mfdPages'
import { operateFms } from './pfdNearest'
import { pressKey } from './transponder'
import { readings, advance, initialPanel, operateRadio, setControl, type Command, type Panel, type Start } from './panelState'
export * from './panelState'

export const panel = setup({
  types: { input: {} as Start, context: {} as Panel, events: {} as Command }
}).createMachine({
  context: ({ input }) => initialPanel(input),
  on: {
    EIS: { actions: assign(({context,event}) => pressEis(context,event.screen,event.key)) },
    FMS: { actions: assign(({context,event}) => context.eis[event.screen]!=='home'?{}:
      context.direct[event.screen]?operateDirect(context,event):
      context.plan[event.screen]?operatePlan(context,event):
      event.action==='fpl'?canOpenDirect(context,event.screen)?operatePlan(context,event):{}:
      event.action==='direct'?operateDirect(context,event):
      event.screen==='mfd'?operateMfd(context,event):operateFms(context,event)) },
    PFD: { actions: assign(({context,event}) => {
      if (context.plan.display || context.direct.display || context.eis.display!=='home' || readings(context).pfd!=='on' || context.xpdr.page!=='home') return {}
      return !context.altimeter.menu && event.key===6?cycleSource(context):pressOption(context,event.key)
    }) },
    CRS: { actions: assign(({context,event}) => {
      const {bearing}=cdiData(context)
      return bearing===null?{}:setControl(context,{type:'SET',id:'Course',value:bearing,screen:event.screen})
    }) },
    HDG: { actions: assign(({context,event}) => setControl(context,{type:'SET',id:'Heading',value:actualHeading(context.altimeter),screen:event.screen})) },
    XPDR: { actions: assign(({context,event}) => {
      if (context.plan.display || context.direct.display || context.eis.display!=='home' || context.altimeter.menu || !readings(context).xpdr) return {}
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
