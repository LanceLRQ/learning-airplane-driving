import { systemIndications, type Systems } from './systems'
import { engineReadings, isEngines } from './engines'
import { avionicsReadings, departures, isAvionics } from './avionics'
import { drawBrief, drawDigits, drawTerminal } from './avionicsDisplay'
import { isModes, modeEngineReadings } from './modes'
import { drawFcu, drawModePfd } from './modesDisplay'
import { drawSystemPage } from './systemDisplay'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { powerBuses, powerIndications, type PowerState } from './power'

// 认识座舱采用通电后的固定示意。上电练习只显示自检和指定证据页。
export function displayPage(name:string,walk:boolean,flight=false) {
  if(flight && walk && name==='right-pfd') return name
  const id=name.replace(/^right-/,'')
  if(id==='sd') return id
  if(!walk) return ['nd','pfd','ewd'].includes(id)?'test':undefined
  return ['nd','pfd','ewd','isis','clock','fcu','qnh','mcdu','efb','rmp','rmp-stby','xpdr','rud-trim-read'].includes(id)?id:undefined
}

// 课堂冻结画面。PFD 自检不能证明供电来源，SD 单独标出当前交流来源。
export function display(name:string,state:PowerState,systems?:Systems) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=768
  const c=canvas.getContext('2d')!
  const {source}=powerIndications(state)
  const avionics=systems && isAvionics(systems)?systems:undefined
  const panel=avionics && avionicsReadings(avionics)
  const qnh=String(avionics?.brief.qnh??1013)
  const engines=systems && isEngines(systems)?systems:undefined
  const flight=systems && isModes(systems)?systems:undefined
  const green='#65ff8b',blue='#55ecff',white='#f0f3fd',amber='#ffc25f'
  c.textAlign='center'
  c.fillStyle='#080d17'
  c.fillRect(0,0,768,768)
  function label(text:string,x:number,y:number,size=28,color=white) {
    c.font=avionics||flight?'500 '+size+'px Menlo, Consolas, monospace':'600 '+size+'px monospace'
    c.fillStyle=color
    c.fillText(text,x,y)
  }
  function line(x:number,y:number,dx:number,dy:number,color=green) {
    c.beginPath()
    c.strokeStyle=color
    c.lineWidth=3
    c.moveTo(x,y)
    c.lineTo(x+dx,y+dy)
    c.stroke()
  }
  if(source && name==='sd' && systems && systems.page!=='ELEC') {
    drawSystemPage(c,systems,label,line)
  } else if(source && name==='sd') {
    label('ELEC',384,59,42)
    line(321,68,126,0,white)
    for(const [x,id,on] of [[184,1,state.bat1],[584,2,state.bat2]] as const) {
      c.strokeStyle=white
      c.strokeRect(x-97,106,194,112)
      label('BAT '+id,x,141)
      label(on?'AUTO':'OFF',x,190,34,on?green:amber)
      label('AC '+id,x,346,38,green)
      line(x,373,0,61)
      if(!engines) line(x,434,384-x,0)
    }
    const {bus1,bus2}=powerBuses(state)
    const sources:[number,string][] = engines?[[184,bus1!],[584,bus2!]]:[[384,source]]
    for(const [x,id] of sources) {
      line(x,434,0,67)
      c.strokeStyle=white
      c.strokeRect(x-137,501,274,147)
      label(id,x,554,41,green)
      label('115 V',x,592,28,blue)
      label('400 HZ',x,628,28,blue)
    }
    line(10,690,748,0,white)
    label('TAT +14 °C',164,740,26)
    label('13 H 42',384,740,26,green)
    label('GW -- KG',608,740,26)
  } else if(source && (name==='pfd'||name==='right-pfd'||name==='isis')) {
    // 地面固定示意。留空 FMA，不暗示 AP 或 A/THR 已接通。
    const yellow='#ffde45'
    if(!flight && name==='pfd') {
      for(const x of [158,345,503,624]) line(x,15,0,99,white)
      line(12,116,744,0,white)
      label('00100',606,174,29,blue)
    }
    c.save()
    c.beginPath()
    c.arc(350,398,206,0,Math.PI*2)
    c.clip()
    c.fillStyle='#217bc0'
    c.fillRect(142,190,416,209)
    c.fillStyle='#864525'
    c.fillRect(142,399,416,208)
    line(143,398,414,0,white)
    for(let i=-9;i<=9;i++) {
      if(i===0) continue
      const w=i%4===0?108:i%2===0?64:29
      line(350-w/2,398-19*i,w,0,white)
      if(i%4===0) for(const x of [271,429]) label(String(Math.abs(i)*2.5),x,406-19*i,23)
    }
    for(const d of [-60,-45,-30,-20,-10,0,10,20,30,45,60]) {
      const a=d*Math.PI/180
      line(350+195*Math.sin(a),398-195*Math.cos(a),14*Math.sin(a),-14*Math.cos(a),white)
    }
    for(const x of [237,463]) {
      line(x-53,398,106,0,yellow)
      line(x+(x>350?-53:53),398,0,21,yellow)
    }
    c.fillStyle=yellow
    c.fillRect(342,390,16,16)
    c.restore()
    if(flight) drawModePfd(c,flight,label,line,name)
    else {
      c.fillStyle='#404850'
      for(const x of [24,569]) c.fillRect(x,208,105,382)
      for(let i=-6;i<=6;i++) {
        const y=398+i*31
        line(570,y,17,0,white)
        if(i%2===0) label(String(100-i*50),627,y+8,25)
        if(i<0) {
          line(105,y,24,0,white)
          if(i%2===0) label(String(20-i*5),66,y+8,25)
        }
        line(703,y,16,0,white)
      }
      c.fillStyle='#030912'
      c.fillRect(571,371,114,54)
      label('00100',630,407,32,green)
      line(688,397,58,0)
      // 停机示例无可读空速。最低标注刻度在指针上方，地速另看 ND。
      label('---',66,406,29,white)
      line(100,396,42,0,yellow)
      label('QNH '+qnh,605,637,28,blue)
      line(145,652,410,0,white)
      for(let i=-8;i<=8;i++) {
        line(350+25*i,652,0,i%2===0?22:11,white)
        if(i%2===0) label(String((36+i/2)%36).padStart(2,'0'),350+25*i,702,27)
      }
      line(350,631,0,51,yellow)
    }
  } else if(source && name==='nd') {
    label(flight?'GS '+flight.sample.speed+'   TAS '+flight.sample.speed:'GS  0    TAS ---',158,54,28,green)
    label('--- / ---',102,90,25)
    if(flight) {
      const x=384+(flight.navActive?0:flight.remaining*(flight.sample.phase==='CLB'?11:-11))
      const to=flight.sample.waypoint
      label(to,653,53,41)
      c.setLineDash(flight.navActive?[]:[13,10])
      line(x,651,0,-382)
      c.setLineDash([])
      c.strokeStyle=green
      c.strokeRect(x-7,262,14,14)
      label(to,x+68,259,31,green)
    } else if(panel && avionics) {
      label(panel.to,653,53,41)
      const {pendingChange,activePlan}=avionics
      for(const sid of [activePlan.sid,pendingChange]) {
        if(!sid) continue
        const {x,y,to}=departures[sid]
        const color=sid===pendingChange?'#ffe13d':green
        c.setLineDash(sid===pendingChange?[12,6]:[])
        line(384,620,x-384,y-620,color)
        if(sid!=='NONE') line(x,y,384-x,267-y,color)
        c.setLineDash([])
        c.strokeStyle=color
        c.strokeRect(x-7,y-7,14,14)
        const tx=x===384?x:x+(x<384?-1:1)*68
        c.fillStyle='#080d17'
        c.fillRect(tx-54,y-43,108,36)
        label(to,tx,y-14,32,color)
      }
      if(activePlan.sid!=='NONE' && pendingChange!=='NONE') label('DELTA',384,253,30,green)
    } else label('ARC',685,51,31,blue)
    for(const r of [131,262,393,524]) {
      c.beginPath()
      c.strokeStyle=r===524?white:'#7c899f'
      c.lineWidth=2
      c.arc(384,652,r,Math.PI,Math.PI*2)
      c.stroke()
      if(!panel || r!==524) label(String(r/131*10),405+r*.43,653-r*.9,24,blue)
    }
    for(let i=-9;i<=9;i++) {
      const a=i*Math.PI/18
      const x=Math.sin(a),y=-Math.cos(a)
      line(384+x*519,652+y*519,x*20,y*20,white)
      if(i%3===0) label(String((36+i+Math.round((flight?.heading??0)/10))%36).padStart(2,'0'),384+x*559,663+y*559,29)
    }
    line(384,620,0,75,'#ffdf51')
    line(342,654,84,0,'#ffdf51')
    line(368,689,32,0,'#ffdf51')
    label('VOR1',83,721,25,white)
    label('VOR2',689,721,25,white)
  } else if(source && name==='ewd') {
    const readings=flight?modeEngineReadings(flight):engines && engineReadings(engines)
    for(const [x,column] of [[194,readings?.left],[570,readings?.right]] as const) {
      for(const [y,value,maximum] of [[144,column?.n1,110],[323,column?.egt,1000]] as const) {
        c.beginPath()
        c.strokeStyle=column?white:amber
        c.lineWidth=4
        c.arc(x,y,101,Math.PI,Math.PI*1.99)
        c.stroke()
        if(value!==undefined) {
          for(let j=0;j<=10;j++) {
            const a=Math.PI*(1+j/10)
            const length=j%5===0?12:6
            line(x+101*Math.cos(a),y+101*Math.sin(a),-length*Math.cos(a),-length*Math.sin(a),white)
          }
          const angle=Math.PI*(1+value/maximum)
          line(x,y,109*Math.cos(angle),109*Math.sin(angle))
        }
        label(value===undefined?'XX':value.toFixed(y===144?1:0),x+44,y-5,38,column?green:amber)
      }
      if(column?.avail) label('AVAIL',x,191,35,green)
      label(column?column.n2.toFixed(1):'XX',x,388,32,column?green:amber)
      label(column?String(column.ff):'XX',x,440,32,column?green:amber)
    }
    for(const [t,y] of [['N1',118],['EGT',295],['N2',388],['FF',440]] as const) label(t,384,y,32)
    if(engines) {
      for(const [t,y] of [['%',149],['°C',325],['%',415]] as const) label(t,384,y,22,blue)
      label(engines.flap1?'1+F':'0',583,523,34,green)
      label('S',479,523,24,blue)
      label('F',685,523,24,blue)
      for(const side of [-1,1]) {
        line(583+side*42,505,side*29,0,white)
        if(engines.flap1) line(583+side*71,505,side*18,17)
      }
    }
    label('KG/H',384,471,22,blue)
    if(systems) {
      const indications=systemIndications(systems)
      label('FOB',76,524,30)
      label(String(indications.fob),188,524,33,green)
      label('KG',278,524,26,blue)
      for(const memo of indications.memos) {
        const left=memo==='SEAT BELTS'
        label(memo,left?146:596,left?604:memo==='IGNITION'?692:648,32,green)
      }
    } else label('FOB :  ----  KG',170,524,30)
    line(14,547,740,0,white)
    line(467,547,0,202,white)
    if(!engines || engines.brake) label('PARK BRK',596,604,32,green)
    if(engines?.armed) label('GND SPLRS ARMED',196,648,32,green)
  } else if(panel && avionics && name==='mcdu') {
    drawTerminal(c,avionics)
  } else if(panel && avionics && name==='efb') {
    if(avionics.tablet) drawBrief(c,avionics)
  } else if(source && name==='mcdu') {
    label('A/C STATUS',384,51,43)
    c.textAlign='left'
    for(const [i,[t,v]] of [['AIRCRAFT','A320NEO'],['ENG','LEAP-1A26'],['ACTIVE DATA BASE','----  /  ----'],['SECOND DATA BASE','----  /  ----'],['CHG CODE','[    ]']].entries()) {
      label(t,50,112+i*107,27)
      label(v,24,157+i*107,44,i===4?blue:green)
    }
    label('PERF FACTOR',489,533,26)
    label('+0.0',609,578,41,green)
    label('SOFTWARE>',506,651,37)
    line(18,681,734,0,'#374354')
  } else if(source && name==='efb') {
    c.fillStyle='#192232'
    c.fillRect(0,0,164,768)
    c.fillRect(194,129,545,238)
    c.fillRect(194,409,545,275)
    c.textAlign='left'
    label('A320neo',216,76,37)
    for(const [j,s] of ['DASHBOARD','GROUND','PAYLOAD','TAKEOFF','LANDING','OPTIONS'].entries())
      label(s,15,84+j*109,22,j===(engines?1:0)?amber:white)
    if(engines) {
      label('GROUND',226,182,31,amber)
      label('DOORS',226,252,30)
      label('CLOSED',508,252,30,green)
      label('PARK BRK',226,320,30)
      label(engines.brake?'ON':'OFF',508,320,30,engines.brake?green:amber)
      label('EQUIPMENT',226,475,31,amber)
      label('GPU',226,552,30)
      label(engines.externalAvailable?'CONNECTED':'DISCONNECTED',381,552,30,green)
    } else for(const [s,y] of [['FLIGHT DETAILS',173],['FROM     ----     TO    ----',249],['FLT NBR  ----',311],['WEATHER',466],['METAR       ----',555],['TAF         ----',616]] as const)
      label(s,225,y,27,y===173||y===466?amber:white)
  } else if(source && name==='fcu') {
    canvas.width=1620
    canvas.height=144
    c.textAlign='center'
    c.fillStyle='#100f0b'
    c.fillRect(0,0,1620,144)
    if(flight) drawFcu(c,flight,label)
    else {
      for(const [x,title,value] of [[166,'SPD','--- •'],[495,'HDG','--- •'],[1103,'ALT','00100'],[1431,'V/S','-----']] as const) {
        label(title,x,44,37,amber)
        label(value,x,119,79,amber)
      }
      label('LAT',374,44,35,amber)
      label('HDG    V/S',778,109,32,amber)
      label('LVL/CH',1260,44,31,amber)
    }
  } else if(source && name==='clock') {
    label('UTC',384,299,80,blue)
    label('13:42:00',384,433,116)
  } else if(source && name==='qnh') {
    label('QNH',513,225,160,amber)
    label(qnh,384,656,298,amber)
  } else if(panel && ['xpdr','rmp','rmp-stby'].includes(name)) {
    drawDigits(c,(name==='xpdr'?panel.code:name==='rmp'?panel.active:panel.standby)??'')
  } else if(source && ['xpdr','rmp','rmp-stby','rud-trim-read'].includes(name)) {
    const value=name==='xpdr'?'7000':name==='rmp'?'122.800':name==='rmp-stby'?'124.000':engines?.rudder?'R '+engines.rudder.toFixed(1):'0.0'
    c.scale(1,2.8)
    label(value,384,206,value.length>4?160:208,amber)
  } else if(source) {
    label('SELF TEST IN PROGRESS',384,393,29,green)
  }
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  texture.flipY=false
  texture.anisotropy=4
  return texture
}
