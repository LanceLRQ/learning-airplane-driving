import { engineReadings, isEngines } from './engines'
import { systemIndications, type Systems } from './systems'

// 各页共用 SD 的 768 像素坐标。ELEC 沿用上电样件。
export function drawSystemPage(c:CanvasRenderingContext2D,s:Systems,
  label:(text:string,x:number,y:number,size?:number,color?:string)=>void,
  line:(x:number,y:number,dx:number,dy:number,color?:string)=>void) {
  const i=systemIndications(s)
  const white='#f0f3fd',green='#65ff8b',blue='#55ecff',amber='#ffc25f'
  function box(x:number,y:number,w:number,h:number,color=white) {
    c.strokeStyle=color
    c.lineWidth=3
    c.strokeRect(x-w/2,y,w,h)
  }
  function valve(x:number,y:number,on:boolean) {
    c.beginPath()
    c.arc(x,y,24,0,Math.PI*2)
    c.strokeStyle=green
    c.stroke()
    if(on) line(x,y-23,0,46)
    else line(x-23,y,46,0)
  }
  label(s.page,384,59,42)
  line(321,68,126,0,white)
  switch(s.page) {
    case 'ENG':{
      const readings=isEngines(s) && engineReadings(s)
      if(!readings) break
      label('OIL',384,223,35)
      label('PSI',384,264,28,blue)
      for(const [x,id,value] of [[165,1,readings.left],[603,2,readings.right]] as const) {
        label(String(id),x,143,42)
        c.beginPath()
        c.arc(x,314,103,Math.PI,Math.PI*2)
        c.strokeStyle=white
        c.stroke()
        const angle=Math.PI*(1+value.oil/100)
        line(x,314,108*Math.cos(angle),108*Math.sin(angle),value.oil?green:amber)
        label(String(value.oil),x,374,42,value.oil?green:amber)
        label('0',x-103,353,24)
        label('100',x+103,353,24)
      }
      break
    }
    case 'DOOR/OXY':{
      for(const x of [289,479]) {
        line(x,190,0,380,white)
        for(const y of [222,332,376,542]) box(x,y-18,28,36,green)
      }
      for(const y of [190,570]) {
        c.beginPath()
        c.arc(384,y,95,y===190?Math.PI:0,y===190?2*Math.PI:Math.PI)
        c.strokeStyle=white
        c.stroke()
      }
      for(const y of [222,542]) label('CABIN',384,y+9,26)
      for(const y of [281,483]) box(496,y,34,57,green)
      break
    }
    case 'STATUS':{
      label('NORMAL',384,316,44,green)
      break
    }
    case 'APU':{
      label(s.apuOnline?'AVAIL':s.starting?'START':s.master?'MASTER ON':'',384,130,36,green)
      box(155,126,198,181)
      label('APU GEN',155,166,32)
      for(const [j,value,unit] of [[0,i.load,'%'],[1,i.load===null?null:115,'V'],[2,i.load===null?null:400,'HZ']] as const) {
        label(String(value??'--'),136,207+j*40,34,value===null?amber:green)
        label(unit,213,207+j*40,24,blue)
      }
      label('BLEED',614,179,32)
      valve(614,221,i.air)
      label(String(i.pressure??'--'),585,290,36,i.air?green:amber)
      label('PSI',669,290,26,blue)
      line(78,344,612,0,white)
      for(const [y,key,unit,value,limit] of [[482,'N','%',i.apuN,110],[640,'EGT','°C',i.egt,1000]] as const) {
        const x=222
        c.beginPath()
        c.arc(x,y,98,Math.PI,2*Math.PI)
        c.strokeStyle=value===null?amber:white
        c.stroke()
        label('0',108,y+10,23)
        label(key,384,y-75,34)
        label(unit,384,y-40,27,blue)
        if(value!==null) {
          const a=Math.PI*(1+value/limit)
          line(x,y,111*Math.cos(a),111*Math.sin(a))
        }
        label(String(value??'XX'),291,y+14,37,value===null?amber:green)
      }
      if(s.master) label('FLAP OPEN',583,534,31,green)
      break
    }
    case 'BLEED':{
      const color=i.air||i.engineAir.some(Boolean)?green:amber
      label('PSI',384,131,28,blue)
      label(String(i.pressure??(i.engineAir.some(Boolean)?39:'--')),384,191,46,color)
      line(384,213,0,56,color)
      line(136,269,496,0,color)
      for(const [n,x] of [[1,136],[2,632]]) {
        const on=i.engineAir[n-1]
        line(x,269,0,68,on?green:amber)
        valve(x,361,on)
        line(x,385,0,140,on?green:amber)
        label('ENG '+n,x,580,35)
        label(on?'ON':'OFF',x,625,30,on?green:amber)
      }
      line(384,269,0,116,i.air?green:amber)
      valve(384,409,i.air)
      line(384,433,0,92,s.apuOnline?green:amber)
      label('APU',384,580,35)
      label(s.apuOnline?'AVAIL':'OFF',384,625,30,s.apuOnline?green:amber)
      break
    }
    case 'FUEL':{
      label('F. USED',384,140,31)
      label('0   +   0',384,182,33,green)
      label('KG',384,215,23,blue)
      for(const [n,x] of [[1,188],[2,580]]) {
        label(String(n),x,133,36)
        const on=isEngines(s) && (n===1?s.left:s.right).master
        line(x,149,0,35,on?green:amber)
        valve(x,208,on)
        line(x,232,0,54)
        line(x-48,286,96,0)
        label(n===1?'L TK':'R TK',x,448,29)
      }
      for(const [n,on] of i.fuel.entries()) {
        const x=[140,236,532,628][n]
        const color=on?green:amber
        line(x,286,0,49,color)
        box(x,335,60,60,color)
        if(on) line(x,336,0,59,color)
        else line(x-26,365,52,0,color)
        label(String(n%2+1),x-15,323,25)
      }
      label('XFR',384,368,27)
      for(const [n,[x,w]] of [[75,82],[204,176],[384,184],[564,176],[693,82]].entries()) {
        box(x,465,w,65)
        label(String(i.tanks[n]),x,508,31,green)
      }
      label('FOB',131,627,36)
      label(String(i.fob),266,627,39,green)
      label('KG',358,627,27,blue)
      break
    }
    case 'HYD':{
      label('PSI',384,110,24,blue)
      for(const [x,key,pump,on] of [[139,'GREEN','ENG 1',i.green],[384,'BLUE','ELEC',i.blue],
        [629,'YELLOW',s.right?.running?'ENG 2':'ELEC',i.yellow]] as const) {
        const color=on?green:amber
        label(key,x,164,34)
        label(on?'3000':'0',x,224,43,color)
        line(x,247,0,79,color)
        box(x,326,94,70,color)
        if(on) line(x,327,0,68)
        else line(x-45,361,90,0,amber)
        label(pump,x,446,31)
        label(on?'ON':'LOW',x,505,34,color)
      }
      for(const [x,n,on] of [[199,1,s.left?.running],[569,2,s.right?.running]] as const)
        label('ENG '+n+(on?' ON':' OFF'),x,621,30,on?green:amber)
      break
    }
  }
  line(10,690,748,0,white)
  label('TAT +14 °C',164,740,26)
  label('13 H 42',384,740,26,green)
  label('GW -- KG',608,740,26)
}
