import { CanvasTexture, SRGBColorSpace } from 'three'
import { cduDisplay, type Avionics } from './avionics'
import { avionicsWindows } from './avionicsPanel'
import { modeDisplay, type Modes } from './modes'
import { modeWindows } from './modePanel'
import { targetValue, type Motion } from './motion'
import type { engineDisplay } from './engines'
import type { systemIndications } from './systems'
import type { powerIndications } from './power'

type Indications=ReturnType<typeof powerIndications>

// 停机位的固定受电样本，显示面贴在各自玻璃下方。主显示按 MAX 宽屏分区。
export function instrument(name:string,s:Indications,motion?:Motion,systems?:Pick<ReturnType<typeof systemIndications>,'readable'|'hyd'|'fuel'> & {engines?:ReturnType<typeof engineDisplay>},avionics?:Avionics,modes?:Modes) {
  const meter=name==='meters'
  const standby=name==='isfd'
  if(meter||standby?!s.standby:!s.pfd) return
  const right=name.startsWith('right-')
  const id=name.replace(/^right-/,'')
  const d=modes&&modeDisplay(modes,right)
  const course=right?'right-course':'course'
  const values:Record<string,string>={
    courseWindow:targetValue(course,motion?.[course]),headingWindow:targetValue('heading',motion?.heading),
    speedWindow:targetValue('speed',motion?.speed),altitudeWindow:targetValue('altitude',motion?.altitude),
    vsWindow:targetValue('vs',motion?.vs),
    'rtp-active':right?'124.250':'118.100','rtp-standby':right?'118.100':'124.250',
    'aux-rtp-active':'121.900','aux-rtp-standby':'118.500',
    'nav-act':'110.50','nav-stby':'114.30',xpdr:'2000',...avionics&&avionicsWindows(avionics,right),
    ...modes&&modeWindows(modes,right)
  }
  if(!['pfd','nd','isfd','meters','cdu'].includes(id) && !values[id]) return
  if(avionics&&id==='cdu'&&systems&&!systems.readable) return
  const canvas=document.createElement('canvas')
  canvas.width=values[id]?(values[id].length>5?338:256):standby?512:1024
  canvas.height=values[id]?86:standby||meter?512:id==='cdu'&&avionics?960:768
  const c=canvas.getContext('2d')!
  const white='#e6ecf0',amber='#ffb736',green='#6ae893',aqua='#62def9',yellow='#ffdb24'
  c.fillStyle='#05070a'
  c.fillRect(0,0,canvas.width,canvas.height)
  c.textAlign='center'
  function text(label:string,x:number,y:number,size=19,color=white) {
    c.fillStyle=color
    c.font='600 '+size+'px monospace'
    c.fillText(label,x,y)
  }
  function line(x:number,y:number,x2:number,y2:number,color=white,width=2) {
    c.strokeStyle=color
    c.lineWidth=width
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(x2,y2)
    c.stroke()
  }
  function arc(x:number,y:number,r:number,start:number,end:number,color=white) {
    c.beginPath()
    c.arc(x,y,r,start,end)
    c.strokeStyle=color
    c.lineWidth=2
    c.stroke()
  }
  if(systems&&!systems.readable&&(id==='pfd'||id==='nd')) {
    text('DISPLAY TEST',512,365,42)
    for(let j=0;j<6;j++) {
      c.fillStyle=[white,amber,green,aqua,yellow,'#ef80ff'][j]
      c.fillRect(326+62*j,403,57,22)
    }
  } else if(values[id]) {
    text(values[id],canvas.width/2,68,70,avionics?amber:white)
  } else if(id==='cdu'&&avionics) {
    drawCdu(c,avionics)
  } else if(id==='cdu') {
    text('IDENT',512,49,46)
    const field=(label:string,value:string,x:number,y:number)=>{
      c.textAlign=x<512?'left':'right'
      text(label,x,y,33,aqua)
      text(value,x,y+46,44)
    }
    field('MODEL','737-8',28,91)
    field('ENGINES','LEAP-1B',996,91)
    field('NAV DATA','----',28,201)
    field('ACTIVE','----',996,201)
    field('OP PROGRAM','CLASSROOM',28,313)
    field('CDU',right?'R':'L',996,313)
    c.textAlign='center'
    text('--------------------------------',512,589,43)
    c.textAlign='left'
    text('<INDEX',28,643,46)
    c.textAlign='right'
    text('POS INIT>',996,643,46)
  } else if(meter) {
    text(s.dc!,244,409,106,green)
    text(s.dc==='24'?'-7':'0',244,178,99,green)
    if(s.ac) {
      text('400',802,178,99,green)
      text(s.ac,802,409,106,green)
    }
  } else if(standby || id==='pfd') {
    const shift=standby?0:right?125:382
    if(!standby) {
      const x=right?876:148
      c.fillStyle='#2d363e'
      c.fillRect(x-145,0,289,200)
      text('UTC',x-90,48,23,aqua)
      text('12:06',x+52,48,30)
      text('SAT',x-90,111,23,aqua)
      text(modes?'−5°C':'+15°C',x+52,111,30)
      text('TAT',x-90,162,23,aqua)
      text(modes?'+4°C':'+15°C',x+52,162,30)
    }
    c.translate(shift,0)
    const cx=256,cy=263
    c.fillStyle='#1963bd'
    c.fillRect(63,0,386,cy)
    c.fillStyle='#995c23'
    c.fillRect(63,cy,386,516-cy)
    for(let i=-6;i<=6;i++) {
      const y=cy+i*25
      const span=i===0?193:i%4===0?78:i%2===0?47:20
      line(cx-span,y,cx+span,y,white,2.8)
      if(i%4===0 && i!==0) {
        text('10',cx-102,y+7,21)
        text('10',cx+102,y+7,21)
      }
    }
    for(const d of [-1,1]) {
      line(cx+107*d,cy,cx+52*d,cy,yellow,7)
      line(cx+52*d,cy,cx+52*d,cy+18,yellow,6)
      for(const a of [.17,.35,.52,.78,1.04]) line(cx+d*147*Math.sin(a),cy-147*Math.cos(a),
        cx+d*161*Math.sin(a),cy-161*Math.cos(a),white,3)
    }
    text('▲',cx,122,23)
    text('▴',cx,143,20,yellow)
    c.fillStyle=yellow
    c.fillRect(251,258,10,10)
    const magenta='#ff79fd'
    if(!standby&&d?.bars&&modes) {
      const error=(Number(d.heading)-Number(d.hdg)+540)%360-180
      const x=cx+(d.roll==='HDG SEL'?Math.max(-65,Math.min(65,error*6)):0)
      const y=cy-(d.pitch==='V/S'?Math.max(-50,Math.min(50,(modes.vs-modes.actualVs)*.1)):0)
      line(x,cy-78,x,cy+78,magenta,6)
      line(cx-88,y,cx+88,y,magenta,6)
    }
    for(const dx of [0,439]) {
      c.fillStyle='#263a55'
      c.fillRect(dx,98,77,327)
      for(let i=-6;i<=6;i++) {
        const y=cy+i*26
        const v=modes?(dx?modes.actualAltitude-i*50:modes.actualSpeed-i*5):dx===0?-i*10:-i*20
        if(dx===0 && v<0) continue
        line(dx+(dx?2:64),y,dx+(dx?13:75),y)
        if(i%2===0 && i!==0) text(String(v),dx+(dx?45:31),y+7,modes&&dx?18:19)
      }
      c.fillStyle='#05070a'
      c.fillRect(dx-4,cy-20,83,40)
      c.strokeStyle=white
      c.strokeRect(dx-4,cy-20,83,40)
      text(d?(dx?d.alt:d.ias):dx?'000':'— —',dx+37,cy+9,d&&dx?24:26)
      if(modes&&!standby) {
        const diff=dx?(modes.altitude-modes.actualAltitude)/50:(modes.speed-modes.actualSpeed)/5
        const y=cy-Math.max(-6,Math.min(6,diff))*26
        const x=dx?432:84
        line(x,y-8,x,y+8,magenta,5)
        line(x,y,x+(dx?8:-8),y,magenta,4)
      }
    }
    text('1013 HPA',451,462,19,green)
    if(!standby) {
      if(d&&modes) {
        c.fillStyle='#080e18'
        c.fillRect(61,0,390,77)
        for(const [i,value] of [d.thrust,d.roll,d.pitch].entries())
          text(value,126+i*129,34,24,value==='ARM'?white:green)
        text(d.armedRoll,cx,65,22)
        c.fillStyle='#080e18'
        if(d.afds) c.fillRect(cx-39,76,78,29)
        text(d.afds,cx,99,24,green)
        // 升降率读取样本的实际值。MCP 滚轮只选择目标值。
        const x=right?551:561
        c.fillStyle='#263a55'
        c.fillRect(x-28,132,56,262)
        for(let j=-3;j<=3;j++) {
          const y=cy+j*37
          line(x-25,y,x-17,y)
          if(j) text(String(Math.abs(j)),x-5,y+6,17)
        }
        const rate=Math.max(-3,Math.min(3,modes.actualVs/1000))
        line(x+27,cy,x-25,cy-rate*37,white,4)
        text(d.vsi,x,rate<0?424:120,21)
      }
      for(let i=0;i<3;i++) line(62+129*i,7,62+129*i,75,white,1)
      line(449,7,449,75,white,1)
      text(values.altitudeWindow,modes?493:481,80,23,'#ef80ff')
      text(values.speedWindow,36,80,22,'#ef80ff')
      arc(256,792,224,Math.PI,2*Math.PI)
      for(let i=-12;i<=12;i++) {
        const a=(i-(modes?modes.actualHeading%5/5:0))*Math.PI/36
        line(256+Math.sin(a)*224,792-Math.cos(a)*224,256+Math.sin(a)*210,792-Math.cos(a)*210)
        const heading=((modes?Math.floor(modes.actualHeading/5):0)+i+72)%72
        if(heading%6===0) text(String(heading/2||36),256+Math.sin(a)*192,799-Math.cos(a)*192,24)
      }
      if(d) {
        const angle=(Number(d.heading)-Number(d.hdg))*Math.PI/180
        if(Math.cos(angle)>.5) text('▼',cx+Math.sin(angle)*220,796-Math.cos(angle)*220,24,magenta)
        text(d.heading+'°',408,553,22,magenta)
      }
      text(d?.hdg??'000',256,553,24)
      text('HDG',184,552,19,green)
      text('MAG',320,552,19,green)
      text('▲',256,710,26)
    }
  } else {
    const hyd=right&&systems?.hyd
    const engines=systems?.engines
    const oil=right&&engines?.oil
    const width=right&&!hyd&&!oil?1024:515
    const cx=width/2
    c.save()
    c.beginPath()
    if(hyd||oil) c.translate(509,0)
    c.rect(0,0,width,768)
    c.clip()
    if(modes) text('GS '+Math.round(modes.actualSpeed*1.16)+'   TAS '+Math.round(modes.actualSpeed*1.16),143,41,22)
    else text('GS  0   TAS  ---',117,41,22)
    text('HDG  '+(d?.hdg??'000')+' MAG',cx,82,25,green)
    for(let i=1;i<=3;i++) arc(cx,631,i*165,Math.PI*1.2,Math.PI*1.8,i===3?white:'#566166')
    for(let i=-6;i<=6;i++) {
      const a=(i-(modes?modes.actualHeading%5/5:0))*Math.PI/36
      line(cx+Math.sin(a)*495,631-Math.cos(a)*495,cx+Math.sin(a)*479,631-Math.cos(a)*479)
      const heading=((modes?Math.floor(modes.actualHeading/5):0)+i+72)%72
      if(heading%2===0) text(String(heading/2||36),cx+Math.sin(a)*456,639-Math.cos(a)*456,22)
    }
    text('△',cx,649,46)
    line(cx,608,cx,160,'#9fa6b0',1)
    if(modes) {
      if(modes.leg) {
        const x=cx+(modes.actualHeading===90?0:78)
        line(x,640,x,277,'#ff59f6',4)
        text('◇',x,281,38,'#ff59f6')
        text(modes.leg,x+63,261,26,'#ff59f6')
      } else text('NO ACTIVE LEG',cx,260,26,amber)
    }
    if(avionics) {
      const lateral:Record<string,number>={LUMAB:-58,NEROT:71,VESIK:29,RINAX:-96,VOTEL:126,NEK12:88,LUQ34:-122}
      let x=cx,y=601
      const magenta='#ff59f6'
      for(const [j,fix] of avionics.active.entries()) {
        const px=cx+lateral[fix],py=493-123*j
        line(x,y,px,py,magenta,4)
        x=px
        y=py
      }
      for(const [j,fix] of avionics.active.entries()) {
        const x=cx+lateral[fix],y=493-123*j
        const color=j===0?magenta:white
        c.save()
        c.translate(x,y)
        c.rotate(Math.PI/4)
        c.fillStyle='#05070a'
        c.fillRect(-8,-8,16,16)
        c.strokeStyle=color
        c.lineWidth=3
        c.strokeRect(-8,-8,16,16)
        c.restore()
        // 标签放在折线外侧，避免航线穿过字形。
        const label=x+(x<cx?-1:1)*71
        c.fillStyle='#05070a'
        c.fillRect(label-49,y-19,98,36)
        text(fix,label,y+10,30,color)
      }
    }
    line(7,696,width-9,696)
    text('RANGE  20',cx,741,23,aqua)
    c.restore()
    if(oil&&engines) {
      line(507,0,507,768,'#52616a')
      text('ENG',62,44,24,green)
      text('N2',253,159,24,aqua)
      text('FF',253,239,24,aqua)
      text('OIL PRESS',253,341,26,aqua)
      text('PSI',253,376,22,aqua)
      line(33,332,148,332,aqua)
      line(356,332,470,332,aqua)
      for(const [j,x] of [121,385].entries()) {
        text(String(j+1),x,90,27,aqua)
        text(engines.primary[j].n2.toFixed(1),x,162,35)
        text(engines.primary[j].ff.toFixed(2),x,242,35)
        text(String(oil[j]),x,432,37)
        line(x,462,x,688)
        for(let k=0;k<=4;k++) {
          const y=688-56*k
          line(x-9,y,x+9,y)
          text(String(20*k),x-39,y+7,19)
        }
        text('◀',x+22,696-oil[j]*2.8,26)
      }
    } else if(hyd) {
      line(507,0,507,768,'#52616a')
      text('SYS',62,44,24,green)
      text('HYDRAULIC',251,88,26,aqua)
      line(32,78,157,78,aqua)
      line(342,78,466,78,aqua)
      text('QTY %',251,190,24,aqua)
      text('PRESS',251,250,24,aqua)
      for(const [j,x] of [101,400].entries()) {
        text(j?'B':'A',x,133,27,aqua)
        text(j?'94':'97',x,193,36)
        text(String(hyd[j]),x,254,36)
      }
      // 停机位示意，操纵面保持中立。
      text('FLT CONT',251,346,24,aqua)
      line(32,337,157,337,aqua)
      line(342,337,466,337,aqua)
      for(const x of [85,181,321,417]) {
        text(x===85||x===417?'AIL':'ELEV',x,412,21,aqua)
        line(x,439,x,589)
        for(const y of [439,514,589]) line(x-9,y,x+9,y)
        text(x<251?'◀':'▶',x+(x<251?20:-20),522,21)
      }
      text('RUDDER',251,648,21,aqua)
      line(101,685,401,685)
      for(const x of [101,251,401]) line(x,676,x,694)
      text('▲',251,712,23)
    } else if(!right) {
      line(516,0,516,768,'#525e68')
      if(!engines) text('TAT +15°C',641,44,23)
      for(const [col,x] of [654,880].entries()) {
        const p=modes?{n1:71.4,n2:86.5,egt:513,ff:.87,motoring:false,valve:false}:engines?.primary[col]
        if(p) {
          text('ENG '+(col+1),x,33,21,aqua)
          if(p.motoring) text('MOTORING',x,62,20,green)
          if(p.valve) text('START VALVE OPEN',x,482,20)
        }
        const values=[p?.n1??0,p?.egt??15,p?.n2??0]
        for(const [j,value] of values.entries()) {
          const y=140+134*j
          if(col===0) text(['N1','EGT','N2'][j],766,y,21,aqua)
          arc(x,y,58,-Math.PI/2,Math.PI*.87)
          const angle=(p?value/[110,1000,110][j]:0)*Math.PI*1.37
          if(p) {
            for(let k=0;k<=10;k++) {
              const a=k*.137*Math.PI
              line(x+52*Math.sin(a),y-52*Math.cos(a),x+58*Math.sin(a),y-58*Math.cos(a),white,1.4)
            }
          }
          line(x,y,x+56*Math.sin(angle),y-56*Math.cos(angle),white,3)
          c.strokeStyle=white
          c.strokeRect(x-69,y-35,73,29)
          text(value.toFixed(j===1?0:1),x-33,y-12,24)
        }
        text((p?.ff??0).toFixed(2),x,522,25)
      }
      text('FF',766,523,21,aqua)
      text('FUEL QTY  KG',766,604,23,aqua)
      for(let j=0;j<3;j++) {
        const x=617+149*j
        arc(x,675,48,-Math.PI*.95,-Math.PI*.05)
        text(String(systems?.fuel?.[j]??(j===1?0:3400)),x,691,23)
      }
    }
  }
  const map=new CanvasTexture(canvas)
  map.flipY=false
  map.colorSpace=SRGBColorSpace
  return map
}

// 以 101 × 95 mm 的屏面与六对实体 LSK 对齐。标题、标签、数据和暂存行分层。
function drawCdu(c:CanvasRenderingContext2D,s:Avionics) {
  const d=cduDisplay(s)
  const white='#ecf3fa',cyan='#86d8ff',magenta='#ff68f5'
  function write(value:string,y:number,side:'left'|'center'|'right'='left',size=62,color=white) {
    c.fillStyle=color
    c.textAlign=side
    c.font='600 '+size+'px Menlo, Consolas, monospace'
    c.letterSpacing='3px'
    c.fillText(value,side==='left'?22:side==='right'?1002:512,y)
  }
  function field(row:number,label:string,value:string,side:'left'|'right'='left',color=white) {
    const y=168+row*134
    if(label) write(label,y-63,side,38,cyan)
    write(value,y,side,62,color)
  }
  write(d.title,58,'center',55)
  write(d.page,54,'right',43)
  if(s.page==='IDENT') {
    field(0,'MODEL','737-8')
    field(0,'ENGINES','LEAP-1B','right')
    field(1,'NAV DATA','LOCAL')
    field(1,'ACTIVE','SAMPLE','right')
    field(2,'OP PROGRAM','CLASSROOM')
    field(2,'CDU','L','right')
  } else if(s.page==='RTE') {
    field(0,'ORIGIN','LABA')
    field(0,'DEST','LABB','right')
    field(1,'RUNWAY','---')
    field(1,'FLT NO',s.flight,'right')
    field(2,'CO ROUTE','LOCAL')
  } else {
    for(const [row,fix] of d.route.entries()) {
      if(s.page==='VIA') {
        field(row,row===0?'VIA':'','DIRECT')
        field(row,row===0?'TO':'',fix,'right')
      } else {
        field(row,'DIRECT',fix,'left',!row&&!s.pendingChange?magenta:white)
        field(row,row===0?'SPD / ALT':'','---/-----','right')
      }
    }
  }
  write('-----------------------',764,'center',55)
  if(d.erase) field(5,'','<ERASE')
  write('[',936,'left',55,cyan)
  write(']',936,'right',55,cyan)
  c.save()
  c.translate(45,0)
  write(d.entry,936,'left',61,s.message?'#ffbe51':white)
  c.restore()
}
