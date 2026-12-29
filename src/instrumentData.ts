import { guidance } from './flightPlan'
import { flightModes, headingError } from './autopilot'
import { format } from './catalog'
import { altimeterData, bearing } from './altimeter'
import { cdiData } from './cdi'
import { eisAvailable, eisSample, screenKeys } from './eis'
import { mfdPageKeysAvailable } from './mfdPages'
import { mhz, navMHz, lowVoltage, ranges, readings, type Panel } from './panel'

export type Page = 'off' | 'boot' | 'primary' | 'backup' | 'map' | 'startup'

// 副屏自检期间主屏仍需保留发动机数据。手动备份只改变已就绪的显示器。
export function instrumentData(p: Panel, night = false) {
  const c = p.controls
  const r = readings(p, night)
  const { backup, power, audio } = r
  const first=power.com1 && r.pfd==='on', second=power.com2 && r.mfd==='on'
  const pfd: Page = r.pfd !== 'on' ? r.pfd : backup ? 'backup' : 'primary'
  const mfd: Page = r.mfd !== 'on' ? r.mfd : backup ? 'backup' : p.mfdPage.page==='startup'?'startup':'map'
  const { rpm, flow, oil, mainVolts, essentialVolts, amps, standbyAmps } = r
  return {
    path:p.plan.approach?.active && p.plan.approach.lpv && !p.navSource?p.afcs?.track?.path:undefined,
    verticalSpeed:p.afcs?.verticalSpeed ?? 0,
    pitch:p.afcs?.vertical==='PIT' && p.afcs.fd?p.afcs.reference:0,
    commandBank:Math.max(-20,Math.min(20,headingError(p.afcs,c.Heading))),
    modes:pfd==='off' || pfd==='boot'?null:flightModes(p.afcs),ias:p.afcs?.ias ?? 0,tas:p.afcs?.tas ?? 0,
    pfd, mfd, proc:p.proc, plan:p.plan, gps:guidance(p), direct:p.direct, mfdPage:p.mfdPage, nearest:p.nearest, brightness:r.avionics, secondary:power.nav2 && power.com2 && r.mfd === 'on',
    xpdr:r.xpdr, mode:p.xpdr.mode, code:p.xpdr.code, keys:p.altimeter.menu ?? p.xpdr.page, draft:p.xpdr.draft, ident:p.xpdr.ident>0,
    alert:r.pfd!=='on' ? null : lowVoltage(mainVolts) ? 'LOW VOLTS' :
      standbyAmps!==null && standbyAmps<0 ? 'STBY BATT' : null,
    labels:{display:screenKeys(p,'display',r),mfd:screenKeys(p,'mfd',r)},
    eisVisible:r.eis,eisPage:p.eis,engineKey:{display:eisAvailable(p,'display',r),mfd:eisAvailable(p,'mfd',r)},
    mfdPageKeys:mfdPageKeysAvailable(p.mfdPage),
    eis: rpm === null || oil === null || flow === null ? null :
      { rpm, flow, oil, mainVolts, essentialVolts, amps, standbyAmps, ...eisSample(p,r.steady) },
    nav:first?p.nav.vol1Ticks?'VOL '+Math.round(c.NAVVolume*100)+'%':navMHz(c.NAV):'',
    navActive:first?navMHz(p.nav.active1):'',
    nav2:second?p.nav.vol2Ticks?'VOL '+Math.round(p.nav.volume2*100)+'%':navMHz(p.nav.standby2):'',
    nav2Active:second?navMHz(p.nav.active2):'',
    navTuning:(p.nav.selected===1?first:second)?p.nav.selected:null,navSource:p.navSource,cdi:cdiData(p,r),
    id1:first && p.nav.id1,id2:second && p.nav.id2,station1:r.nav1.station,station2:r.nav2.station,
    comActive:first?mhz(p.com.active1):'', com:first?p.com.vol1Ticks?'VOL '+Math.round(c.COMVolume*100)+'%':mhz(c.COM):'',
    com2Active:second?mhz(p.com.active2):'', com2:second?p.com.vol2Ticks?'VOL '+Math.round(p.com.volume2*100)+'%':mhz(p.com.standby2):'',
    tuning:(p.com.selected===1?first:second)?p.com.selected:null, mic:audio.mic,
    signal1:audio.tx===1?'TX':audio.rx1?'RX':'',signal2:audio.tx===2?'TX':audio.rx2?'RX':'',
    heading:bearing(c.Heading), course:format('Course',c.Course), range:ranges[c.Range],
    altitude:c.Altitude, ...altimeterData(p)
  }
}
