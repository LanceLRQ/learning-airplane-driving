import type { Aircraft, Airliner } from './homeStudy'
import type { Item } from './companion/exchange'
import { segments, type Spot } from './companion/course'
import { workshopLocation } from './companion/workshopCards'
import { a320Guide } from './companion/a320Guide'
import { maxGuide } from './companion/maxGuide'
import { positionLink } from './companion/positions'
import { controls as airbus } from './airliners/a320'
import { controls as boeing } from './airliners/737'
import { deviceId, findDevices } from './devices'
import { lessonTitles } from './courses'
import { practiceHash, practiceTitle } from './courseRoutes'
import { allLocateTargets, locateHash } from './locateTraining'

type Destination={href:string;label:string;note?:string}

// 同一处图框可能包括拨杆和灯窗，找位置与读结果分别选目标。
const cards:Partial<Record<Spot,string>>={
  radioA:'COM',radioB:'COM',radioSwapA:'05:COM ↔',radioSwapB:'05:COM ↔',radioListenA:'Listen2',radioListenB:'Listen1',ptt:'PttL',
  brake:'30',keyOff:'33',breakers:'31',battery:'01',standby:'02',avionics:'04',lights:'32',pump:'FuelPump',
  heat:'Pitot',pfd:'05',selector:'22',shutoff:'21',throttle:'26',mix:'19',single:'05',reserve:'volts',
  beacon:'Beacon',zero:'rpm',pair:'33',key:'33',flow:'fuel-flow',revs:'rpm',oil:'oil-pressure',power:'volts',
  alert:'05',nav:'NavLight',two:'10',mfd:'10',eisStrip:'volts',com2:'COM',com2Swap:'05:COM ↔',monitor2:'Listen2',
  baro:'Baro',standbyAlt:'09',direct:'05:D→ · DIRECT-TO',cdi:'05:CDI',hsi:'05',navMode:'05:NAV',height:'Altitude',vsMode:'05:VS'
}
const readings:Partial<Record<Spot,string>>={
  radioA:'05',radioB:'05',radioSwapA:'05',radioSwapB:'05',ptt:'05',
  key:'rpm',pair:'rpm',throttle:'rpm',pump:'fuel-flow',mix:'fuel-flow',mfd:'rpm',
  com2:'05',com2Swap:'05',direct:'05',baro:'05',navMode:'05',height:'05',vsMode:'05'
}
const coldStarts=['停机位冷机，无外电。','主备电源均关，发动机停转。','主屏已通电，RPM 为零，两路航电仍关。',
  '钥匙已松回 BOTH，核对持续转速和油压。','发动机稳定运转，两路航电仍关。']

const setupScenes=['com2','com2','monitor','altimeter','altimeter','direct'] as const
const workshopStarts={
  comA:'双屏就绪，保留 COM1 现用 118.300 和 MIC 1。',comB:'双屏就绪，保留 COM2 现用 123.450 和 MIC 2。',
  cold:'冷机停稳，无外电。',start:'冷舱检查已完成，主备电源均关。',running:'松匙后转速维持，油压已建立。',
  setup:'驻车制动锁定，双屏已就绪，AP 断开。',cross:'沿用上一段的收听、气压和直飞设定。',park:'已停稳，发动机仍在运转。',
  'mfd-a':'左屏已亮，右屏全黑。','mfd-b':'右屏正在自检，BUS 2 已开。',
  'com2-a':'目标还在待用栏，监听已开。','com2-b':'目标已在现用栏，监听未开。',
  'route-a':'当前来源为 VOR1，横向模式为 HDG。','route-b':'当前来源为 GPS，横向模式为 HDG。',
  'altitude-a':'预选高于当前高度，纵向模式为 PIT。','altitude-b':'预选低于当前高度，纵向模式为 ALT。'
}

// 只列有对应固定起点的带练。文件没有原卷的组别，不能由机型和章节推断 A 或 B。
const lessons:Record<Airliner,Record<string,string>>={
  a320:{prepare:'engines/cold',start:'engines/cold/dual',after:'engines/after',parking:'engines/parking',secure:'engines/secure'},
  '737':{pumps:'systems/pumps',start:'engines/ready',post:'engines/running',turn:'engines/turn',secure:'engines/secure',
    manual:'modes/manual',nav:'modes/nav',vertical:'modes/vertical',speed:'modes/speed',ap:'modes/ap',at:'modes/at',bar:'modes/bar'}
}
const panels:Record<Airliner,Record<string,string>>={
  a320:{power:'ext-pwr',apu:'apu-master',services:'sd',init:'init',plan:'f-pln',radio:'rmp',code:'xpdr',
    heading:'hdg',profile:'alt',level:'vs',speed:'speed',handover:'ap'},
  '737':{power:'grd-pwr',apu:'apu',air:'duct',recover:'duct',plan:'legs',radio:'rtp',code:'xpdr'}
}
const instruments:Record<Airliner,Record<string,string[]>>={
  a320:{power:['voltage-1','ext-pwr','sd'],apu:['apu-master','apu-start','sd','sd'],services:['sd','hyd','nav-logo','ewd'],
    prepare:['ewd','adirs','sd','sd'],start:['ewd','ewd','engine-avail'],after:['sd','ewd','rud-trim'],
    plan:['f-pln','f-pln','nd'],heading:['fma','fma'],profile:['fma','fma','fma'],level:['reference','fma'],
    speed:['pfd','fma'],handover:['fma','fma','fma'],parking:['ewd','ewd','sd'],secure:['sd','bat-2']},
  '737':{power:['meters','ground-available','transfer-bus','pfd'],apu:['apu-low','source-off','apu-off-bus'],
    air:['duct','duct','air-temp'],pumps:['fuel-qty','hyd','hyd-display'],start:['duct','engine','engine','engine'],
    recover:['duct','duct'],post:['gen','duct','hyd-display'],turn:['parking-brake','transfer-bus','engine'],
    plan:['rte','legs','scratchpad','legs','nd'],manual:['pfd','pfd'],nav:['fma','fma'],vertical:['pfd','pfd','pfd'],
    speed:['fma','pfd'],ap:['pfd','disconnect-lights'],at:['fma','disconnect-lights'],bar:['disconnect-lights','pfd']}
}

function point(aircraft:Aircraft,id:string):Destination {
  const target=allLocateTargets(aircraft).find(t=>t.id===id)!
  return {href:locateHash(aircraft,id)+'/single',label:'点读 · '+target.mark}
}

function skyhawk({chapter,step,issue}:Item):Destination {
  const place=workshopLocation(chapter)
  const cold=segments.find((_,i)=>String(i+1)===chapter)
  const segment=cold??place?.segment
  const action=step && segment?.steps[step-1]
  if(!segment || step!==undefined && !action) return {href:'#/hangar/c172',label:'查看 C172 机型'}
  const start=cold?coldStarts[Number(chapter)-1]:workshopStarts[place!.segment.id]
  const note=issue==='state'?'先核对起点。'+start:undefined
  if(action) {
    const {spot}=action
    let id=cards[spot]
    if(!id) return {href:positionLink({aircraft:'c172',chapter,step}).href,label:'查看本步图解',
      note:(note??'')+'本步没有对应的座舱控件，按游戏画面核对。'}
    if(issue==='find' || issue==='read') {
      if(chapter==='2' && step===1) id='03'
      if(chapter==='2' && step===5 || chapter==='5' && step===2) id='amps'
      if(place?.card.id.startsWith('mfd-') && step===2) id='Bus2'
      if(chapter==='workshop/com2-a' && step===1) id='COM'
      if(issue==='read') {
        if(chapter==='3' || chapter==='5' || place && place.segment.id!=='cold') id=readings[spot]??id
        if(place?.segment.id==='park' && spot==='mix') id='rpm'
        if(id==='oil-pressure') return point('c172','oil')
        if(id==='rpm' && chapter==='2') return point('c172','rpm')
        if(id==='rpm' && chapter==='4') return {href:'#/cockpit/contrast/rpm/b',label:'判读 · 松匙后的 RPM'}
      }
      const device=findDevices('').find(d=>d.view && deviceId(d)===id)!
      const paper=place?.card.id
      const origin=paper==='comA'||paper==='comB'?'?paper='+paper:''
      return {href:'#/cockpit/locate/'+encodeURIComponent(device.name)+origin,label:(issue==='read'?'判读 · ':'查卡 · ')+device.mark}
    }
  }
  if(cold) return {href:'#/cockpit/drill/cold/'+cold.lesson,label:'补练 · '+lessonTitles[cold.lesson],note}

  const {card,segment:{id,title}}=place!
  if(card.id==='comA'||card.id==='comB') {
    const target=step&&step>=3?'ptt':'com'
    return {href:'#/cockpit/drill/'+card.id+'/'+target,label:'补练 · '+title,note}
  }
  if(card.id!=='turnaround') return {href:card.origin+'/practice',label:'补练 · '+card.title,note}
  const scene=id==='park'?'shutdown':id==='setup' && step && setupScenes[step-1]
  if(scene) return {href:practiceHash(scene),label:'带练 · '+practiceTitle(scene),note}
  const lesson=id==='running'?5:id==='start' && step && (step<=3?3:4)
  if(lesson) return {href:'#/cockpit/drill/cold/'+lesson,label:'补练 · '+lessonTitles[lesson],note}
  return {href:card.origin+'/practice',label:'综合带练 · 从冷舱开始',note:(note??'')+'按顺序练到「'+title+'」。'}
}

export function returnPractice(aircraft:Aircraft,item:Item):Destination {
  if(aircraft==='c172') return skyhawk(item)
  const {chapter,step,issue}=item
  const guide=(aircraft==='a320'?a320Guide:maxGuide).find(c=>c.id===chapter)
  const control=step && guide?.steps[step-1]?.[0]
  if(!guide || step!==undefined && !control) return {href:'#/hangar/'+aircraft+'/reference',label:'查看座舱面板索引'}
  const prefix='#/cockpit/'+aircraft
  const note=issue==='state'?'先核对起点。'+guide.goal:undefined
  if(!control || issue!=='find' && issue!=='read') {
    if(chapter==='seat') return {href:prefix+'/walk',label:'认识座舱',note}
    let lesson=lessons[aircraft][chapter]
    if(aircraft==='a320') {
      if(chapter==='apu' && step===4) lesson='systems/bleed'
      if(chapter==='services' && step) lesson=step<=2?'systems/pumps':'systems/lights'
    } else {
      if(chapter==='air' && step) lesson=step===1?'systems/bleed':'systems/packs'
      if(chapter==='recover' && step) lesson=step===1?'engines/left':'engines/right'
      if(chapter==='radio' && step) lesson=step===1?'avionics/radio-A':'avionics/radio-B'
      if(chapter==='code' && step) lesson=step===1?'avionics/atc-A':'avionics/atc-B'
      if(chapter==='plan' && step===4) lesson='avionics/A'
    }
    if(lesson) return {href:prefix+'/learn/'+lesson,label:'带练 · '+guide.title,note}
  }
  let id=control || panels[aircraft][chapter]
  if(issue==='read' && step) {
    id=instruments[aircraft][chapter]?.[step-1]??id
    // FMA 的单项读点只练横向栏，SD 的单项读点只练电气页。
    if(chapter==='power' && ['voltage-1','ext-pwr','sd','meters','ground-available'].includes(id) ||
      id==='duct' || id==='fma' && (chapter==='heading' || chapter==='nav')) return point(aircraft,id)
  }
  const card=(aircraft==='a320'?airbus:boeing).find(c=>c.id===id)!
  return {href:prefix+'/lookup/'+card.id,label:(issue==='read'?'判读 · ':'查卡 · ')+card.label,note}
}
