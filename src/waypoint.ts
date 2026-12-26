export type WaypointScene='waypoint'|'waypoint-alt'
export const isWaypointScene=(scene:string):scene is WaypointScene=>scene==='waypoint' || scene==='waypoint-alt'

export type Waypoint={id:string;x:number;y:number;nm:string;facility:string;city:string;airport:boolean}
export function point(id:string,x:number,y:number,facility='',city='',airport=false):Waypoint {
  return {id,x,y,nm:Math.hypot(x,y).toFixed(1),facility,city,airport}
}

// 地图、NRST 和输入窗口共用同一停机原点、距离和标识。未编入地点资料的点只按标识查找。
export const airportPoints=[
  {...point('SIMA',0,0,'BASE','BAY',true),frequency:122700},
  {...point('SIMB',-5,3.9,'LAKE','ELM',true),frequency:120825},
  {...point('SIMC',14,-9,'HILL','PINE',true),frequency:124850}
]
export const waypoints=[
  ...airportPoints,point('ABC',-8,-5,'WEST','ADA'),point('ACD',12,7,'EAST','ADA'),
  point('VIDRA',-4.6,-3.4),point('SILON',3,-3.5),point('KEMUR',4,4.3),point('DELVA',-7,-18),
  point('SIMD',-19,11,'','',true),point('MABIX',11,15),point('SIME',-39,-28,'','',true),
  point('CELAN',-42,34),point('SIMF',43,26,'','',true),point('PEMOR',28,-31),point('VADIN',-3,-58)
]

export const fields=['id','facility','city'] as const
export const fieldLabels=['IDENT','FACILITY','CITY']
export const alphabet=' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
export type WaypointEntry={
  target:Waypoint|null
  field:number
  cursor:boolean
  slot:number
  text:string
  menu:number|null
  source:'list'|'preset'|'input'|'menu'
}
export function waypointEntry(target:Waypoint|null,source:WaypointEntry['source']):WaypointEntry {
  return {target,source,field:0,cursor:true,slot:0,text:'',menu:null}
}

export function matchLabel({field,text,target}:WaypointEntry) {
  const key=fields[field]
  if (!text) return ''
  const matches=waypoints.filter(w=>w[key].startsWith(text))
  if (!target) return matches.length?matches.length+' FOUND':'NO MATCH'
  return matches.length>1?(matches.findIndex(w=>w.id===target.id)+1)+' / '+matches.length:''
}

// 按经过的每一格计算。经过同名记录时，快速拖动与逐格旋转得到相同结果。
export function turnWaypoint(entry:WaypointEntry,ring:'inner'|'outer',steps:number):WaypointEntry {
  const e={...entry}
  const by=Math.sign(steps)
  const move=(value:number,max:number)=>Math.max(0,Math.min(max,value+steps))
  if (e.menu!==null) {
    e.menu=move(e.menu,waypoints.length-1)
    return e
  }
  if (ring==='outer') {
    if (e.text) e.slot=move(e.slot,Math.min(e.text.length,4))
    else e.field=move(e.field,fields.length-1)
    return e
  }
  const key=fields[e.field]
  for (let n=0;n<Math.abs(steps);n++) {
    if (!e.text && by<0) {
      e.menu=0
      break
    }
    if (e.target && e.text && e.slot===e.text.length-1) {
      const same=waypoints.filter(w=>w[key]===e.text)
      const next=same[same.findIndex(w=>w.id===e.target?.id)+by]
      if (next) {
        e.target=next
        continue
      }
    }
    const i=alphabet.indexOf(e.text[e.slot]??' ')
    const letter=alphabet[(i+by+alphabet.length)%alphabet.length]
    e.text=(e.text.slice(0,e.slot)+letter+e.text.slice(e.slot+1)).trimEnd()
    e.slot=Math.min(e.slot,e.text.length)
    const reverse=by<0 && e.slot===e.text.length-1
    e.target=e.text?waypoints.filter(w=>w[key]===e.text).at(reverse?-1:0)??null:null
    e.source='input'
  }
  return e
}
