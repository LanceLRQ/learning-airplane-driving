import { Raycaster, type Camera, type Object3D, type Vector3 } from 'three'
import { flightModes, visibleModes, modeCenter, modeY } from './autopilot'
import { altitudeCell, headingWindows, pressureLabel } from './altimeter'
import { eisWindows, screenKeys } from './eis'
import { visibleRoute } from './mfdPages'
import { guidance, planY } from './flightPlan'
import { cdiWindows, cdiX } from './cdi'
import { format } from './catalog'
import { breakers, devices, details, type Device } from './devices'
import { comVolume, comPair, mhz, navVolume, navPair, navMHz, readings, type RadioInput, type Control, type Panel } from './panel'
import { yokeKey } from './parts'
export { devices, details, findDevices, type Device } from './devices'

export function resolveDevice(d: Device, p: Panel): Device {
  if (d.mark==='ACT Leg' && !p.plan.mfd) return {...d,scope:'当前未打开右屏飞行计划。按右屏 FPL 后，此键才显示 ACT Leg。'}
  if (!d.readout) return d
  const screens = readings(p).eis
  if (!screens.display && !screens.mfd) return {...d,view:'display',node:undefined,point:undefined,scope:'屏幕未就绪，通电并完成自检后再读表。'}
  const right = screens.mfd && !(d.view==='display' && screens.display)
  const view=right?'mfd':'display'
  const page=p.eis[view]
  const w=eisWindows(page).find(w=>w.row===d.readout)
  if (!w) {
    const key=page==='system'?11:page==='engine'?3:1
    return {...d,view,point:[(right?346:0)+(key-6.5)*16.85,-186.7,-610],
      scope:'当前页没有这项读数。先按标记处的 '+(key===11?'Back':key===3?'System':'Engine')+' 键。'}
  }
  return {...d,view,node:right?'MfdScreen':'Screen',point:[((w.x??96)-512)*211/1024,(384-w.y)*158/768,0]}
}

export function explain(id:Control) {
  return details.find(d=>d.controls?.includes(id)) ?? devices.find(d=>d.controls?.includes(id))
}

function comVolumeLabel(p:Panel) {
  const {selected,vol1Ticks,vol2Ticks}=p.com
  if (selected===1?vol1Ticks:vol2Ticks) return 'VOL '+format('COMVolume',comVolume(p))
}

// 旋钮可继续转动，但未就绪的屏幕无法确认预选值。
export function controlValue(id:Control,p:Panel) {
  const {audio,power,pfd,mfd}=readings(p)
  if (p.altimeter.sample && ['StandbyBaro','Heading','Baro','Altitude'].includes(id))
    return id!=='StandbyBaro' && pfd!=='on'?'屏幕未就绪':'请在仪表上读数'
  if (id==='PttL' || id==='PttR') {
    if (!audio.mic || id==='PttR' && !power.audio) return '通路不可用'
    return 'COM'+audio.mic+(audio.tx?' TX':' · 松开')+(!power.audio?' · 左座直通':'')
  }
  if (id==='Mic1' || id==='Mic2' || id==='Listen1' || id==='Listen2' || id==='NavListen1' || id==='NavListen2')
    return !power.audio?'音频板无电':p.controls[id]?'已选':'未选'
  if (['Heading','Course','Baro','Altitude','NAV','NAVVolume','COM','COMVolume','Range'].includes(id)) {
    if (pfd!=='on' && mfd!=='on') return '屏幕未就绪'
    if (id==='Course' && !p.navSource) return guidance(p).target?guidance(p).status:'GPS 无活动航段'
    if (id==='Course') return p.proc.display || p.plan.display || p.direct.display || p.nearest.list?'航道窗被挡住':format(id,p.controls.Course)
    if (id==='Baro') return p.proc.display || p.plan.display || p.direct.display || p.nearest.list?'气压窗被挡住':pressureLabel(p)
    if (id==='NAV' || id==='NAVVolume') {
      const n=p.nav.selected
      if (n===2 && mfd!=='on') return mfd==='off'?'NAV2 无电':'NAV2 自检中'
      if (id==='NAV' && (n===1?p.nav.vol1Ticks:p.nav.vol2Ticks)) return 'NAV'+n+' VOL '+format('NAVVolume',navVolume(p))
      return 'NAV'+n+(id==='NAVVolume'?' · '+format(id,navVolume(p))+' · ID '+((n===1?p.nav.id1:p.nav.id2)?'开':'关') :
        ' 待用 '+format(id,navPair(p)[1]))
    }
    if (id==='COM' || id==='COMVolume') {
      if (p.com.selected===2 && mfd!=='on') return mfd==='off'?'COM2 无电':'COM2 自检中'
      if (id==='COMVolume') return 'COM'+p.com.selected+' · '+format(id,comVolume(p))
      return 'COM'+p.com.selected+' '+(comVolumeLabel(p) ?? '待用 '+format(id,comPair(p)[1]))
    }
    if (id==='Range' && (mfd!=='on' || p.controls.Backup || p.mfdPage.page!=='map')) return '地图未显示'
  }
  return format(id,p.controls[id])
}

export function navStatus(p:Panel) {
  const {nav1,nav2,pfd,mfd,power,audio}=readings(p)
  const first=p.nav.selected===1
  if ((first?pfd:mfd)!=='on') return controlValue('NAV',p)
  const {station}=first?nav1:nav2
  const status=!station?'无信号':!power.audio?'音频板无电':
    !(first?p.controls.NavListen1:p.controls.NavListen2)?'未监听':
    !(first?p.nav.id1:p.nav.id2)?'ID 关闭':!navVolume(p)?'音量为零':audio.tx?'发话中':'识别音已接通'
  return '现用 '+navMHz(navPair(p)[0])+' '+station+' · '+status
}

export function radioFeedback(input:RadioInput,p:Panel) {
  const {mfd,pfd,nav1,nav2}=readings(p)
  const right=input.screen==='mfd'
  const state=right?mfd:pfd
  if (state!=='on') return (right?'右屏':'左屏')+(state==='off'?'无电':'自检中')
  if (input.type==='NAV') {
    if (p.nav.selected===2 && mfd!=='on') return controlValue('NAV',p)
    const radio=p.nav.selected
    const station=(radio===1?nav1:nav2).station
    const status=input.action==='id'?controlValue('NAVVolume',p):
      controlValue('NAV',p)+'　现用 '+navMHz(navPair(p)[0])
    return status+' · '+(station || '无信号')
  }
  if (p.com.selected===2 && mfd!=='on') return controlValue('COM',p)
  const [active,standby]=comPair(p)
  return 'COM'+p.com.selected+' · 现用 '+mhz(active)+'　'+(comVolumeLabel(p) ?? '待用 '+mhz(standby))
}

// COM 两栏为 1–4。NAV 每行按待用、现用、台标排列，对应 5–7、8–10。
export function radioCell(point:Vector3,screen:'display'|'mfd',backup=false,p?:Panel) {
  const x=512+(point.x*1000-(screen==='mfd'?346:0))*1024/211
  const y=384-(point.y*1000+100)*768/158
  if (screen==='mfd' && p) {
    const {mfd}=readings(p)
    if (mfd==='off') return 0
    if (mfd==='boot') return Math.abs(x-512)<134 && Math.abs(y-406)<18?37:0
  }
  if (p?.afcs && screen==='display' && Math.abs(y-modeY)<21 && readings(p).pfd==='on') {
    const modes=flightModes(p.afcs)
    const cell=modes && visibleModes(modes).find(cell=>Math.abs(x-modeCenter(backup)-cell.x)<cell.width/2)
    if (cell) return cell.row
  }
  if (p?.afcs && screen==='display' && !p.direct.display && !p.plan.display && !p.proc.display && readings(p).pfd==='on') {
    const cell=headingWindows.find(w=>Math.abs(x-modeCenter(backup)-w.x)<w.width/2 && Math.abs(y-w.y)<w.height/2)
    // 备份布局下，最近机场窗口会盖住白色航向窗右缘。
    if (cell && (!p.nearest.list || x<613)) return cell.row
  }
  // 两侧都能点到引导标识。右屏没有引导或窗口时，此处显示地速。
  if (p && !backup && Math.abs(x-440)<=70 && Math.abs(y-48)<=21 &&
      (screen==='display' || guidance(p).target || p.proc.mfd || p.direct.mfd || p.plan.mfd)) return 20
  if (p?.plan[screen] && !backup && x>=690 && x<=850) {
    for (let i=0;i<6;i++) if (Math.abs(y-planY(i))<25) return 22+i
  }
  if (p && screen==='mfd') {
    const line=visibleRoute(p)
    if (line) {
      const {start,dx,dy}=line
      const u=x-start.x,v=y-start.y,along=(u*dx+v*dy)/(dx*dx+dy*dy)
      if (along>=0 && along<=1 && Math.hypot(u-along*dx,v-along*dy)<19 && Math.hypot(x-608,y-415)>25) return 21
    }
  }
  if ((screen==='display' || backup) && Math.abs(x-cdiX(backup))<=60) {
    const window=cdiWindows.find(w=>Math.abs(y-w.y)<=16)
    if (window) return window.row
  }
  if (screen==='display') {
    const cell=altitudeCell(x,y)
    if (cell) return cell
  }
  if (screen==='display' && Math.abs(x-900)<124 && Math.abs(y-692)<22) return 11
  const row=Math.abs(y-20)<15?1:Math.abs(y-52)<15?3:0
  if (!row) return 0
  if (Math.abs(x-827)<14) return row===1?12:13
  const index=row===1?5:8
  if (Math.abs(x-121)<47) return index
  if (Math.abs(x-251)<45) return index+1
  if (Math.abs(x-326)<26) return index+2
  return Math.abs(x-763)<54?row:Math.abs(x-895)<54?row+1:0
}

export const screenNodes = ['Screen','Glass','MfdGlass','MfdScreen']

const audioKeys = [
  ['MIC 1','COM 1','选择发话台','监听通信'],['MIC 2','COM 2','选择发话台','监听通信'],
  ['MIC 3','COM 3','选择发话台','监听通信'],['COM','TEL','通信音频','电话音频'],
  ['PA','SPKR','客舱广播','扬声器'],['MKR','SENS','指点标音频','指点标灵敏度'],
  ['DME','NAV 1','测距设备音频','监听导航'],['ADF','NAV 2','自动定向音频','监听导航'],
  ['AUX','MUSIC','辅助音源','音乐音源'],['PILOT','COPLT','驾驶员内话','副驾驶内话'],
  ['MAN','SQ','手动调节','静噪调节']
]

// 两块屏框共用 Button 网格，只接受屏框下沿命中的实体。
export function softkey(object:Object3D,point:Vector3) {
  if (object.name!=='Button' || Math.abs(point.y+.1867)>.0035 || Math.abs(point.z+.61)>.006) return 0
  const x=point.x*1000-(point.x>.2?346:0)
  return Math.abs(x)<100?Math.round(x/16.85+6.5):0
}

// 只对已命中的表面做辨认。两块屏框共用布局，文字和小键可以合并在同一网格里。
export function describeHit(obj:Object3D, hit:Vector3, p:Panel, id?:Control):Device|undefined {
  const name = obj.name
  const x = hit.x*1000, y = hit.y*1000, z = hit.z*1000
  const right = x>200
  const button = yokeKey(obj,hit)
  if (button) {
    const d = button.mark==='MIC / PTT' ? explain(button.yoke.name==='Yoke'?'PttL':'PttR')! : details.find(item=>item.mark===button.mark)!
    const node = button.yoke.name
    return {...d,node,view:node==='Yoke'?'home':'copilot'}
  }
  if (id) {
    if ((id==='COM' || id==='NAV') && name==='Button') return {...details.find(d=>d.mark===id+' ↔')!,view:right?'mfd':'display',point:[x,y,z]}
    const d = explain(id)!
    if (id==='Roll' && name==='RightYoke') return details.find(item=>item.no==='A5')
    if (name.startsWith('Mfd')) return {...d,node:name,view:'mfd'}
    if (name==='Range') return {...d,node:name,view:'display',note:'左屏旋钮可同步右屏量程。平移与回中请用右屏 RANGE。'}
    if (name.startsWith('Copilot')) return {...d,node:name,view:'console'}
    if (name==='PedalR') return {...d,node:name}
    return d
  }
  const dx = x - (right ? 346 : 0)
  if (screenNodes.includes(name)) {
    const view = right ? 'mfd' : 'display'
    if (dx < -66 && readings(p).eis[view]) {
      const row = 384-(y+100)*768/158
      const x=512+dx*1024/211
      const w=eisWindows(p.eis[view]).find(w=>Math.abs(row-w.y)<w.h && (!w.x || Math.abs(x-w.x)<48))
      if (w) return {...details.find(d=>d.readout===w.row)!,view}
    }
    return devices[right ? 9 : 4]
  }
  if (name==='TestLamp') return devices[2]
  if (name==='HandMic' || name==='HandMicPTT') return devices[19]
  if (name==='PowerOutlet') return devices[22]
  if (name==='AuxAudio' || Math.hypot(x-143,y+611,z+560)<9) return devices[23]
  if (name==='GoAround') return devices[26]
  if (name.endsWith('FMS') || name.endsWith('FMSInner')) {
    return details.find(d=>d.mark==='FMS' && d.view===(right?'mfd':'display'))
  }
  if (Math.abs(z+618)<16) {
    if (Math.abs(x-516)<16 && Math.abs(y+46)<24) return devices[10]
    if (Math.abs(x-561)<22 && Math.abs(y+51)<13) return devices[11]
    if (Math.abs(x-498)<91 && Math.abs(y+251)<46) return devices[14]
    if (Math.abs(x+113)<51 && Math.abs(y+241)<40) return devices[31]
  }
  if (name==='Button' && Math.abs(dx)<145 && y>-192 && Math.abs(z+610)<6) {
    const index=softkey(obj,hit)
    if (index) {
      const view=right?'mfd':'display'
      const r=readings(p)
      if ((right?r.mfd:r.pfd)==='on') {
        const mark=screenKeys(p,view,r)[index-1]
        const item=details.find(d=>d.mark===mark && d.point?.[1]===-186.7 &&
          (d.view===view || mark==='Engine' || mark==='System'))
        const no=right?'10':'05'
        if (item) return {...item,no,view,point:[x,y,z]}
        if (mark==='Back') return {no,view,point:[x,y,z],mark,name:'返回',note:'按下返回上一级菜单。'}
        if (mark==='Map Opt') return {no,view,point:[x,y,z],mark,name:'地图选项',note:'灰色铭牌仅供辨认。'}
        const key=details.find(d=>d.mark==='SOFTKEY')!
        return {...key,no,view,point:[x,y,z],note:right || p.eis.display!=='home'?'按当前屏底的白色标签选键。':key.note}
      }
    }
    if (right) {
      const mfd=details.find(d=>d.no==='10' && !d.node && d.point && Math.abs(y-d.point[1])<3.5 && Math.abs(x-d.point[0])<6)
      if (mfd) return mfd
    }
    if (!right && Math.abs(y+186.7)<3.5 && !p.altimeter.menu && p.xpdr.page==='home') {
      if (Math.abs(dx+8.425)<5.6) return details.find(d=>d.mark==='CDI')
      if (Math.abs(dx-75.825)<5.6) return details.find(d=>d.mark==='NRST')
      if (Math.abs(dx+42.125)<5.6) return details.find(d=>d.mark==='PFD Opt')
    }
    const key = details.find(d=>d.no==='05' && !d.node && d.point &&
      Math.abs(y-d.point[1])<4 && (d.mark==='SOFTKEY' ? Math.abs(dx)<102 : Math.abs(dx-d.point[0])<7))
    if (key) return {...key,view:right?'mfd':'display',point:[x,y,z],
      note:right && key.mark==='SOFTKEY'?'右屏软键随当前页面变化。机场页按 APT、FREQ，地图页按 Detail，飞行计划页按 ACT Leg。':key.note}
  }
  if (Math.abs(z+618)<15 && Math.abs(y+249)<40 && x>49 && x<301)
    return devices[x<132 ? 5 : x<218 ? 7 : 8]
  if (Math.abs(z+616)<20 && Math.abs(x-173)<18 && y>-194 && y<-5) {
    const row=audioKeys[Math.round((-17-y)/12.25)]
    const i=x<173?0:1
    if ((name==='Button' && row) || name.startsWith('Intercom')) {
      return {no:'07',view:'center',point:[x,y,z],name:row?.[i+2] ?? '内话音量',mark:row?.[i] ?? 'PASS / PILOT',
        note:'两屏之间的音频面板。此键仅供辨认，前两排收发键、NAV 1/2 与 DISPLAY BACKUP 可操作。',scope:devices[6].scope}
    }
    return devices[6]
  }
  if (Math.abs(z+620)<14 && y<-310 && y>-400 && x>-182 && x<105) {
    return breakers.find(({point})=>Math.abs(x-point![0])<9 && y-point![1]>=-7 && y-point![1]<15) ?? devices[30]
  }
}

// 只在查找时从眼点投一条射线。第一个实物在目标前方时隐藏标记，避免透视点选。
const ray = new Raycaster()
export function location(device:Device, scene:Object3D, camera:Camera, point:Vector3) {
  if (!device.point) return
  point.set(...device.point).multiplyScalar(.001)
  if (device.node) {
    const obj = scene.getObjectByName(device.node)!
    if (!obj.layers.isEnabled(0)) return
    obj.localToWorld(point)
  }
  ray.ray.origin.copy(camera.position)
  ray.ray.direction.copy(point).sub(camera.position).normalize()
  const hit = ray.intersectObject(scene,true)[0]
  if (!hit || hit.point.distanceTo(point)>.022) return
  point.project(camera)
  if (Math.abs(point.x)<1 && Math.abs(point.y)<1 && Math.abs(point.z)<1) return point
}
