import { avionicsReadings, type Avionics } from './avionics'

type Key=Pick<KeyboardEvent,'key'|'code'|'altKey'|'shiftKey'|'ctrlKey'|'metaKey'>
export function keyToNode(panel:string,e:Key) {
  if(e.ctrlKey || e.metaKey) return
  const key=e.key
  if(panel==='mcdu') {
    if(/^Digit[1-6]$/.test(e.code) && (e.altKey || e.shiftKey)) return 'mcdu-'+(e.altKey?'r':'l')+e.code.slice(-1)
    if(e.altKey) return
    if(/^[a-z0-9]$/i.test(key)) return 'mcdu-'+key.toLowerCase()
    if(key==='/') return 'mcdu-slash'
    if(key==='.') return 'mcdu-dot'
    if(key===' ') return 'mcdu-space'
    if(key==='Backspace') return 'mcdu-clr'
  }
  if(panel==='xpdr' && !e.altKey && !e.shiftKey) {
    if(/^[0-7]$/.test(key)) return 'xpdr-'+key
    if(key==='Backspace') return 'xpdr-clr'
  }
}

export const keyLabels:Record<string,string>={
  'bat-1':'BAT 1','bat-2':'BAT 2','ext-pwr':'EXT PWR',efb:'EFB','efb-power':'EFB 电源',
  pfd:'PFD',nd:'ND',mcdu:'MCDU','mcdu-data':'DATA','mcdu-init':'INIT','mcdu-f-pln':'F-PLN',
  'mcdu-clr':'MCDU CLR','mcdu-slash':'MCDU /','mcdu-space':'MCDU SP','mcdu-dot':'MCDU .','mcdu-sign':'MCDU +/-',
  rmp:'ACTIVE','rmp-stby':'STBY/CRS','rmp-on':'RMP 电源','rmp-vhf1':'VHF1','rmp-vhf2':'VHF2',
  'rmp-outer':'RMP 外圈','rmp-inner':'RMP 内圈','rmp-swap':'双箭头',
  xpdr:'ATC','xpdr-switch1':'ATC 模式','xpdr-clr':'ATC CLR'
}
for(const side of ['l','r']) for(let line=1;line<=6;line++) keyLabels['mcdu-'+side+line]='MCDU '+side.toUpperCase()+line
for(const char of 'abcdefghijklmnopqrstuvwxyz0123456789') keyLabels['mcdu-'+char]='MCDU '+char.toUpperCase()
for(const digit of '01234567') keyLabels['xpdr-'+digit]='ATC '+digit

export function feedback(id:string,s:Avionics,previous?:Avionics,legacy=false) {
  const label=keyLabels[id]+' · '
  switch(id) {
    case 'bat-1':return label+(s.bat1?'AUTO':'OFF')
    case 'bat-2':return label+(s.bat2?'AUTO':'OFF')
    case 'ext-pwr':return label+(s.externalInUse?'ON':s.externalAvailable?'AVAIL':'无外电')
    case 'advance':return '显示自检结束'
    case 'gpu':return s.externalAvailable?'地面电源可用':'地面电源已撤去'
    case 'efb-power':return label+(s.tablet?'ON':'OFF')
    case 'rmp-on':return label+(s.radioOn?'ON':'OFF')
    case 'xpdr-switch1':return label+s.mode
  }
  const i=avionicsReadings(s)
  if(!i) return label+(s.selfTest?'SELF TEST':'未受电')
  if(id.startsWith('rmp')) return label+(s.radioOn?'VHF'+s.vhf+' · '+i.active+' / '+i.standby:'OFF')
  if(id.startsWith('mcdu')) {
    if(s.message) return label+i.page+' · '+s.message
    const result=label+i.page+(i.scratchpad?' · '+i.scratchpad:'')+(id==='mcdu'?' · 已点读':'')
    if(i.page!=='F-PLN' && i.page!=='TMPY F-PLN' && i.page!=='DEPARTURES') return result
    const sid=s.pendingChange?'临时 SID '+s.pendingChange:'有效 SID '+s.activePlan.sid
    return result+' · '+sid+(i.page==='DEPARTURES'?'':' · TO '+(i.preview??i.to))
  }
  if(id.startsWith('xpdr')) {
    if(legacy) return label+i.code+' · '+s.mode
    const action=/^xpdr-[0-7]$/.test(id) && !s.editingCode && previous?.digits.length!==3?' · 先按 CLR 清旧码':
      s.editingCode?(s.digits?' · 草稿':' · 待输入'):id==='xpdr'?'':' · 已提交'
    return label+i.code+' · '+s.mode+action
  }
  if(id==='efb' && !s.tablet) return label+'OFF'
  if(id==='pfd') return label+'QNH '+s.brief.qnh
  if(id==='nd') return label+i.to
  return label+'已点读'
}
