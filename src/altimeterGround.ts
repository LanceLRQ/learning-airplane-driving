import { hpa, pressureLabel, altimeterCases, altitudeWindows, altimeterData, bearing, type AltimeterScene } from './altimeter'
import type { Pick, Screen } from './assessment'
import type { GroundRound, GroundStep } from './ground'
import { devices, explain } from './devices'
import { readings, type Command, type Panel } from './panel'
import { softkeys } from './transponder'

export function captureAltitude(p:Panel,screen:Screen,row:number,at:number):Pick|undefined {
  if (screen!=='display') return
  const d=altimeterData(p)
  if (row===17) return {screen,row,at,label:'备用高度表',value:d.standbyAltitude+' ft · '+(p.controls.StandbyBaro/100).toFixed(2)+' inHg'}
  const w=altitudeWindows.find(w=>w.row===row)
  if (!w || readings(p).pfd!=='on' || p.proc.display || p.plan.display || p.direct.display || row===14 && p.nearest.list) return
  const value=row===14?pressureLabel(p):(row===15?d.indicated:p.controls.Altitude)+' ft'
  return {screen,row,at,label:w.label,value}
}

export function altimeterTask(scene:AltimeterScene) {
  if (scene==='baro-check') return '给定 29.86 inHg。按给定气压核对两表，保留已调好的设置。'
  const s=altimeterCases[scene]
  return '备用表先保持 '+(s.initial/100).toFixed(2)+' inHg。主表设标准气压，点读 STD BARO。退出标准气压，切到 hPa 点读当地气压。再切回 inHg，先把主表调到 '+(s.pressure/100).toFixed(2)+' 并点指示高度，再调齐并点备用高度表。预选航向 '+bearing(s.turn)+' 后按压同步，预选 '+s.target+' ft。依次点指示和预选高度。'
}

export function altimeterStep(scene:AltimeterScene,round:GroundRound,p:Panel):GroundStep {
  const n=round.picks.length
  const {altimeter:a,controls:c}=p
  const s=altimeterCases[scene==='baro-check'?'altimeter-alt':scene]
  const {pfd}=readings(p)
  if (pfd!=='on') {
    if (pfd==='boot') return {title:'等左屏完成自检',help:'屏幕就绪后重新核对。自检期间只能读备用表。'}
    return {title:'左屏无电',help:'点备用高度表仍能读数，夜间可切回日间。接通主电池 BAT 后重新核对。',target:explain('Bat')}
  }
  function key(mark:string,title:string,help:string):GroundStep {
    const index=softkeys[a.menu ?? p.xpdr.page].findIndex(k=>k===mark)
    return {title,help,target:{no:'05',name:'屏幕软键',mark,view:'display',note:'',point:[(index-5.5)*16.85,-186.7,-609]}}
  }
  if (p.xpdr.page!=='home') return key('Back','退出应答机菜单','按第 11 键 Back，逐层回到首页。')
  if (p.nearest.list) return key('NRST','收起最近机场','窗口挡住了气压。按第 11 键 NRST 关闭。')
  function read(row:number,title:string,help:string):GroundStep {
    const w=altitudeWindows.find(w=>w.row===row)!
    return {title,help,screen:'display',row,target:{no:'05',name:w.label,mark:w.label,view:'display',note:'',
      point:[(896-512)*211/1024,(384-w.y)*158/768-100,-619]}}
  }
  function standard():GroundStep {
    if (a.menu==='units') return key('Back','返回主屏选项','按 Back 找 STD Baro。')
    if (a.menu!=='options') return key('PFD Opt','打开主屏选项','按 PFD Opt 找 STD Baro。')
    return key('STD Baro',a.standard?'恢复当地气压':'设标准气压',a.standard?'再按 STD Baro，确认原设定恢复。':'按 STD Baro，看高度带下方的状态。备用表保持原值。')
  }
  function switchUnit(unit:'IN'|'HPA'):GroundStep {
    if (!a.menu) return key('PFD Opt',unit==='IN'?'切回英寸汞柱':'先找气压单位',unit==='IN'?
      '按 PFD Opt，准备和备用表的英寸汞柱刻度对照。':'先看左屏右侧高度带和下方的备用高度表。按左屏下沿第 4 键 PFD Opt，准备切换气压单位。')
    if (a.menu==='options') return key('ALT Units','打开 ALT Units','按 ALT Units 选气压单位。高度仍用英尺。')
    return key(unit,unit==='IN'?'选 IN':'选 HPA','按 '+unit+'，看高度带下方的单位。换单位时压力和指示高度不变。')
  }
  if (scene==='baro-check') {
    if (c.Altitude!==s.selected) return {title:'还原预选高度',help:'转 ALT 把顶部青字调回 3500 ft。',target:explain('Altitude')}
    if (c.StandbyBaro!==s.pressure) return {title:'还原备用表',help:'转右侧圆表左下旋钮，调回给定的 29.86 inHg。',target:explain('StandbyBaro')}
    if (round.baroBefore ? a.standard : !a.standard || n===3) return standard()
    if (!a.standard && Math.round(c.Baro)!==s.pressure) {
      if (a.unit==='HPA') return switchUnit('IN')
      return {title:'核对主表气压',help:'转 CRS / BARO 外圈，把气压调回 29.86 inHg。',target:{...explain('Baro')!,node:undefined,point:[119,-81,-605]}}
    }
    const missing=[14,15,17].find(row=>!round.picks.some(pick=>pick.row===row))
    if (missing===14) return read(14,'读主表气压','点左屏高度带下方的气压窗。')
    if (missing===15) return read(15,'读主表指示高度','点高度带中间黑窗的白字。顶部青字是预选高度。')
    if (missing===17) return {title:'读备用高度表',screen:'display',row:17,target:devices[8],
      help:'点三只圆表中最右一只。看右侧气压窗和长针。NEG 表示负值，长针在零位左边一小格。'}
    return {complete:true,title:'两表核对完成',help:'此处静压固定。主表用标准气压时比备用表高 60 ft。两表各自设为 29.86 inHg 后都指示 −20 ft，青字仍为 3500 ft。'}
  }
  if (!n && !a.standard || n>0 && a.standard) return standard()
  const unit=n===1?'HPA':'IN'
  if (n && a.unit!==unit) return switchUnit(unit)
  if (a.menu) return key('Back','返回上一级','按第 11 键 Back，保留当前单位。')
  if (!n) return read(14,'读回标准气压','点高度带下方的 STD BARO。标准状态下读这个标志。')
  const localHpa=hpa(round.localBaro ?? a.previous)
  if (n===1 && hpa(c.Baro)!==localHpa) return {title:'恢复原当地气压',help:'转 CRS / BARO 外圈，调回进入标准状态前的 '+localHpa+' hPa，再读气压窗。',target:{...explain('Baro')!,node:undefined,point:[119,-81,-605]}}
  if (n===1) return read(14,'读回当地气压','核对高度带下方的数字和 hPa 单位，再点气压窗。')
  const pressure=(s.pressure/100).toFixed(2)
  if (n===2 && c.StandbyBaro!==s.initial)
    return {title:'还原备用表',help:'先保留两表差异。把右侧圆表左下旋钮调回 '+(s.initial/100).toFixed(2)+' inHg。',target:explain('StandbyBaro')}
  if (Math.round(c.Baro)!==s.pressure)
    return {title:'主表调到 '+pressure+' inHg',target:{...explain('Baro')!,node:undefined,point:[119,-81,-605]},
      help:'右框 CRS / BARO 大外圈左缘'+(c.Baro<s.pressure?'向上':'向下')+'拖，每格约 9 像素。内圈只调航道。对照高度带中间的白字。'}
  if (n===2) return read(15,'点主表指示高度','点高度带中间黑窗。飞机没动，主表的气压基准变了，备用表还在原处。')
  if (c.StandbyBaro!==s.pressure) return {title:'备用表也调到 '+pressure,help:'三只圆表中最右边一只。按住左下小旋钮向'+(c.StandbyBaro<s.pressure?'上':'下')+'拖，核对右侧气压窗和长针。',target:explain('StandbyBaro')}
  if (n===3) return {title:'点备用高度表',screen:'display',row:17,target:devices[8],
    help:'点圆表表盘。长针每小格 20 ft，短针读千位。'+(altimeterData(p).standbyAltitude<0?'本组已过零，课堂标记 NEG 表示零下，长针在 0 左边一格。':'两表同压后，读数应当相同。')}
  if (!round.headingSynced) {
    if (c.Heading===s.turn) return {title:'按 HDG 同步',help:'点一下 HDG 旋钮中心，青色游标回到罗盘正上方的当前航向。',target:explain('Heading')}
    return {title:'转 HDG 到 '+bearing(s.turn),help:'在左框 HDG 旋钮上'+((s.turn-c.Heading+360)%360<=180?'向上':'向下')+'拖。看青色目标跨过北向，白色机头航向不动。',target:explain('Heading')}
  }
  const delta=s.target-c.Altitude
  if (delta) {
    const outer=Math.abs(delta)>=1000
    const knob=explain('Altitude')!
    return {title:'预选 '+s.target+' ft',help:'左下 ALT '+(outer?'外圈右缘每格 1000':'内圈每格 100')+' ft。向'+(delta>0?'上':'下')+'拖，读高度带顶部青字。',
      target:outer?{...knob,node:undefined,point:[-119,-180,-605]}:knob}
  }
  if (n===4) return read(15,'再点指示高度','调完 ALT，再点高度带中间白字，对照刚才的读数。')
  if (n===5) return read(16,'点预选高度','点同一高度带顶部的青色目标。它和白色指示值各自独立。')
  return {title:'气压与高度完成',help:'同一静压下，两表设成相同气压，指示就一致。HDG 和 ALT 只改变目标，飞机仍停在原处。',complete:true}
}

export function altimeterRead(round:GroundRound,p:Panel,step:GroundStep,screen:Screen,row:number,at:number):GroundRound {
  const pick=captureAltitude(p,screen,row,at)
  if (round.scene==='baro-check') {
    if (!pick) return {...round,message:'这里没有可读的高度或气压。'}
    if (row===16) return {...round,message:'青字 '+pick.value+' 是预选高度，指示高度看中间的白字。'}
    const picks=[...round.picks.filter(item=>item.row!==row),pick].sort((a,b)=>a.row-b.row)
    return {...round,picks,message:undefined}
  }
  if (readings(p).pfd!=='on' && row===17 && pick) return {...round,picks:[pick]}
  if (step.complete) return round
  if (row!==step.row || !pick) return {...round,message:step.row?'位置不符。请核对当前仪表和窗口。':'先完成当前设定，再点选读数。'}
  return {...round,localBaro:!round.picks.length && p.altimeter.standard?p.altimeter.previous:round.localBaro,picks:[...round.picks,pick],message:undefined}
}

export function altimeterTransition(scene:AltimeterScene,round:GroundRound,before:Panel,after:Panel,input?:Command):GroundRound {
  const {picks}=round
  const a=before.controls,b=after.controls
  const pfd=readings(after).pfd
  if (scene==='baro-check') {
    if (pfd!==readings(before).pfd) return {...round,picks:picks.filter(r=>r.row===17),message:undefined}
    const {standard,unit,menu}=after.altimeter
    const units=unit!==before.altimeter.unit
    const unitNote='ALT Units 只切换气压单位，指示高度不变。'
    if (!units && standard===before.altimeter.standard && a.Baro===b.Baro && a.StandbyBaro===b.StandbyBaro && a.Altitude===b.Altitude)
      return menu==='units' && menu!==before.altimeter.menu?{...round,message:unitNote}:round
    // 只有离开标准气压之前实读的三项，才可作为这轮的起始对照。
    const {pressure,selected}=altimeterCases['altimeter-alt']
    const compared=before.altimeter.standard && !standard && picks.length===3 && a.StandbyBaro===pressure && a.Altitude===selected
    const baroBefore=round.baroBefore ?? (compared?picks:undefined)
    const message=units?unitNote:b.Altitude!==selected?'ALT 改的是预选高度，原值为 3500 ft。':
      b.StandbyBaro!==pressure?b.StandbyBaro===2992 && b.Baro===2992?'两表都指示 40 ft，但 29.92 inHg 偏离了给定气压。':'备用表气压已偏离给定值。':
      !baroBefore && !standard?'还缺起始读数。恢复原状态后再核对两表。':
      !standard && Math.round(b.Baro)!==pressure?'主表气压偏离了给定值。':undefined
    return {scene,picks:[],baroBefore,message}
  }
  if (pfd!==readings(before).pfd || pfd!=='on' && a.StandbyBaro!==b.StandbyBaro) return {scene,picks:[]}
  if (!input) return round
  if (picks.length>=3 && (a.Baro!==b.Baro || after.altimeter.unit!=='IN' || after.altimeter.standard)) return {scene,picks:picks.slice(0,2)}
  if (picks.length>=4) {
    if (a.StandbyBaro!==b.StandbyBaro) return {scene,picks:picks.slice(0,3)}
    if (a.Heading!==b.Heading) {
      const sync=input.type==='HDG' && a.Heading===altimeterCases[scene].turn
      return {scene,picks:picks.slice(0,4),headingSynced:sync}
    }
    if (a.Altitude!==b.Altitude) return {...round,picks:picks.slice(0,4),message:undefined}
  }
  return round.message?{...round,message:undefined}:round
}
