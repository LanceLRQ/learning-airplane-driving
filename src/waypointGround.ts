import { closeDirect, navigationKey, navigationReadStep } from './directToGround'
import { guidance } from './flightPlan'
import type { GroundRound, GroundStep } from './ground'
import { readings, type Command, type Panel } from './panel'
import { alphabet, fieldLabels, type WaypointScene } from './waypoint'

const exercise={
  waypoint:{field:0,text:'ABC',id:'ABC',place:'西北方 WEST',side:'display'},
  'waypoint-alt':{field:2,text:'ADA',id:'ACD',place:'东南方 EAST',side:'mfd'}
} as const
export function waypointTask(scene:WaypointScene) {
  const {field,text,id,place}=exercise[scene]
  return '手输'+(field?'城市 '+text:'标识')+'，改飞'+place+' 的 '+id+'。点左屏目标、右屏路线核对。'
}

export function waypointStep(scene:WaypointScene,round:GroundRound,p:Panel):GroundStep {
  const {field,text,id,place,side}=exercise[scene]
  const {direct,mfdPage:m,nearest:{list}}=p
  const screen=direct.display?'display':direct.mfd?'mfd':side
  const draft=direct[screen]
  const key=(mark:string,title:string,help:string):GroundStep=>({title,help,target:navigationKey(screen,mark)})
  const outer=(title:string,n:number):GroundStep=>({title,help:'在 FMS 外圈左缘向'+(n>0?'上':'下')+'拖 '+Math.abs(n)+' 格，每格约 9 像素。',
    target:{...navigationKey(screen,'FMS'),point:[screen==='display'?119:465,-180,-605]}})
  if (draft) {
    if (round.directPhase==='guided' || draft.phase==='cancel') return closeDirect(screen)
    if (draft.menu!==null) return key('CLR','退出课堂候选','反向旋转打开了列表。按 CLR 返回，练习手输。')
    if (!draft.cursor) return key('FMS','恢复光标','点右下角 FMS 小旋钮中心 PUSH CRSR。')
    const {slot,target}=draft
    if (draft.phase==='activate') {
      if (target?.id!==id || draft.source!=='input' || draft.field!==field)
        return key('CLR','先退出预览','按 CLR 关窗，原目标不变。重新打开后手输 '+fieldLabels[field]+' '+text+'。')
      return key('ENT','激活 '+id,'Activate? 高亮，顶栏仍是 '+guidance(p).label+'。再按 ENT 改飞'+place+'。')
    }
    if (draft.field!==field) {
      if (draft.text) return key('CLR','重新选输入栏','已开始编辑。按 CLR 关窗重开，先选 '+fieldLabels[field]+'。')
      return outer('选中 '+fieldLabels[field]+' 栏',field-draft.field)
    }
    if (draft.text===text && target) {
      if (target.id===id) return key('ENT','核对 '+id+' · '+target.facility,'看 BRG 方位与 DIS 距离，确认在'+place+'。按 FMS 上方右键 ENT，停在 Activate?。')
      if (slot!==text.length-1) return outer('回到城市末位',text.length-1-slot)
      return key('FMS','比较同名城市 ADA','当前是 '+target.id+' '+target.facility+'。内圈向上拖一格，找东南方的 ACD EAST，对照 BRG 和 DIS。')
    }
    if (draft.text.length>text.length) return key('CLR','清除多余字符','按 CLR 退出，再开窗输入 '+text+'。')
    const i=[...text].findIndex((letter,i)=>letter!==draft.text[i])
    if (i!==slot) return outer('移到第 '+(i+1)+' 位 · '+text,i-slot)
    const n=alphabet.indexOf(text[i])-alphabet.indexOf(draft.text[i]??' ')
    return key('FMS','第 '+(i+1)+' 位选 '+text[i]+' · '+text,
      (draft.text[i]?'转错了可以回调。':'')+'按住右下角 FMS 小旋钮向'+(n>0?'上':'下')+'拖 '+Math.abs(n)+' 格，每格约 9 像素。'+(!draft.text?'上拖是顺时针，点中心开关光标。':''))
  }
  if (list) return {title:'收起机场列表',help:list.info?'按左屏 CLR 退出资料。':'按左屏 NRST，避免带入列表项。',target:navigationKey('display',list.info?'CLR':'NRST')}
  if (m.page!=='map') return {title:'返回地图',help:'长按右屏 CLR 约一秒。',target:navigationKey('mfd','CLR')}
  if (p.navSource) return {title:'切回 GPS',help:'按左屏第 6 键 CDI 循环选源。',target:navigationKey('display','CDI')}
  if (round.directPhase==='guided') return round.picks.length===2?
    {complete:true,title:'输入航点完成',help:'双屏指向 '+id+'。换组练习另一种输入方式。'}:navigationReadStep(round,p,id)
  return key('D→ · DIRECT-TO','输入航点 · '+id,'顶部为 '+guidance(p).label+'。按'+(side==='display'?'左':'右')+'屏 RANGE 下方的 D→，手输 '+fieldLabels[field]+' '+text+'。')
}

export function waypointTransition(scene:WaypointScene,round:GroundRound,a:Panel,b:Panel,input?:Command):GroundRound {
  if (readings(b).backup) return {scene,picks:[]}
  if (input?.type!=='FMS') return round
  const draft=a.direct[input.screen]
  if (input.action!=='ent' || !draft || b.direct[input.screen]) return {...round,message:undefined}
  const {id,field}=exercise[scene]
  const valid=draft.phase==='activate' && draft.source==='input' && draft.field===field && b.direct.active?.id===id
  return {scene,picks:[],directPhase:valid?'guided':undefined}
}
