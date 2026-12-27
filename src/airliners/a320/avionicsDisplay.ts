import { avionicsReadings, departures, type Avionics } from './avionics'

const green='#61fa8f',white='#eef2ff',cyan='#39dafe',amber='#ffbd4c',yellow='#ffec59'

// 24 列、14 行。六个数据行的中心与屏外实体行选键对齐。
export function drawTerminal(c:CanvasRenderingContext2D,s:Avionics) {
  const i=avionicsReadings(s)
  if(!i) return
  c.canvas.width=960
  c.canvas.height=800
  c.fillStyle='#040811'
  c.fillRect(0,0,960,800)
  function text(value:string,row:number,col=0,color=white,size=54) {
    c.fillStyle=color
    c.font='500 '+size+'px Menlo, Consolas, monospace'
    c.textAlign=col<0?'right':'left'
    c.fillText(value,col<0?940:20+col*38.3,49+row*57,920)
  }
  function caption(label:string,line:number,col=1) {text(label,line*2-1,col,white,39)}
  const [from,to]=s.activePlan.pair.split('/')
  const pending=s.pendingChange
  const sid=pending||s.activePlan.sid,route=pending?yellow:green
  const flight=s.flight || '--------'
  const title=i.page==='DEPARTURES'?'DEPARTURES FROM '+from:i.page==='LAT REV'?'LAT REV FROM '+from:i.page
  text(title,0,Math.floor((24-title.length)/2),i.page==='TMPY F-PLN'?yellow:white)
  switch(i.page) {
    case 'A/C STATUS':
      caption('AIRCRAFT',1)
      text('A320NEO',2,0,green)
      caption('ENG',1,15)
      text('LEAP-1A26',2,-1,green)
      caption('ACTIVE NAV DATA BASE',2)
      text(s.brief.database,4,0,cyan)
      caption('SECOND NAV DATA BASE',3)
      text('SIM 00',6,0,cyan)
      caption('IDLE/PERF',6)
      text('+0.0/+0.0',12,0,green)
      break
    case 'DATA INDEX':
      text('<A/C STATUS',8)
      break
    case 'INIT':
      caption('CO RTE',1)
      text('[        ]',2,0,cyan)
      caption('FROM/TO',1,16)
      text(s.activePlan.pair,2,-1,cyan)
      caption('FLT NBR',3)
      text(s.flight||'□□□□□□□□',6,0,s.flight?cyan:amber)
      caption('COST INDEX',5)
      text('---',10,0,green)
      caption('CRZ FL/TEMP',6)
      text('-----/---°',12,0,green)
      break
    case 'F-PLN':case 'TMPY F-PLN':
      caption('FROM',1)
      text(from+'36',2,0,green)
      caption('FLT NBR',1,15)
      text(flight,2,-1,white)
      caption('SID',2)
      text(sid,4,0,route)
      caption('TO',2,14)
      text(departures[sid].to,4,-1,route)
      if(sid!=='NONE') {
        caption('DCT',3)
        text('DELTA',6,0,route)
      }
      caption('DEST',5)
      text(to,10,0,route)
      break
    case 'LAT REV':
      text('<DEPARTURE',2)
      break
    case 'DEPARTURES':
      caption('RWY',1)
      text('36',2,0,green)
      caption('SID',1,8)
      text(sid,2,8,route)
      caption('SIDS AVAILABLE',2)
      Object.keys(departures).forEach((value,j)=>text('←'+value,4+j*2,0,cyan))
      break
  }
  if(pending && (i.page==='TMPY F-PLN'||i.page==='DEPARTURES')) {
    text('*ERASE',12,0,yellow)
    text('INSERT*',12,-1,yellow)
  }
  text(i.scratchpad,13,0,s.message?amber:white)
}

export function drawBrief(c:CanvasRenderingContext2D,s:Avionics) {
  const b=s.brief
  c.canvas.width=1098
  c.canvas.height=768
  c.fillStyle='#0c1829'
  c.fillRect(0,0,1098,768)
  function print(text:string,x:number,y:number,size:number,color=white) {
    c.fillStyle=color
    c.font='600 '+size+'px system-ui, sans-serif'
    c.fillText(text,x,y)
  }
  print('DASHBOARD',52,75,39)
  print('A320neo     /     TRAINING',745,72,24,cyan)
  c.fillStyle='#1b2c42'
  c.fillRect(48,123,1002,260)
  c.fillRect(48,408,485,301)
  c.fillRect(565,408,485,301)
  print('FLIGHT DETAILS',87,175,24,cyan)
  print(b.pair.slice(0,4)+'    →    '+b.pair.slice(5),87,257,63)
  print('FLT NBR',759,178,22,cyan)
  print(b.flight,756,257,60)
  print('RWY    36',91,337,28)
  print('SID',366,337,25,cyan)
  print(b.sid,430,338,32)
  print('QNH    '+b.qnh,760,337,28)
  print('RADIO',88,470,24,cyan)
  print('VHF'+b.vhf,89,539,31)
  print(b.frequency,84,650,75)
  print('TRANSPONDER',607,470,24,cyan)
  print(b.mode,607,539,31)
  print(b.code,603,650,75)
}

// 琥珀色七段窗。按同一个物理高度排六位频率或四位代码，保留小数点和前导零。
export function drawDigits(c:CanvasRenderingContext2D,value:string) {
  c.canvas.height=220
  c.fillStyle='#080b10'
  c.fillRect(0,0,768,220)
  c.fillStyle='#ffa51c'
  const lit:Record<string,string>={
    0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg','-':'g'
  }
  const bars:Record<string,number[]>={
    a:[0,0],b:[80,0,1],c:[80,76,1],d:[0,152],e:[0,76,1],f:[0,0,1],g:[0,76]
  }
  let x=value.length===4?170:43
  for(const digit of value) {
    if(digit==='.') {
      c.beginPath()
      c.arc(x-12,178,11,0,Math.PI*2)
      c.fill()
      x+=16
      continue
    }
    for(const segment of lit[digit]) {
      const [dx,dy,vertical]=bars[segment]
      c.beginPath()
      for(const [a,b] of [[2,0],[11,-9],[65,-9],[74,0],[65,9],[11,9]])
        c.lineTo(x+dx+(vertical?b:a+2),34+dy+(vertical?a:b))
      c.fill()
    }
    x+=120
  }
}
