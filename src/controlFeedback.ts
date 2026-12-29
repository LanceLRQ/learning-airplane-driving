import { pressureLabel } from './altimeter'
import { guidance } from './flightPlan'
import { format } from './catalog'
import { comVolume, comPair, mhz, navVolume, navPair, navMHz, readings, type RadioInput, type Control, type Panel } from './panel'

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
