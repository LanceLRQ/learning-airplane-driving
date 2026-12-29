import { previewApproach, procedureMenu, procChoice } from './procedures'
import { canActivate, legLabel } from './activeLeg'
import { firstPlanRow, guidance, planRowLabel, planRows, planY } from './flightPlan'
import { fields, fieldLabels, matchLabel, waypoints } from './waypoint'
import { useLayoutEffect, useMemo } from 'react'
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace, type Mesh } from 'three'
import { altimeterData, bearing, headingWindows } from './altimeter'
import { cancelLabel, canDirect, directBearing } from './directTo'
import { cdiData, cdiWindows, cdiX } from './cdi'
import { eisAvailable, eisSample, screenKeys } from './eis'
import { format } from './catalog'
import { airports } from './pfdNearest'
import { destinations, mfdMenu, mfdPageKeysAvailable } from './mfdPages'
import { flightModes, headingError, modeText, visibleModes, modeCenter, modeY } from './autopilot'
import { drawMap } from './Mfd'
import { useCockpitDisplay } from './CockpitDisplay'
import { mhz, navMHz, lowVoltage, oilBand, ranges, readings, type Panel } from './panel'

type Page = 'off' | 'boot' | 'primary' | 'backup' | 'map' | 'startup'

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

type Data = ReturnType<typeof instrumentData>
type EIS = NonNullable<Data['eis']>
const white = '#f4f7fa', black = '#05080d', grey = '#a0b1c1'
const cyan = '#5de7ff', green = '#52f882', yellow = '#ffdc35', magenta = '#ff60f6', red = '#ff4545'
const degree = Math.PI / 180
const strip = 192

function brushes(g: CanvasRenderingContext2D) {
  g.textAlign = 'center'
  g.textBaseline = 'middle'

  function label(text: string, x: number, y: number, size: number, color = white) {
    g.font = `bold ${size}px Arial, "PingFang SC", "Microsoft YaHei", sans-serif`
    g.fillStyle = color
    g.fillText(text, x, y)
  }
  function box(x: number, y: number, w: number, h: number, color = black) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function line(x: number, y: number, endX: number, endY: number, width = 3, color = white) {
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(endX, endY)
    g.lineWidth = width
    g.strokeStyle = color
    g.stroke()
  }
  function shape(color: string, points: number[], border?: string) {
    g.beginPath()
    g.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
    g.closePath()
    g.fillStyle = color
    g.fill()
    if (border) {
      g.lineWidth = 3
      g.strokeStyle = border
      g.stroke()
    }
  }

  return { label, box, line, shape }
}

function frame(g: CanvasRenderingContext2D, page: Page, d: Data, main:boolean) {
  const {nav,secondary,com,comActive,com2,com2Active,tuning,mic}=d
  const { box, label, line } = brushes(g)
  if (page === 'off' || page === 'boot') {
    box(0, 0, 1024, 768, '#040505')
    if (page === 'off') return
    label('C172S    NAV III', 512, 309, 44)
    line(294, 359, 730, 359, 2, grey)
    label('SYSTEM SELF TEST', 512, 406, 26, cyan)
    label('SIM', 512, 581, 20, yellow)
    return
  }
  // NAV 待用频率在左，COM 待用频率在右。青框和箭头随调谐行移动，绿色分别表示导航源、发话台。
  box(0, 0, 1024, 72)
  for (const [i, y] of [20, 52].entries()) {
    label('NAV' + (i+1), 38, y, 19, grey)
    label('COM' + (i+1), 982, y, 19, grey)
    if (i && !secondary) {
      for (const x of [76, 704]) {
        line(x, 41, x+218, 63, 3, red)
        line(x, 63, x+218, 41, 3, red)
      }
      continue
    }
    const selected=d.navTuning===i+1
    const standby=i?d.nav2:nav
    label(standby,121,y,standby.startsWith('VOL')?18:25,selected?white:grey)
    label(i?d.nav2Active:d.navActive,251,y,25,i+1===d.navSource?green:white)
    label(i?d.station2:d.station1,326,y,21)
    if (i?d.id2:d.id1) label('ID',186,y,19)
    else if (selected) label('↔',186,y,23,cyan)
    if (selected) {
      g.lineWidth=2
      g.strokeStyle=cyan
      g.strokeRect(74,y-15,94,29)
    }
    label(i ? com2Active : comActive, 763, y, 25, i+1===mic ? green : white)
    const comStandby=i?com2:com
    label(comStandby,895,y,comStandby.startsWith('VOL')?18:25,tuning===i+1?white:grey)
    const signal=i?d.signal2:d.signal1
    if (signal) label(signal,827,y,18)
    if (tuning===i+1) {
      if (!signal) label('↔',827,y,23,cyan)
      g.lineWidth=2
      g.strokeStyle=cyan
      g.strokeRect(842,y-15,106,29)
    }
  }
  for (const x of [355,700]) line(x,5,x,66,2,grey)
  const {target:active,from}=d.gps
  if (main || active || d.proc.mfd || d.direct.mfd || d.plan.mfd) {
    const a=d.plan.approach
    if (a) label(a.name+(a.active?' · ACT':' · LD'),436,18,17,yellow)
    else label('SIM',389,18,17,yellow)
    label(d.gps.label,436,48,from?19:d.plan.approach?.active?23:28,magenta)
    label('DIS',553,19,18,grey)
    label(active?active.nm+' NM':'– –',553,48,22,magenta)
    label('BRG',650,19,18,grey)
    label(active && active.nm!=='0.0'?bearing(directBearing(active)):'– – –°',650,48,23,magenta)
  } else {
    label('SIM',384,37,19,yellow)
    label('GS',440,19,18,grey)
    label(d.tas+' KT',440,48,22)
    label('DTK',537,19,18,grey)
    label('– – –°',537,48,22,magenta)
    label('TRK',640,19,18,grey)
    label(d.tas?bearing(d.actualHeading):'– – –°',640,48,22,magenta)
  }

  const m=d.mfdPage
  const screen=main?'display':'mfd'
  const menu=d.eisPage[screen]
  const keys=d.labels[screen]
  box(0, 720, 1024, 48)
  line(0, 721, 1024, 721, 2, grey)
  keys.forEach((key, i) => {
    const x = i * 1024 / keys.length
    if (i) line(x, 721, x, 768, 2, grey)
    const engineKey=menu!=='home' || key==='Engine'
    const enabled=key==='ACT Leg'?!d.mfdPage.menuOnlyLeg && d.plan.mfd && canActivate(d.plan,d.plan.mfd):engineKey?d.engineKey[screen]:!main && d.mfdPageKeys && (key==='FREQ' || key==='APT' || key==='Detail') || main && (key==='CDI' || key==='NRST' || key==='PFD Opt' || (d.keys==='units' || d.keys==='options') && !!key && key!=='Alerts') || main && d.xpdr && (key==='XPDR' || key==='Code' || key==='Back' || key==='Ident' && d.mode!=='STBY' && d.keys!=='code' ||
      d.keys==='mode' && ['STBY','ON','ALT'].includes(key) || d.keys==='code' && (i<8 || key==='BKSP'))
    if (key==='NRST' && main && d.nearest.list) box(x+2,723,81,43,'#265a6c')
    if (!main && enabled && key===m.cursor?.toUpperCase()) box(x+2,723,81,43,'#265a6c')
    if (main && (key==='PFD Opt' || key==='ALT Units' || key==='STD Baro')) {
      const [top,bottom]=key.split(' ')
      label(top,x+43,735,20)
      label(bottom,x+43,756,20)
    } else if (key==='ACT Leg') label(key,x+43,745,18,enabled?white:grey)
    else if (key==='Detail') {
      label('Detail',x+43,735,19,enabled?white:grey)
      label(m.detail?'-'+m.detail:'All',x+43,756,20,enabled?cyan:grey)
    } else label(key, x + 43, 745, enabled?22:18, enabled?white:grey)
    if (enabled && (key===d.mode || key===d.unit || menu!=='home' && key.toLowerCase()===menu)) line(x+22,762,x+64,762,4,green)
  })
}

function engine(g: CanvasRenderingContext2D, e: EIS, system:boolean) {
  const { label, box, line, shape } = brushes(g)
  box(0, 72, strip, 648)
  line(strip-1, 72, strip-1, 720, 2, grey)

  // 地面停机位使用海平面绿色弧段。指针跟随原始转速，数显按十位取整。
  g.save()
  g.translate(96, 170)
  const angle = (rpm: number) => (rpm/3000 - .5) * 230 * degree
  function arc(from: number, to: number, color: string) {
    g.beginPath()
    g.arc(0, 0, 70, angle(from)-Math.PI/2, angle(to)-Math.PI/2)
    g.lineWidth = 8
    g.strokeStyle = color
    g.stroke()
  }
  arc(0, 3000, white)
  arc(2100, 2500, green)
  arc(2700, 3000, red)
  for (let i = 0; i <= 30; i++) {
    const a = angle(i*100)
    g.save()
    g.rotate(a)
    line(0, -66, 0, i % 5 ? -60 : -55, i % 5 ? 2 : 3)
    g.restore()
    if (i % 5 === 0) label(String(i), 82 * Math.sin(a), -82 * Math.cos(a), 15)
  }
  label('RPM ×100', 0, 23, 15, grey)
  g.rotate(angle(e.rpm))
  shape(white, [-5, 6, 0, -64, 5, 6], black)
  g.restore()
  label(String(Math.round(e.rpm/10)*10), 96, 222, 40)

  function gauge(y: number, kind: 'flow' | 'oil') {
    const fuel = kind === 'flow', value = e[kind], max = fuel ? 20 : 120
    const color = !fuel && (value <= oilBand.low || value >= oilBand.high) ? red : white
    label(fuel ? 'FFLOW GPH' : 'OIL PRES PSI', 68, y, 18, color)
    label(value.toFixed(fuel ? 1 : 0), 154, y, 24, color)
    const x = (n: number) => 18 + n/max*156
    box(18, y+26, 156, 7, white)
    if (fuel) box(18, y+26, x(12)-18, 7, green)
    else {
      box(18, y+26, x(oilBand.low)-18, 7, red)
      box(x(oilBand.from), y+26, x(oilBand.to)-x(oilBand.from), 7, green)
      box(x(oilBand.high), y+26, 174-x(oilBand.high), 7, red)
    }
    for (let i = 0; i <= max; i += fuel ? 2 : 20) {
      line(x(i), y+33, x(i), y+40, 2)
      if (i % 10 === 0) label(String(i), x(i), y+51, 14, grey)
    }
    shape(color, [x(value)-8, y+14, x(value)+8, y+14, x(value), y+25])
  }
  const field=(name:string,y:number,n:number|null,decimals=0,color=white)=>{
    label(name,62,y,18,color)
    label(n===null?'—':n.toFixed(decimals),151,y,22,n===null?grey:color)
  }
  if (system) {
    field('Oil PSI',267,e.oil,0,e.oil<=oilBand.low || e.oil>=oilBand.high?red:white)
    field('Oil °F',300,e.oilTemp)
    label('Fuel Calc',96,331,19,grey)
    field('FFLOW GPH',362,e.flow,1)
    field('GAL Used',396,e.used,1)
    field('GAL REM',430,e.remaining)
  } else {
    gauge(262, 'flow')
    gauge(341, 'oil')
    field('OIL TEMP °F',418,e.oilTemp)
    field('EGT °F',442,e.egt)
    field('VAC',463,null,0,grey)
    field('ENG HRS',532,e.hours,1)
  }
  label('FUEL QTY GAL',96,480,16,grey)
  label('L  '+(e.left??'—'),48,499,21)
  label('R  '+(e.right??'—'),144,499,21)
  line(96,490,96,508,1,grey)
  line(12,513,180,513,2,grey)
  for (const [i,qty] of [e.left,e.right].entries()) {
    if (qty===null) continue
    const x=12+168*qty/26.5
    shape(white,[x-4,i?520:506,x+4,i?520:506,x,513])
  }
  line(11, 553, 28, 553, 2, grey)
  line(164, 553, 181, 553, 2, grey)
  label('ELECTRICAL', 96, 553, 16, grey)
  for (const [i, pair] of [[e.mainVolts,e.essentialVolts],[e.amps,e.standbyAmps]].entries()) {
    const y = 572 + i*76
    label('M', 39, y, 20)
    label(i ? 'BATT' : 'BUS', 96, y, 19)
    label(i ? 'S' : 'E', 152, y, 20)
    const low = !i && pair.some(lowVoltage)
    label(i ? 'AMPS' : 'VOLTS', 96, y+36, 15, low ? red : grey)
    pair.forEach((n, j) => {
      const value = n === null ? '—' : i ? (n > 0 ? '+' : '') + n : n.toFixed(1)
      label(value, j ? 156 : 36, y+36, 24, !i && lowVoltage(n) ? red : i && n!==null && n<0 ? yellow : white)
    })
  }
}

function flight(g: CanvasRenderingContext2D, left: number, d: Data, c: Panel['controls']) {
  const { label, box, line, shape } = brushes(g)
  const center = modeCenter(!!left)
  // 姿态指引。以飞机符号中心为原点绘制滚转与俯仰刻度。
  const horizon = g.createLinearGradient(0, 72, 0, 719)
  horizon.addColorStop(0, '#1051aa')
  horizon.addColorStop(.35, '#3298ea')
  horizon.addColorStop(.36, '#a76e3f')
  horizon.addColorStop(1, '#694020')
  g.fillStyle = horizon
  g.fillRect(left, 72, 1024-left, 648)
  line(left, 300, 1024, 300, 4)
  g.save()
  g.translate(center, 300)
  g.save()
  if (d.modes) g.scale(.81,.81)
  for (const angle of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) {
    g.save()
    g.rotate(angle * degree)
    line(0, -190, 0, angle % 30 ? -204 : -216, 4)
    g.restore()
  }
  shape(white, [-12, -210, 12, -210, 0, -190])
  shape(white, [-11, -169, 11, -169, 0, -187])
  box(-14, -164, 28, 7, white)
  g.restore()
  for (let i = -6; i <= 6; i++) {
    if (i === 0) continue
    const w = i % 2 ? 15 : i % 4 ? 34 : 70
    line(-w, i * 20, w, i * 20)
    if (i % 4 === 0) {
      label('10', -93, i * 20, 24)
      label('10', 93, i * 20, 24)
    }
  }
  for (const side of [-1, 1]) {
    g.save()
    g.scale(side, 1)
    if (d.modes?.vertical) {
      g.save()
      g.translate(0,-d.pitch*4)
      g.rotate(side*d.commandBank*degree)
      shape(magenta,[0,-10,92,25,92,13,0,-22],black)
      g.restore()
    }
    shape(yellow, [0, 0, 71, 27, 57, 8, 0, -8], black)
    shape(yellow, [94, -6, 186, -6, 186, 6, 115, 6], black)
    g.restore()
  }
  g.restore()

  if (d.modes) {
    const cells=visibleModes(d.modes)
    const last=cells[cells.length-1]
    const left=cells[0].x-cells[0].width/2
    box(center+left,74,last.x+last.width/2-left,42)
    for (const cell of cells) {
      const x=center+cell.x
      if (cell.field==='ap' || cell.field==='vertical') line(x-cell.width/2,77,x-cell.width/2,113,2,grey)
      if (cell.field==='ap' && d.modes.warning) {
        const color=d.modes.warning
        if (color!=='dark') label('AP',x,modeY,29,color==='red'?red:color==='white'?white:'#ffb32c')
        continue
      }
      const text=modeText(d.modes,cell.field)
      label(text,x,modeY,cell.width===62?20:cell.width===144?19:text.length>4?24:29,cell.field==='armed' || cell.field==='lateralArmed'?white:green)
    }
  }

  // 左右读数带与垂直速度刻度。
  box(left+18, 135, 120, 312, '#14283fa8')
  box(828, 135, 130, 312, '#14283fa8')
  box(left+18, 94, 120, 41)
  box(828, 94, 130, 41)
  const airspeed=d.modes?.vertical==='FLC'?d.modes.reference:null
  label(airspeed===null?'KIAS':airspeed+' KT', left+78, 116, 26, cyan)
  label(d.altitude + ' FT', 893, 116, 24, cyan)
  for (let speed=Math.max(5,Math.ceil((d.ias-30)/5)*5);speed<=d.ias+30;speed+=5) {
    const y=300-(speed-d.ias)*4.8
    line(left + (speed%10 ? 124 : 112), y, left+138, y)
    if (speed%10===0 && y<=432) label(String(speed),left+70,y,30)
  }
  for (let ft=Math.ceil((d.indicated-280)/20)*20; ft<=d.indicated+300; ft+=20) {
    const y=300+(d.indicated-ft)/2
    line(828,y,ft%100?840:850,y)
    if (ft%100===0 && Math.abs(y-300)>=48 && y<=432) label(String(ft),902,y,30)
  }
  shape(black, [left+13, 267, left+114, 267, left+138, 300, left+114, 333, left+13, 333], white)
  shape(black, [823, 300, 847, 267, 960, 267, 960, 333, 847, 333], white)
  label(String(d.ias),left+71,303,52)
  const feet=String(d.indicated)
  label(feet,902,303,Math.min(48,178/feet.length))
  const bug=Math.max(147,Math.min(435,300+(d.indicated-d.altitude)/2))
  shape(cyan,[816,bug-12,831,bug-12,831,bug-6,824,bug,831,bug+6,831,bug+12,816,bug+12],black)
  box(963, 154, 61, 292, '#14283fa8')
  for (let i = -4; i <= 4; i++) {
    line(963, 300 + i * 32, i % 2 ? 973 : 981, 300 + i * 32)
    if (i % 2 === 0) label(String(Math.abs(i / 2)), 1000, 301 + i * 32, 22)
  }
  const vsi=300-d.verticalSpeed*.064
  shape(white,[961,vsi,983,vsi-13,983,vsi+13])
  if (d.modes?.vertical==='VS') {
    const rate=d.modes.reference!,y=300-rate*.064
    box(959,94,65,41)
    label((rate>0?'+':'')+rate,991,116,20,cyan)
    shape(cyan,[1023,y-9,1007,y,1023,y+9],black)
  }
  if (airspeed!==null) {
    const y=Math.max(147,Math.min(435,300+(d.ias-airspeed)*4.8))
    shape(cyan,[left+151,y-10,left+136,y,left+151,y+10],black)
  }
  box(left+18, 447, 120, 38)
  box(828, 447, 130, 38)
  label('TAS '+d.tas+' KT',left+78,467,d.tas?19:24)
  label(d.standard?'STD BARO':d.baro+' '+d.unit,893,467,25,cyan)

  // 航道和偏差杆随罗盘转动，GPS 无活动航段时不绘制航道。
  g.save()
  g.translate(center, 585)
  g.beginPath()
  g.arc(0, 0, 128, 0, 2 * Math.PI)
  g.fillStyle = '#11161ee0'
  g.fill()
  g.lineWidth = 2
  g.strokeStyle = grey
  g.stroke()
  for (let i = 0; i < 72; i++) {
    g.save()
    g.rotate((i*5-d.actualHeading)*degree)
    line(0, -127, 0, i % 2 ? -119 : -110, i % 2 ? 2 : 4)
    if (i % 6 === 0) label(i % 18 ? String(i / 2) : 'NESW'[i / 18], 0, -92, 24)
    g.restore()
  }
  g.save()
  g.rotate((c.Heading-d.actualHeading)*degree)
  shape(cyan, [-19, -132, 19, -132, 19, -115, 0, -124, -19, -115])
  g.restore()
  const {source,deviation,direction,feedback}=d.cdi
  if (!d.navSource && d.gps.course!==null && deviation===null && feedback!=='NO SIG') {
    g.save()
    g.rotate((d.gps.course-d.actualHeading)*degree)
    shape(magenta,[0,-78,15,-53,-15,-53])
    line(0,-53,0,77,6,magenta)
    g.restore()
  }
  if (d.navSource || deviation!==null) {
    g.save()
    const ink=d.navSource?green:magenta
    g.rotate(((d.navSource?c.Course:d.gps.course!)-d.actualHeading)*degree)
    const double=d.navSource===2
    shape(ink,[0,-78,15,-53,-15,-53])
    for (const x of double?[-5,5]:[0]) {
      line(x,-53,x,-39,double?4:7,ink)
      line(x,39,x,77,double?4:7,ink)
    }
    for (const x of [-60,-30,30,60]) box(x-3,-3,6,6,white)
    if (deviation!==null) {
      const x=Math.max(-60,Math.min(60,deviation*(d.navSource?6:30)))
      line(x,-37,x,37,8,black)
      line(x,-37,x,37,5,ink)
      if (direction) {
        const sign=direction==='TO'?-1:1
        shape(green,[15,33*sign,8,19*sign,22,19*sign],black)
      }
    }
    g.restore()
  }
  line(0, -25, 0, 27, 5)
  line(-34, -4, 34, -4, 5)
  line(-15, 27, 15, 27, 5)
  g.restore()
  const [selected,current]=headingWindows
  box(center-current.width/2, 415, current.width, current.height)
  label(bearing(d.actualHeading), center, current.y, 34)
  box(center+selected.x-83, 523, selected.width, selected.height)
  label('HDG  ' + d.heading, center+selected.x, selected.y, 26, cyan)
  box(center+160, 523, 173, 38)
  const color=d.navSource?green:magenta
  label('CRS  ' + (d.navSource?d.course:d.gps.course!==null?bearing(d.gps.course):'---°'),center+246,544,26,color)
  const x=cdiX(!!left)
  box(x-61,565,122,68)
  label(source,x,cdiWindows[0].y,26,color)
  label(feedback,x,cdiWindows[1].y,feedback.length>7?18:24,deviation===null && d.navSource?yellow:color)
  if (d.path) {
    box(750,196,60,208)
    label('GP',780,217,23,magenta)
    if (d.path==='before' || d.path==='invalid' || feedback==='NO SIG') label('– –',780,300,24,yellow)
    else {
      for (const y of [244,272,328,356]) box(777,y-3,6,6,white)
      line(756,300,804,300)
      const y=d.path==='above'?258:300
      shape(magenta,[780,y-13,790,y,780,y+13,770,y],black)
    }
    if (d.path==='susp') label('SUSP',780,382,18,yellow)
  }
  if (d.alert) {
    box(832,575,184,39,black)
    label(d.alert,924,596,24,d.alert==='LOW VOLTS' ? red : yellow)
  }
  box(left, 669, 179, 43)
  box(775, 669, 249, 43)
  label('OAT   — °C', left+90, 692, 24)
  label(d.xpdr ? 'XPDR   '+d.code+'   '+d.mode : 'XPDR    —', 900, 692, 24)
  if (d.xpdr && (d.ident || d.keys==='code')) {
    box(775,634,249,35)
    if (d.ident) label('IDENT',823,649,21,cyan)
    if (d.keys==='code') label('Code '+d.draft.padEnd(4,'_'),947,649,23,cyan)
  }
}

function nearestWindow(g:CanvasRenderingContext2D,nearest:Panel['nearest']) {
  const {list}=nearest
  if (!list) return
  const {box,label,line}=brushes(g)
  const {cursor,cell,info}=list
  const rows=airports(nearest)
  const selected=rows[Math.floor(cell/2)]
  box(613,384,404,240,grey)
  box(616,387,398,234)
  box(618,389,394,44,'#213449')
  label(info?'AIRPORT INFORMATION':'NEAREST AIRPORTS',815,412,26)
  if (info) {
    label(selected.id,711,475,31,cyan)
    label(selected.nm+' NM',900,475,26)
    label('COM   '+mhz(selected.frequency),815,524,28)
    if (cursor) box(756,561,118,42,cyan)
    label('BACK',815,583,25,cursor?black:white)
    return
  }
  label('APT',686,459,21,grey)
  label('NM',790,459,21,grey)
  label('COM',920,459,21,grey)
  line(626,477,1004,477,2,grey)
  rows.forEach(({id,nm,frequency},i)=>{
    const y=502+i*46
    const idFocus=cursor && cell===2*i, comFocus=cursor && cell===2*i+1
    if (idFocus) box(631,y-19,110,38,cyan)
    if (comFocus) box(846,y-19,148,38,cyan)
    label(id,686,y,28,idFocus?black:cyan)
    label(nm,790,y,25)
    label(mhz(frequency),920,y,30,comFocus?black:cyan)
  })
}

function navigationWindow(g:CanvasRenderingContext2D,d:Data,screen:'display'|'mfd') {
  const procedure=d.proc[screen],a=d.plan.approach
  if (procedure) {
    const {box,label,line}=brushes(g)
    const {phase,menu}=procedure
    const selected=previewApproach(procedure)
    const option=(name:string,y:number,on:boolean,enabled=true,x=830,width=340)=>{
      if (on) box(x-width/2,y-20,width,40,cyan)
      label(name,x,y,25,on?black:enabled?white:grey)
    }
    box(638,118,383,562,grey)
    box(641,121,377,556)
    box(644,124,371,44,'#213449')
    if (phase==='modified') {
      label('Procedures',830,146,26,cyan)
      label('Flight Plan Modified',830,305,27)
      label('By Other User',830,349,24)
      label('ENT   OK',830,420,26,cyan)
    } else if (phase==='menu') {
      label('Procedures',830,146,26,cyan)
      procedureMenu.forEach((name,i)=>option(name,209+i*54,menu===i,i===1 || i===0 && !!a))
      label(menu===2?'Arrival · 进场   航路至目的地区域':menu===3?'Departure · 离场   起飞接入航路':'Approach · 进近   引向跑道',830,433,20,yellow)
      line(655,462,1004,462,2,grey)
      label('Loaded Approach',830,498,22,grey)
      label(a?a.airport.id+'   '+a.name+'   '+a.transition.id:'– –',830,543,25,cyan)
      label(menu>1?'仅辨认   ·   FMS 换行':'ENT   Select     CLR   Close',830,635,22)
    } else {
      label('PROC – Approach Loading',830,146,25,cyan)
      const fields=[['Airport',selected.airport.id],['Approach',selected.name],['Transition',selected.transition.id],['Minimums','OFF']]
      fields.forEach(([field,value],i)=>{
        const y=209+i*60
        label(field,726,y,21,grey)
        option(value,y,phase===field.toLowerCase(),true,912,171)
      })
      line(655,432,1004,432,2,grey)
      label('PREVIEW   ·   SIM ONLY',830,461,22,yellow)
      label([selected.transition,selected.final,selected.airport].map(p=>p.id).join(' → '),830,507,24)
      option('Load?',571,phase==='load' && !a?.active,procChoice(procedure) && !a?.active,743,141)
      option('Activate?',571,phase==='activate',procChoice(procedure),914,164)
      label(a?.active?'Active APR   ·   Activate only':'ENT   Select     CLR   Close',830,635,22,grey)
    }
    return
  }
  const w=d.plan[screen]
  if (w) {
    const {box,label,line,shape}=brushes(g)
    const points=planRows(d.plan),start=d.plan.points.length+1
    const first=firstPlanRow(w),right=screen==='mfd'
    if (right && !a) label('FPL – Active Flight Plan',415,89,24,cyan)
    box(638,122,383,496,grey)
    box(641,125,377,490)
    box(644,128,371,44,'#213449')
    label(right?'Active Flight Plan':'Flight Plan',830,150,26,cyan)
    label('WPT',770,193,21,grey)
    label('LEG NM',938,193,21,grey)
    line(654,209,1002,209,2,grey)
    for (let i=0;i<6 && i+first<points.length;i++) {
      const index=i+first,point=points[index],prev=points[index-1],y=planY(i)
      const selected=w.cursor && w.row===index,program=!!a && index>=start
      const active=index===d.gps.leg || a?.active && index===start+Number(d.gps.faf)
      if (active) {
        if (!program) line(662,y-48,662,y,4,magenta)
        line(662,y,684,y,4,magenta)
        shape(magenta,[691,y,677,y-9,677,y+9])
      }
      if (selected) {
        if (!program) shape(cyan,[697,y-25,711,y-25,704,y-15])
        box(709,y-20,122,41,cyan)
      }
      label(point?.id??'_____ ',770,y,28,selected?black:active?magenta:cyan)
      const nm=prev && point?Math.hypot(point.x-prev.x,point.y-prev.y).toFixed(1):'– –'
      if (program) label(planRowLabel(d.plan,index),938,y,22,active?magenta:cyan)
      else label(!point && a?'ADD WPT':nm,938,y,!point && a?21:26,active?magenta:white)
    }
    line(654,540,1002,540,2,grey)
    const position=w.cursor?'CRSR   '+(w.row+1)+' / '+points.length:'CRSR OFF'
    if (a) {
      label(a.airport.id+'   '+a.name+'   '+(a.active?'ACTIVE':'LOADED'),830,564,22,a.active?magenta:cyan)
      label(w.row>=start?'APR · READ ONLY':position,830,597,19,grey)
    } else label(position,830,577,24,grey)
    if (w.activate) {
      const menu=w.activate==='menu',cancel=w.activate==='cancel'
      box(544,270,464,194,grey)
      box(547,273,458,188)
      label(menu?'Page Menu':legLabel(d.plan,w.row),776,311,28)
      box(menu?632:cancel?810:588,341,menu?288:180,42,cyan)
      if (menu) label('Activate Leg',776,362,28,black)
      else {
        label('Activate?',678,362,27,cancel?white:black)
        label('Cancel',900,362,27,cancel?black:white)
      }
      label('ENT   Select       CLR   Cancel',776,427,23,grey)
    }
    if (w.remove || w.modified) {
      box(538,291,472,163,grey)
      box(541,294,466,157)
      label(w.modified?'Flight Plan Modified':'Remove '+d.plan.points[w.row].id+'?',774,332,29)
      label(w.modified?'By Other User':'ENT   OK       CLR   Cancel',774,385,25,cyan)
      if (w.modified) label('ENT   OK',774,423,23)
    }
  }
  const draft=w?.entry?{...w.entry,phase:'preview' as const}:d.direct[screen]
  if (!draft) return
  const {box,label}=brushes(g)
  const {target,phase,menu,cursor,field,slot,text}=draft
  const cancel=phase==='cancel'
  const point=cancel?d.direct.active:target
  box(470,202,536,402,grey)
  box(473,205,530,396)
  box(475,207,526,47,'#213449')
  label(cancel?'Page Menu':menu!==null?'SELECT WAYPOINT':w?'WAYPOINT INFORMATION':'DIRECT-TO',738,231,28)
  if (menu!==null) {
    const first=Math.min(Math.max(0,menu-2),waypoints.length-6)
    waypoints.slice(first,first+6).forEach((w,i)=>{
      const y=284+44*i,selected=cursor && menu===first+i
      if (selected) box(490,y-20,496,40,cyan)
      label(w.id,572,y,28,selected?black:cyan)
      label(w.facility,741,y,24,selected?black:white)
      label(w.nm+' NM',895,y,25,selected?black:white)
    })
    label(cursor?'FMS   '+(menu+1)+' / '+waypoints.length+'       CLR   Back':'CRSR OFF',738,563,24,grey)
    return
  }
  fields.forEach((key,i)=>{
    const y=288+47*i,selected=phase==='preview' && field===i && cursor
    label(fieldLabels[i],584,y,24,selected?cyan:grey)
    if (selected && text) {
      const x=766
      box(x+slot*30-15,y-21,30,42,cyan)
      for (let n=0;n<5;n++) label(text[n]?.trim()||'_',x+n*30,y,32,n===slot?black:cyan)
    } else {
      if (selected) box(732,y-21,188,42,cyan)
      label((!cancel && field===i && text) || point?.[key] || '—',826,y,30,selected?black:cyan)
    }
  })
  if (point) {
    label('DIS   '+point.nm+' NM',608,440,26)
    label('BRG   '+(point.nm==='0.0'?'---°':bearing(directBearing(point))),864,440,26)
  } else {
    const match=matchLabel(draft)
    label(match||'Select Waypoint',738,440,26,match==='NO MATCH'?yellow:grey)
  }
  if (phase!=='preview') box(504,474,468,50,cyan)
  label(cancel?cancelLabel:!cursor?'CRSR OFF':!point?'':w?'Insert '+point.id:point.nm==='0.0'?'Present Position':'Activate?',738,500,29,phase==='preview'?grey:black)
  const selectable=cursor && (cancel || !!point && (!!w || canDirect(point)))
  const match=phase==='preview' && point && matchLabel(draft)
  label(!selectable?(cursor?'FMS   Edit':'PUSH CRSR')+'       CLR   Close':
    match?'FMS    '+match+'      ENT   Select':'ENT    Select         CLR    Close',738,562,23,grey)
}

function rightPage(g:CanvasRenderingContext2D,d:Data) {
  const {box,label,line}=brushes(g)
  const m=d.mfdPage
  const selected=airports(d.nearest)[m.airport]
  if (m.page==='startup') {
    box(strip,72,1024-strip,648)
    label('C172S   NAV III',608,204,47)
    label('SIMULATION ONLY',608,274,32,yellow)
    line(335,326,881,326,2,grey)
    label('Navigation Data',608,377,27)
    label('SIM A / B / C    •    TRAINING',608,428,24,cyan)
    label('Press ENT to continue',608,614,34)
    return
  }
  drawMap(g,strip,d.range,m,d.actualHeading,d.gps,d.plan,d.proc.mfd)
  if (d.plan.mfd || d.proc.mfd || m.page!=='map') box(638,72,386,648,'#101921')
  if (d.plan.mfd || d.proc.mfd) return
  const option=(title:string,x:number,y:number,width:number,active:boolean)=>{
    if (active) box(x-width/2,y-21,width,42,cyan)
    label(title,x,y,26,active?black:white)
  }
  if (m.page!=='map') {
    const apt=m.page==='airports'
    box(strip,72,1024-strip,34,'#101921')
    label('NRST  –  '+(apt?'Nearest Airports':'Nearest Intersections'),608,89,24,cyan)
    box(651,134,360,245,black)
    label(apt?'Airport':'Intersection',760,165,23,grey)
    label('NM',929,165,23,grey)
    line(666,186,996,186,2,grey)
    const rows=apt?airports(d.nearest):[{id:'SILON',nm:'4.6'},{id:'VIDRA',nm:'5.7'},{id:'KEMUR',nm:'5.9'}]
    rows.forEach(({id,nm},i)=>{
      const y=220+60*i
      if (apt && i===m.airport) label('▶',677,y,22,cyan)
      option(id,767,y,154,i===m.airport && m.cursor==='apt')
      label(nm,929,y,25)
    })
    if (apt) {
      box(651,413,360,162,black)
      label(selected.id+'   Frequencies',831,446,25,grey)
      line(666,467,996,467,2,grey)
      label('COM',714,516,25)
      option(mhz(selected.frequency),901,516,170,m.cursor==='freq')
    }
    label('MAP  ·  WPT  ·  AUX  ·  FPL',831,620,21,grey)
    label('NRST    '+(apt?'1':'2')+' / 2',831,668,25,cyan)
  }
  if (m.load===null && m.menu===null) return
  const load=m.load!==null
  const options=load?destinations.map((name,i)=>(i%2?'Load ':'XFER ')+mhz(selected.frequency)+' to '+name):mfdMenu(m)
  const height=128+options.length*55
  box(311,390-height/2,594,height,grey)
  box(314,393-height/2,588,height-6)
  box(316,395-height/2,584,53,'#213449')
  label(load?'Load Frequency':'Page Menu',608,421-height/2,30)
  options.forEach((name,i)=>option(name,608,482-height/2+i*55,548,i===(m.load??m.menu)))
  label('ENT   Select       CLR   Cancel',608,359+height/2,21,grey)
}

function useScreen(screen: Mesh, page: Page, d: Data, c: Panel['controls'], main:boolean) {
  // 高画质探身时提高字形采样率，读数和点击仍共用 1024 × 768 的逻辑坐标。
  const scale = useCockpitDisplay().quality === 'high' ? 1.5 : 1
  const display = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1024 * scale
    canvas.height = 768 * scale
    const g = canvas.getContext('2d')!
    g.scale(scale,scale)
    const map = new CanvasTexture(canvas)
    map.flipY = false
    map.anisotropy = 4
    map.colorSpace = SRGBColorSpace
    return { g, map, material: new MeshBasicMaterial({ map, toneMapped: false }) }
  }, [scale])
  useLayoutEffect(() => {
    const original = screen.material
    screen.material = display.material
    return () => {
      screen.material = original
      display.material.dispose()
      display.map.dispose()
    }
  }, [screen, display])

  // 各区域只依赖实际绘出的量，转速更新不重画地图，背光只改材质。
  const draft=d.proc[main?'display':'mfd'] ?? d.direct[main?'display':'mfd'] ?? d.plan[main?'display':'mfd']
  const nearest=main?d.nearest:null
  const right=main?null:d.mfdPage
  const menu=d.eisPage[main?'display':'mfd']
  const e = page === 'map' || page === 'startup' || page === 'backup' ? d.eis : null
  useLayoutEffect(() => {
    frame(display.g, page, d, main)
    display.map.needsUpdate = true
  }, [display, page, main, d.tas, d.actualHeading, menu, draft, d.plan.points, d.plan.leg, d.plan.approach, d.gps.faf, d.direct.active, d.engineKey.display, d.engineKey.mfd, d.mfdPageKeys, right?.page, right?.menuOnlyLeg, right?.cursor, right?.detail, !!nearest?.list, d.keys, d.unit, d.mode, d.xpdr, d.nav, d.nav2, d.navActive, d.nav2Active, d.navSource, d.navTuning, d.id1, d.id2, d.station1, d.station2, d.com, d.comActive, d.com2, d.com2Active, d.tuning, d.mic, d.signal1, d.signal2, d.secondary])
  useLayoutEffect(() => {
    if (page !== 'map' && page!=='startup') return
    rightPage(display.g,d)
    navigationWindow(display.g,d,'mfd')
    display.map.needsUpdate = true
  }, [display, page, draft, d.plan.points, d.plan.leg, d.plan.approach, d.gps.faf, d.direct.active, d.range, d.actualHeading, right, d.nearest.alternate])
  useLayoutEffect(() => {
    if (page !== 'primary' && page !== 'backup') return
    flight(display.g, page === 'backup' ? strip : 0, d, c)
    if (nearest && !draft) nearestWindow(display.g,nearest)
    if (main) navigationWindow(display.g,d,'display')
    display.map.needsUpdate = true
  }, [display, page, draft, d.plan.points, d.plan.leg, d.plan.approach, d.gps.faf, d.direct.active, nearest, d.commandBank, d.pitch, d.verticalSpeed, d.modes?.vertical, d.modes?.armed, d.modes?.lateralArmed, d.path, d.modes?.warning, d.modes?.ap, d.modes?.lateral, d.modes?.reference, d.ias, d.tas, d.heading, d.actualHeading, d.course, d.navSource, d.cdi.feedback, d.cdi.deviation, d.altitude, d.indicated, d.baro, d.unit, d.standard, d.xpdr, d.mode, d.code, d.keys, d.draft, d.ident, d.alert])
  useLayoutEffect(() => {
    if (!e) return
    engine(display.g, e, menu==='system')
    display.map.needsUpdate = true
  }, [display, menu, e?.oilTemp, e?.egt, e?.left, e?.right, e?.hours, e?.used, e?.remaining, e?.rpm, e?.flow, e?.oil, e?.mainVolts, e?.essentialVolts, e?.amps, e?.standbyAmps])
  useLayoutEffect(() => {
    display.material.color.setScalar(page === 'off' ? 1 : d.brightness)
  }, [display, page, d.brightness])
}

type Inputs = { screen: Mesh; mfd: Mesh; p: Panel; night: boolean }
export function Instruments({ screen, mfd, p, night }: Inputs) {
  const d = instrumentData(p, night)
  useScreen(screen, d.pfd, d, p.controls, true)
  useScreen(mfd, d.mfd, d, p.controls, false)
  return null
}
