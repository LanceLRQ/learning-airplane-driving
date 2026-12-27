import { modeReadings, type Modes } from './modes'
import { fmaEdges, fmaHeight } from './modesInput'

const green='#65ff8b',blue='#55ecff',white='#f0f3fd',yellow='#ffde45',magenta='#ff83f2',amber='#ffc25f'
type Label=(text:string,x:number,y:number,size?:number,color?:string)=>void
type Line=(x:number,y:number,dx:number,dy:number,color?:string)=>void

export function drawFcu(c:CanvasRenderingContext2D,s:Modes,label:Label) {
  const r=modeReadings(s)!
  for(const [x,title,value] of [[145,'SPD',r.speedWindow],[469,r.headingUnit,r.headingWindow],
    [1090,'ALT',r.altWindow],[1442,r.rateUnit,r.vsWindow]] as const) {
    label(title,x,44,39,amber)
    label(value,x,122,83,amber)
  }
  label('LAT',559,44,36,amber)
  label(r.headingUnit+'   '+r.rateUnit,783,114,36,amber)
  label('LVL/CH',1253,44,31,amber)
  for(const [x,managed] of [[252,s.managedSpeed],[572,s.navActive||s.navArmed],[1247,s.vertical==='CLB'||s.vertical==='DES']] as const) {
    if(managed) {
      c.beginPath()
      c.fillStyle=amber
      c.arc(x,94,22,0,Math.PI*2)
      c.fill()
    }
  }
}

// 姿态球复用原 PFD。左右带上的数字来自空中片段，不引用地面零速与停机高度。
export function drawModePfd(c:CanvasRenderingContext2D,s:Modes,label:Label,line:Line,screen:'pfd'|'right-pfd'|'isis') {
  const standby=screen==='isis'
  const director=screen==='right-pfd'||s.fd
  const r=modeReadings(s)!
  if(!standby) {
    for(const x of fmaEdges) line(x,10,0,fmaHeight-15,white)
    line(10,fmaHeight,748,0,white)
    if(r.thrust==='MAN MCT') {
      c.strokeStyle=white
      c.strokeRect(20,10,123,76)
      label('MAN',82,41,31)
      label('MCT',82,76,31)
    } else label(r.thrust,82,44,r.thrust.length>7?29:33,green)
    if(s.vertical==='V/S') {
      label(r.vertical,210,44,32,green)
      label(r.vsWindow,301,44,31,blue)
    } else label(r.vertical,265,44,36,green)
    label(r.verticalArmed,265,83,31,blue)
    label(r.lateral,431,44,36,green)
    label(r.lateralArmed,431,83,31,blue)
    label(r.ap,688,39,33)
    label(r.fd,688,76,32)
    if(r.athr!=='off') label('A/THR',688,112,31,r.athr==='armed'?blue:white)
    if(s.track) {
      c.strokeStyle=green
      c.beginPath()
      c.arc(350,421,12,0,Math.PI*2)
      c.stroke()
      line(350,398,0,11)
      for(const d of [-1,1]) {
        line(350+d*12,421,d*52,0)
        if(director) {
          line(350+d*64,409,d*32,12)
          line(350+d*64,433,d*32,-12)
          line(350+d*64,409,0,24)
        }
      }
    } else if(director) {
      line(350,298,0,200)
      line(251,398,198,0)
    }
    label(String(r.speedTarget),78,177,36,r.managedSpeed?magenta:blue)
    label(String(r.altitudeTarget),620,177,35,blue)
  }
  c.fillStyle='#404850'
  for(const x of [24,569]) c.fillRect(x,208,105,382)
  for(let j=-7;j<=7;j++) {
    const speed=Math.round(s.speed/10)*10+j*10
    const y=398+(s.speed-speed)*3
    if(y<210||y>588) continue
    line(105,y,24,0,white)
    if(speed%20===0 && Math.abs(y-398)>36) label(String(speed),66,y+8,26)
  }
  const height=Math.round(s.altitude)
  for(let j=-4;j<=4;j++) {
    const alt=Math.round(height/100)*100+j*100
    const y=398+(height-alt)*.58
    if(y<210||y>588) continue
    line(570,y,17,0,white)
    label(String(alt/100).padStart(3,'0'),625,y+9,26)
  }
  c.fillStyle='#030912'
  c.fillRect(556,368,133,60)
  c.fillRect(25,374,79,47)
  c.strokeStyle=yellow
  c.strokeRect(556,368,133,60)
  label(String(height),622,410,36,green)
  label(String(s.speed),65,408,32,white)
  line(100,396,42,0,yellow)
  if(!standby) {
    const y=398+Math.min(180,Math.max(-180,(s.speed-r.speedTarget)*3))
    const color=r.managedSpeed?magenta:blue
    line(136,y,20,-10,color)
    line(136,y,20,10,color)
    line(156,y-10,0,20,color)
    c.fillStyle='#404850'
    c.fillRect(700,208,52,382)
    for(let i=-6;i<=6;i++) {
      line(701,398+30*i,14,0,white)
      if(i && Math.abs(i)%2===0) label(String(Math.abs(i)),736,406+30*i,21)
    }
    line(700,398,51,0,yellow)
    const rate=s.autopilot?r.rate:0
    line(751,398,-57,-rate*.03)
    if(rate) {
      const y=398-rate*.03+(rate>0?-15:27)
      c.fillStyle='#030912'
      c.fillRect(701,y-22,50,28)
      label(String(Math.round(Math.abs(rate)/100)),726,y,23,green)
    }
    line(145,652,410,0,white)
    for(let i=-9;i<=9;i++) {
      const h=Math.round(s.heading/5)*5+i*5
      const x=350+(h-s.heading)*5
      if(x<145||x>555) continue
      line(x,652,0,h%10===0?22:11,white)
      if(h%10===0) label(String(((h+360)%360)/10).padStart(2,'0'),x,706,28)
    }
    line(350,631,0,51,yellow)
    if(!s.navActive) {
      const x=350+Math.max(-193,Math.min(193,((s.selected.hdg-s.heading+540)%360-180)*5))
      line(x,652,-10,17,blue)
      line(x,652,10,17,blue)
      line(x-10,669,20,0,blue)
    }
  }
  label('QNH 1013',608,638,28,blue)
}
