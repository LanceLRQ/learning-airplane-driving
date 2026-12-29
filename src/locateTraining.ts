import { boeingTargets } from './boeingTargets'
import { airbusTargets } from './airbusTargets'
import { c172Targets } from './c172Targets'

export const locateAircraft={c172:'C172 G1000',a320:'A320neo','737':'737 MAX 8'}
export type LocateAircraft=keyof typeof locateAircraft
export const locateLevels={beginner:'入门',familiar:'熟悉',independent:'独立'}
export type LocateLevel=keyof typeof locateLevels
export type LocateTarget={id:string;card:string;setup?:string;name:string;mark:string;region:string;goal:string;symptom:string}
export const locateTargets:Record<LocateAircraft,LocateTarget[]>={
  c172:[
    {id:'beacon',card:'Beacon',name:'防撞信标灯',mark:'BCN',region:'电源面板下方的灯光开关排',goal:'接通信标灯。',symptom:'主电源已接通，垂尾的红色防撞信标还没有亮。请接通它。'},
    {id:'heading',card:'Heading',name:'预选航向旋钮',mark:'HDG',region:'机长左屏边框',goal:'把预选航向顺时针调大一格。',symptom:'需要把预选航向顺时针调大一格，请在机长显示器上操作。'},
    {id:'rpm',card:'rpm',name:'发动机转速',mark:'RPM',region:'副屏左侧发动机栏',goal:'点读转速。',symptom:'发动机已经停转。请在副屏上找出能直接确认转速的读数。'},
    {id:'airspeed',card:'06',name:'备用空速表',mark:'AIRSPEED · KNOTS',region:'发动机控制上方的三只备用圆表',goal:'点出这只机械表。',symptom:'如果主屏无法显示速度，哪只备用仪表仍能供你观察空速？点出表面。'}
  ],
  a320:[
    {id:'bat-1',card:'bat-1',name:'一号电瓶按钮',mark:'BAT 1',region:'顶板电气区',goal:'将一号电瓶选回 AUTO。',symptom:'一号电瓶还显示白色 OFF。请恢复其自动连接。'},
    {id:'hdg',card:'hdg',name:'航向旋钮',mark:'HDG',region:'遮光板 FCU',goal:'顺时针增加一格预选航向。',symptom:'保持当前引导方式，把横向预选值向右调一格。'},
    {id:'voltage-1',card:'bat-1',name:'一号电瓶电压窗',mark:'BAT 1 · V',region:'顶板一号电瓶键左侧',goal:'点读一号电瓶电压。',symptom:'要核实一号电瓶的直流电压，请直接读窗，保持电瓶当前的接通状态。'},
    {id:'pedals',card:'pedals',name:'机长方向舵脚蹬',mark:'RUDDER PEDALS',region:'机长脚舱',goal:'辨认方向舵脚蹬。',symptom:'需要找到机长用双脚控制偏航的位置。点出脚下的实物。'}
  ],
  '737':[
    {id:'bat-guard',card:'bat-guard',name:'电瓶开关护盖',mark:'BAT',region:'顶板电气区',goal:'翻开电瓶开关的护盖。',symptom:'电瓶拨杆被护盖挡住。先打开护盖，保留拨杆当前档位。'},
    {id:'heading',card:'heading',name:'预选航向旋钮',mark:'HEADING',region:'遮光板 MCP',goal:'顺时针增加一格预选航向。',symptom:'航向窗口的预选值需要向右调一格，请操作对应旋钮。'},
    {id:'meters',card:'meters',name:'顶板电气表',mark:'AC / DC',region:'顶板电气区',goal:'点读电气表，核对直流电压。',symptom:'需要知道直流侧当前电压，请从顶板的数字窗取证。'},
    {id:'tiller',card:'tiller',name:'机长前轮转向手轮',mark:'L / 0 / R',region:'机长侧台',goal:'辨认前轮转向手轮。',symptom:'地面低速转弯时，机长手边哪件机构控制前轮？点出实物。'}
  ]
}

export const extraTargets:Record<LocateAircraft,LocateTarget[]>={c172:c172Targets,a320:airbusTargets,'737':boeingTargets}
export function allLocateTargets(aircraft:LocateAircraft) {
  return [...locateTargets[aircraft],...extraTargets[aircraft]]
}

export function locateHash(aircraft:LocateAircraft,target?:string) {
  return '#/locate-training/'+aircraft+(target?'/'+target:'')
}
export function locateRoute(hash:string) {
  const match=/^#\/locate-training\/(c172|a320|737)(?:\/([a-z0-9-]+)(?:\/(independent|single))?)?$/.exec(hash)
  if(!match) return
  const aircraft=match[1] as LocateAircraft,target=match[2]
  if(!target || allLocateTargets(aircraft).some(t=>t.id===target)) return {aircraft,target,single:match[3]==='single'||undefined,independent:match[3]==='independent'||undefined}
}

export type LocateRecord={aircraft:LocateAircraft;target:string;level:LocateLevel;correct:boolean;first?:boolean;at:number}
type LocalStore=Pick<Storage,'getItem'|'setItem'>
const key=(extra:boolean)=>'learning-airplane-driving:locate-'+(extra?'extra:':'training:')
export function validLocateRecord(aircraft:LocateAircraft,r:LocateRecord,extra=false):boolean {
  return !!r && r.aircraft===aircraft && (extra?extraTargets:locateTargets)[aircraft].some(t=>t.id===r.target)
    && (r.first===undefined || typeof r.first==='boolean')
    && Object.hasOwn(locateLevels,r.level) && typeof r.correct==='boolean' && Number.isSafeInteger(r.at) && r.at>0 && r.at<=8.64e15
}
export function readLocateHistory(aircraft:LocateAircraft,storage?:LocalStore,extra=false):LocateRecord[] {
  try {
    const data:unknown=JSON.parse((storage??localStorage).getItem(key(extra)+aircraft)??'[]')
    return Array.isArray(data)?data.filter(r=>validLocateRecord(aircraft,r,extra)).slice(0,80):[]
  } catch {return []}
}
export function recordLocate(record:LocateRecord,storage?:LocalStore) {
  try {
    const store=storage??localStorage
    const extra=extraTargets[record.aircraft].some(item=>item.id===record.target)
    const history=[record,...readLocateHistory(record.aircraft,store,extra)]
    if(history.length>80) {
      // 只练一题时，先淘汰最早的重复记录，留住每题最近一次独立通过或未解决误点。
      const evidence=new Set<string>()
      let discard=0
      history.forEach((item,index)=>{
        if(evidence.has(item.target) || item.correct && item.level!=='independent') discard=index
        else evidence.add(item.target)
      })
      history.splice(discard,1)
    }
    store.setItem(key(extra)+record.aircraft,JSON.stringify(history))
    return true
  } catch {return false}
}
