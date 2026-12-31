import type { ReactNode } from 'react'
import { ZoomIn } from 'lucide-react'
import type { View } from './Cockpit'
import type { ClassroomLevel } from '../classroom'
import './reading.css'

type Aircraft='a320'|'737'
type Item={id:string;label:string;name:string;classroom:ClassroomLevel}
export type ReadingView={status?:string;view?:View;covered?:boolean;focus:(view:View)=>void}

const groups={
  a320:[
    ['ext-pwr','sd','pfd','gpu'],['bat-1','bat-2','elec','sd'],['apu-master','apu-start','apu-bleed','apu-gen'],
    ['eng-mode','eng-1','eng-2','ewd'],['apu-bleed','eng-mode','sd'],['fma','hdg','fcu','pfd'],
    ['pedals','tiller','sidestick'],['ecam','sd','ewd'],['mcdu','f-pln','nd'],['rmp','acp','xpdr']
  ],
  '737':[
    ['grd-pwr','ground-available','transfer-bus','source-off','pfd'],['bat-guard','bat','meters'],
    ['meters','ground-available','grd-pwr'],['apu-gen','apu-off-bus','apu','source-off'],
    ['duct','apu-bleed','packs','isolation'],['engine-start','start-levers','duct','engine'],
    ['heading','hdg-sel','fma','pfd'],['pedals','tiller','wheel'],['cdu','legs','exec','nd'],['rtp','acp','xpdr']
  ]
}
const lessons:Record<Aircraft,[string,string,string[]][]>={
  a320:[
    ['上电对照','power/available',['ext-pwr','bat-1','bat-2','elec','sd','pfd','gpu']],
    ['地面能源','systems/cold',['apu-master','apu-start','apu-bleed','apu-gen','ecam']],
    ['双发与关车','engines/cold',['eng-mode','eng-1','eng-2','ewd']],
    ['RMP 换频','avionics/radio-B',['rmp']],
    ['FCU 与模式','modes/track-A',['hdg','fma','fcu','ap','fd']],
    ['航电输入','avionics/init-A',['mcdu','init']],
    ['修改离场','avionics/route-B',['f-pln','nd']]
  ],
  '737':[
    ['地面供电','power/available',['bat-guard','bat','meters','ground-available','grd-pwr','source-off','transfer-bus','pfd']],
    ['地面系统','systems/generator',['apu','apu-gen','apu-off-bus']],
    ['气源与管压','systems/bleed',['duct','apu-bleed','isolation','packs']],
    ['双发与关车','engines/ready',['engine-start','start-levers','engine']],
    ['VHF 2 监听','avionics/radio-B',['rtp','acp']],
    ['MCP 与模式','modes/nav',['fma','mcp','heading','hdg-sel','lnav']],
    ['航电输入','avionics/A',['cdu','legs','exec','nd']]
  ]
}

export function ReadingDetails({compact,children}:{compact:boolean;children:ReactNode}) {
  return compact?<details><summary>位置、用法与限制</summary>{children}</details>:children
}

export function ReadingMap({children}:{children:ReactNode}) {
  return <div className="air-map"><span>上</span><span>左</span>{children}<span>右</span><span>下</span></div>
}

export function ReadingActions({aircraft,id,controls,choose,cockpit,term}:{
  aircraft:Aircraft;id:string;term?:string;controls:Item[];choose:(id:string)=>void;cockpit?:ReadingView
}) {
  const item=controls.find(c=>c.id===id)!
  const related=new Set(groups[aircraft].filter(group=>group.includes(id)).flat())
  related.delete(id)
  const lesson=lessons[aircraft].find(([, ,ids])=>ids.includes(id))
  const absent=item.classroom==='未装'||id==='checklists'||id==='tablet'
  // 页面、信息栏或设备组只落到承载它们的屏幕或面板，不宣称能点中某行读数。
  const area=aircraft==='a320'?['gpu','send','payload','engine-avail','man-start'].includes(id)
    ||id==='fma'&&!cockpit?.view?.offset?.[0]:
    ['du','seat','fuel-qty','hyd-display','engine','start-valve','ident','pos-init','fma'].includes(id)
    ||id==='mcp'&&!cockpit?.view?.node||(id==='erase'||id==='scratchpad')&&cockpit?.view?.node==='cdu'
    ||cockpit?.covered
  const view=cockpit?.view
  return <div className="air-reading-actions">
    {cockpit&&<p className="air-reading-state">当前 · {absent?'没有对应的三维实物':cockpit.status??(item.classroom==='仅辨认'?'只辨认位置，不演示功能':'本卡未列出读数，请按课堂要求查看实物')}</p>}
    <div className="air-reading-links">
      {!absent&&(cockpit?view&&<button title={area?'靠近所在区域':'靠近实物'} onClick={()=>cockpit.focus({...view})}><ZoomIn/>{area?'查看所在区域':'定位实物'}</button>:
        <a href={'#/cockpit/'+aircraft+'/lookup/'+id+(term?'?q='+encodeURIComponent(term):'')}>在三维座舱查看</a>)}
    </div>
    {!!related.size&&<div className="air-reading-links" role="group" aria-label="关联控件">
      <span>对照</span>
      {[...related].map(key=>{
        const other=controls.find(c=>c.id===key)!
        return <button key={key} onClick={()=>choose(key)} title={other.label+' · '+other.name}>
          查{cockpit?other.label:other.name}
        </button>
      })}
    </div>}
    {lesson&&<a href={'#/cockpit/'+aircraft+'/learn/'+lesson[1]} target="_blank" rel="noopener">另开课堂 · {lesson[0]}</a>}
  </div>
}
