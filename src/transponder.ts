import type { Command } from './panelState'

export type Transponder = {
  code:string
  immediate?:boolean
  mode:'STBY'|'ON'|'ALT'
  page:'home'|'mode'|'code'
  draft:string
  timeout:number
  ident:number
}

export const standby:Transponder={code:'1200',mode:'STBY',page:'home',draft:'',timeout:0,ident:0}

// PFD 实体键从左向右编号。保留空位，显示、鼠标和键盘共用同一套映射。
export const softkeys={
  home:['','INSET','','PFD Opt','OBS','CDI','DME','XPDR','Ident','TMR','NRST','Alerts'],
  options:['','','','','','','','','ALT Units','STD Baro','Back','Alerts'],
  units:['','','','','','IN','HPA','','','','Back','Alerts'],
  mode:['','','STBY','ON','ALT','','VFR','Code','Ident','','Back','Alerts'],
  code:['0','1','2','3','4','5','6','7','Ident','BKSP','Back','Alerts']
} as const

export function pfdKey(page:keyof typeof softkeys,key:number) {
  if (page==='units' || page==='options' || page==='home' && (key===4 || key===6)) return {type:'PFD',key} as const
  return softkeys[page][key-1]==='NRST'
    ? {type:'FMS',screen:'display',action:'nrst',steps:1} as const
    : {type:'XPDR',key} as const
}

export function pressKey(x:Transponder,key:number):Transponder {
  const label=softkeys[x.page][key-1]
  switch (label) {
    case 'XPDR': return {...x,page:'mode'}
    case 'Code': return {...x,page:'code'}
    case 'Back': return {...x,page:x.page==='code'?'mode':'home',draft:'',timeout:0}
    case 'Ident': return x.page==='code' || x.mode==='STBY'?x:{...x,page:'home',draft:'',timeout:0,ident:180}
    case 'STBY': case 'ON': case 'ALT':
      return x.mode===label?x:{...x,mode:label,ident:label==='STBY'?0:x.ident}
    case 'BKSP': return x.draft?{...x,draft:x.draft.slice(0,-1),timeout:100}:x
    default:
      if (x.page!=='code' || x.draft.length===4 || !/^[0-7]$/.test(label)) return x
      const draft=x.draft+label
      if (x.immediate && draft.length===4) return {...x,code:draft,page:'mode',draft:'',timeout:0}
      return {...x,draft,timeout:draft.length===4?50:100}
  }
}

export function advanceXpdr(x:Transponder,ticks:number):Transponder {
  if (!x.timeout && !x.ident) return x
  const ident=Math.max(0,x.ident-ticks)
  if (x.timeout && ticks>=x.timeout)
    return {...x,ident,code:x.draft.length===4?x.draft:x.code,page:'home',draft:'',timeout:0}
  return {...x,ident,timeout:Math.max(0,x.timeout-ticks)}
}

export function registeredCode(before:Transponder,after:Transponder,input?:Command) {
  if (!input) return before.draft.length===4 && after.page==='home' && after.code===before.draft
  return input.type==='XPDR' && before.page==='code' && before.draft.length===3 && input.key>=1 && input.key<=8 &&
    after.page==='mode' && after.code===before.draft+(input.key-1)
}
