import { useId, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { resolveWind } from './principles'
import './airportLabs.css'

function Skyhawk() {
  return <g stroke="#18304a" strokeWidth="1.4" strokeLinejoin="round">
    <path fill="currentColor" d="M0 -47 Q8 -46 9 -34 L10 -8 3 34 18 37 18 43 3 42 0 47 -3 42 -18 43 -18 37 -3 34 -10 -8 -9 -34 Q-8 -46 0 -47Z"/>
    <path d="M-8 -25 Q0 -30 8 -25 V-19 H-8Z M-7 -2 H7 L5 4 H-5Z" fill="#1e4763"/>
    <path fill="currentColor" d="M-62 -9 Q-62 -15 -56 -16 L-34 -19 H34 L56 -16 Q62 -15 62 -9 V-2 L32 1 H-32 L-62 -2Z"/>
    <path d="M-59 -6 L-35 -4 H-11 M59 -6 L35 -4 H11 M-15 -42 H15 M0 27 V45" fill="none" opacity=".7"/>
  </g>
}

const features = {
  停机坪: ['APRON','机库前的灰色区域是停机坪。三架飞机各占一个机位，顺着机位黄线可以找到通往滑行道的路。'],
  滑行道: ['TAXIWAY','从图下方向上看，沿 A 滑行道的黄色中线直行就到等待线。路口右转是 B 滑行道。'],
  标牌: ['SIGNS','黑底黄字的 A 标出当前位置。黄底的 B 箭头指向右边。红底 9–27 表示左侧是 9 跑道入口，右侧是 27 跑道入口。'],
  等待线: ['HOLDING POSITION','从机头看，先是两条黄实线，接着是两条黄虚线。等待时，整架飞机都留在实线前。'],
  跑道: ['RUNWAY','沿白色虚线向右是 9 跑道，磁航向约 090°。掉转方向，沿同一条跑道向左就是 27，约 270°。'],
  灯光: ['EDGE LIGHTS','夜间看两排边灯。这里的跑道边灯为白色，滑行道边灯为蓝色。切回白天，对照灯和标线的位置。'],
}

type Feature = keyof typeof features

export function Airport() {
  const id = useId()
  const [focus,select] = useState<Feature>('等待线')
  const [night,setNight] = useState(false)
  const pick = (name:Feature)=>{
    select(name)
    if (name==='灯光') setNight(true)
  }
  const taxi = 'M186 80V424 M186 261 H569 Q607 261 607 223 V80'
  const apron = 'M258 266 H534 V426 H258Z'
  const holdPositions = [186,607]
  return <div className="fl-lab">
    <svg className="fl-map" viewBox="0 0 720 416" preserveAspectRatio="xMidYMin slice" role="img" aria-label={`${night?'夜间':'白天'}机场俯视图，左端 9，右端 27，飞机在 A 滑行道实线前等待，高亮${focus}`}>
      <defs>
        <pattern id={id+'grass'} patternUnits="userSpaceOnUse" width="60" height="60" patternTransform="rotate(34)">
          <rect width="30" height="60" fill="#adc198" opacity=".05"/>
        </pattern>
        <pattern id={id+'paving'} patternUnits="userSpaceOnUse" width="28" height="28">
          <path d="M28 0H0V28" fill="none" stroke="#132735" opacity=".5"/>
        </pattern>
        <pattern id={id+'roof'} patternUnits="userSpaceOnUse" width="5" height="15">
          <path d="M0 0V15" stroke="#293749" strokeWidth="2" opacity=".4"/>
        </pattern>
        <g id={id+'plane'} color="#fafafa"><Skyhawk/></g>
      </defs>
      <rect width="720" height="416" fill="#344b43"/>
      <rect width="720" height="416" fill={`url(#${id}grass)`}/>
      <path d="M14 437V35Q14 12 38 12H682Q706 12 706 36V435 M0 358H136 M555 374H720" stroke="#667370" strokeWidth="9" fill="none"/>
      <path d="M14 437V35Q14 12 38 12H682Q706 12 706 36V435 M0 358H136 M555 374H720" stroke="#cdd2c7" strokeDasharray="6 5" opacity=".6" fill="none"/>
      <g className="fl-target" onClick={()=>pick('滑行道')}>
        <path d={taxi} fill="none" stroke="#252d34" strokeWidth="58"/>
        <path d={taxi} fill="none" stroke="#4c565b" strokeWidth="54"/>
        <path d="M135 125Q159 125 159 149H213Q213 125 237 125Z M556 125Q580 125 580 149H634Q634 125 658 125Z M212 210Q212 235 237 235V287Q212 287 212 312Z" fill="#4c565b"/>
        <path d={taxi} fill="none" stroke="#ffce40" strokeWidth="3"/>
        <path d="M186 222 Q186 261 225 261 Q186 261 186 300" fill="none" stroke="#ffce40" strokeWidth="3"/>
      </g>
      <g className="fl-target" onClick={()=>pick('跑道')}>
        <rect x="34" y="35" width="652" height="90" fill="#252b32" stroke="#1b242c" strokeWidth="3"/>
        <path d="M37 40H683 M37 120H683 M44 42V118 M676 42V118" stroke="#f3f5ed" strokeWidth="2"/>
        <path d="M138 80H582" stroke="#fff" strokeDasharray="24 18" strokeWidth="3"/>
        {[1,-1].map(side=><g key={side} transform={side===1?'':'rotate(180 360 80)'} fill="#f7f8f3">
          {[50,58,66,74,86,94,102,110].map(y=><rect key={y} x="49" y={y-2} width="32" height="4"/>)}
          <text transform="translate(96 80) rotate(90) scale(1 1.28)" textAnchor="middle" fontSize="30" fontWeight="700">{side===1?'9':'27'}</text>
          <path d="M143 57H325 M143 103H325" opacity=".26" stroke="#0d1116" strokeWidth="8"/>
          <path d="M186 48H217V54H186Z M186 106H217V112H186Z"/>
        </g>)}
      </g>
      <g className="fl-target" onClick={()=>pick('停机坪')}>
        <path d={apron} fill="#788187"/>
        <path d={apron} fill={`url(#${id}paving)`}/>
        {[308,396,484].map((x,i)=><g key={x} transform={`translate(${x} 0)`}>
          <path d="M-23 261Q0 261 0 284V347 M-12 345H12" fill="none" stroke="#ffcd40" strokeWidth="2.5"/>
          <use href={'#'+id+'plane'} transform="translate(0 318) scale(.54)" className="fl-aircraft"/>
          <rect x="-40" y="365" width="80" height="66" fill="#293649"/>
          <rect x="-40" y="364" width="80" height="24" fill={i===1?'#81969f':'#8397ad'}/>
          <rect x="-40" y="388" width="80" height="28" fill="#536370"/>
          <rect x="-40" y="364" width="80" height="52" fill={`url(#${id}roof)`}/>
          <path d="M-40 364H40 M-40 388H40" stroke="#bac8d1" strokeWidth="2"/>
        </g>)}
      </g>
      <use href={'#'+id+'plane'} transform="translate(186 223) scale(.52)" className="fl-aircraft fl-target" onClick={()=>pick('等待线')}/>
      {night && <rect width="720" height="416" fill="#031128" opacity=".6" pointerEvents="none"/>}
      <g className={night?'fl-target fl-lit':'fl-target'} onClick={()=>pick('灯光')}>
        {[34,126].map(y=><g key={y} transform={`translate(0 ${y})`}>
          {Array.from({length:23},(_,i)=><circle key={i} cx={41+29*i} r={night?3:2} fill="#fff"/>)}
        </g>)}
        <path d="M158 148V416 M214 148V210Q214 233 237 233H568Q579 233 579 222V148 M635 148V223Q635 289 569 289H535 M256 289H237Q214 289 214 312V416"
          stroke="#55a9ff" fill="none" strokeDasharray="1 24" strokeLinecap="round" strokeWidth={night?5:3}/>
      </g>
      <g className="fl-target" onClick={()=>pick('等待线')}>
        {holdPositions.map(x=><g key={x} transform={`translate(${x} 0)`}>
          <rect x="-27" width="54" y="154" height="40" fill="transparent"/>
          <path d="M-27 161H27 M-27 169H27" stroke="#ffce40" strokeWidth="4" strokeDasharray="8 7"/>
          <path d="M-27 178H27 M-27 186H27" stroke="#ffce40" strokeWidth="4"/>
        </g>)}
      </g>
      <g className="fl-target" onClick={()=>pick('标牌')} fontSize="22" fontWeight="700" textAnchor="middle">
        {[30,451].map(x=><g key={x} transform={`translate(${x} 156)`}>
          <rect width="33" height="33" rx="2" fill="#101316" stroke="#ffce40" strokeWidth="2"/>
          <text x="16" y="25" fill="#ffce40">{x===30?'A':'B'}</text>
          <rect x="34" width="80" height="33" rx="2" fill="#ca312b" stroke="#fff" strokeWidth="1.4"/>
          <text x="74" y="25" fill="white">9–27</text>
        </g>)}
        <rect x="50" y="298" width="34" height="34" rx="2" fill="#101316" stroke="#ffce40" strokeWidth="2"/>
        <text x="67" y="323" fill="#ffce40">A</text>
        <rect x="85" y="297" width="59" height="36" rx="2" fill="#ffce40"/>
        <text x="101" y="323" fill="#17191e">B</text>
        <path d="M114 315H134 M126 307L134 315 126 323" fill="none" stroke="#17191e" strokeWidth="3"/>
      </g>
      <g transform="translate(627 320)" fill="#fff">
        <text textAnchor="middle" fontSize="21" fontWeight="600">N</text>
        <path d="M0 7L-10 39 0 32 10 39Z"/><path d="M0 12V30L7 35Z" fill="#132c3a"/>
      </g>
      <g stroke="var(--accent)" strokeWidth="3" fill="none" pointerEvents="none" className="fl-highlight">
        {focus==='停机坪' && <rect x="253" y="272" width="286" height="85" rx="8"/>}
        {focus==='滑行道' && <path d="M186 137V416 M186 261H569Q607 261 607 223V137" strokeWidth="27" opacity=".34"/>}
        {focus==='标牌' && <path d="M23 149H151V196H23Z M444 149H572V196H444Z M43 290H151V340H43Z"/>}
        {focus==='等待线' && holdPositions.map(x=><rect key={x} x={x-35} y="151" width="70" height="45" rx="5"/>)}
        {focus==='跑道' && <rect x="27" y="28" width="666" height="104" rx="6"/>}
        {focus==='灯光' && <path d="M251 18H402Q416 18 416 34Q416 50 402 50H251Q237 50 237 34Q237 18 251 18Z M273 217H424Q438 217 438 233Q438 249 424 249H273Q259 249 259 233Q259 217 273 217Z"/>}
      </g>
    </svg>
    <div className="fl-controls">
      <div className="fl-choices" role="group" aria-label="机场标识">
        {(Object.keys(features) as Feature[]).map(key=><button key={key} aria-pressed={key===focus} onClick={()=>pick(key)}>{key}</button>)}
      </div>
      <div className="fl-field-info">
        <strong>{features[focus][0]}</strong>
        <div className="fl-shift" role="group" aria-label="机场时段">
          <button aria-pressed={!night} onClick={()=>setNight(false)}><Sun/>白天</button>
          <button aria-pressed={night} onClick={()=>setNight(true)}><Moon/>夜间</button>
        </div>
      </div>
      <p aria-live="polite">{features[focus][1]}</p>
    </div>
  </div>
}

const bearing = (degrees:number)=>String(degrees).padStart(3,'0')+'°'

export function Weather() {
  const [heading,setHeading] = useState(0)
  const [from,setFrom] = useState(270)
  const [knots,setKnots] = useState(10)
  const [group,setGroup] = useState(0)
  const wind = resolveWind(heading,from,knots)
  const head = Number(wind.head.toFixed(1)), cross = Number(wind.cross.toFixed(1))
  const angle = (from-heading+540)%360-180
  const radians = angle*Math.PI/180
  const axes = [
    {value:head, label:head<0?'顺风':'顶风', negative:'顺', positive:'顶'},
    {value:cross, label:cross===0?'侧风':cross<0?'左侧风':'右侧风', negative:'左', positive:'右'},
  ]
  const sliders = [
    {label:'机头方向',value:heading,set:setHeading,max:360,step:5,display:bearing(heading)},
    {label:'来风方向',value:from,set:setFrom,max:360,step:10,display:bearing(from)},
    {label:'风速',value:knots,set:setKnots,max:30,step:1,display:knots+' kt'},
  ]
  const metar = [
    [knots ? (from||360).toString().padStart(3,'0')+String(knots).padStart(2,'0')+'KT' : '00000KT',
      knots ? `以真北为基准，风从 ${bearing(from||360)} 吹来，风速 ${knots} 节。蓝色箭头指向风吹去的方向。` : '静风。风速为零，报文不再给出来风方向。'],
    ['5SM','水平能见度为 5 法定英里，约 8 公里。SM 表示法定英里。'],
    ['BKN020','这层云遮住了天空的 5/8 至 7/8。020 表示云底离地 20 × 100 英尺，即 2000 英尺。'],
    ['A2992','A 表示用英寸汞柱报告高度表气压。将小数点放在末两位前，读作 29.92 inHg。'],
  ]
  return <div className="fl-lab">
    <div className="fl-weather">
      <svg viewBox="-206 -206 412 412" role="img" aria-label={`真北风向盘，机头 ${bearing(heading)}，${knots?bearing(from)+' 来风 '+knots+' 节':'静风'}`}>
        <circle r="190" stroke="#416481" fill="#0d1b2b"/>
        {knots>0 && angle!==0 && <path transform={`rotate(${heading})`}
          d={`M0 0V-130A130 130 0 0 ${angle>0?1:0} ${130*Math.sin(radians)} ${-130*Math.cos(radians)}Z`}
          fill="#71dcff" fillOpacity=".11" stroke="#71dcff" strokeOpacity=".52" strokeWidth="1.5"/>}
        <g fill="none" stroke="#314860">
          <circle r="186"/><circle r="130"/><circle r="94" strokeDasharray="3 5"/><circle r="58"/>
          <path d="M0 -131V131 M-131 0H131 M-92 -92L92 92 M-92 92L92 -92"/>
        </g>
        {Array.from({length:72},(_,i)=><path key={i} transform={`rotate(${i*5})`} d={`M0 -185V${i%6===0?-166:i%2===0?-173:-178}`}
          stroke={i%6===0?'#f4faff':'#98b3c9'} strokeWidth={i%6===0?3:1.5}/>)}
        {['N','030','060','E','120','150','S','210','240','W','300','330'].map((label,i)=>
          <text key={label} textAnchor="middle" transform={`rotate(${i*30}) translate(0 -149) rotate(${-i*30})`}
            y={i%3===0?9:7} fill={i%3===0?'#f7fbff':'#9bb7cf'} fontSize={i%3===0?26:19} fontWeight={i%3===0?650:500}>{label}</text>)}
        <g transform={`rotate(${heading})`} color="var(--accent)">
          <path d="M0 -128V128" stroke="currentColor" strokeDasharray="6 5" strokeWidth="2"/>
          <path d="M-7 -132H7L0 -121Z" fill="currentColor"/>
          <Skyhawk/>
        </g>
        {knots>0 && <g transform={`rotate(${from})`} fill="#71dcff">
          <path d={`M-5 -${95+knots}H5V-82H14L0 -63 -14 -82H-5Z`}/>
          <path d="M-13 -84V-107 M13 -84V-107 M-21 -95V-111 M21 -95V-111" stroke="#71dcff" strokeWidth="2.5" strokeLinecap="round"/>
          <path d="M-15 -196H15L0 -178Z"/>
        </g>}
      </svg>
      <div className="fl-components" aria-live="polite">
        <div className="fl-north">真北基准<span>夹角 {knots?Math.abs(angle)+'°':'—'}</span></div>
        {axes.map(({label,value,negative,positive})=><div key={negative} className="fl-axis">
          <div>{label}</div>
          <strong>{Math.abs(value)} <small>kt</small></strong>
          <div aria-hidden="true" className="fl-scale">
            {negative}<div><i style={{left:50+Math.min(0,value)*50/30+'%',width:Math.abs(value)*50/30+'%'}}/></div>{positive}
          </div>
        </div>)}
      </div>
    </div>
    <div className="fl-controls">
      <div className="fl-sliders">
        {sliders.map(({label,value,max,step,set,display})=><label key={label}>
          <span>{label}<b>{display}</b></span>
          <input type="range" aria-label={label} min="0" max={max} step={step} value={value} aria-valuetext={display}
            onChange={e=>set(e.target.valueAsNumber)} style={{backgroundSize:value/max*100+'% 4px, 100% 4px'}}/>
        </label>)}
      </div>
      <div className="fl-metar" role="group" aria-label="METAR 报文片段">
        <strong>METAR</strong>
        {metar.map(([code],i)=><button key={i} aria-pressed={group===i} onClick={()=>setGroup(i)}>{code}</button>)}
      </div>
      <p aria-live="polite">{metar[group][1]}</p>
    </div>
  </div>
}

const alphabet:Record<string,[string,string]> = {
  A:['Alfa','AL-FAH'], B:['Bravo','BRAH-VOH'], C:['Charlie','CHAR-LEE'], D:['Delta','DELL-TAH'],
  E:['Echo','ECK-OH'], F:['Foxtrot','FOKS-TROT'], G:['Golf','GOLF'], H:['Hotel','HOH-TEL'],
  I:['India','IN-DEE-AH'], J:['Juliett','JEW-LEE-ETT'], K:['Kilo','KEY-LOH'], L:['Lima','LEE-MAH'],
  M:['Mike','MIKE'], N:['November','NO-VEM-BER'], O:['Oscar','OSS-CAH'], P:['Papa','PAH-PAH'],
  Q:['Quebec','KEH-BECK'], R:['Romeo','ROW-ME-OH'], S:['Sierra','SEE-AIR-RAH'], T:['Tango','TANG-GO'],
  U:['Uniform','YOU-NEE-FORM'], V:['Victor','VIK-TAH'], W:['Whiskey','WISS-KEY'], X:['Xray','ECKS-RAY'],
  Y:['Yankee','YANG-KEY'], Z:['Zulu','ZOO-LOO'], 0:['Zero','ZEE-RO'], 1:['One','WUN'],
  2:['Two','TOO'], 3:['Three','TREE'], 4:['Four','FOW-ER'], 5:['Five','FIFE'],
  6:['Six','SIX'], 7:['Seven','SEV-EN'], 8:['Eight','AIT'], 9:['Nine','NIN-ER'],
}

const calls = [
  ['Lake Ground,','Lake 是示例机场名。Ground 指地面管制席，飞行员先叫对方。'],
  ['Cessna Three Alfa Bravo,','飞行员报出机型 Cessna 和呼号中的 3、A、B。Alfa 代表 A，Bravo 代表 B。'],
  ['at hangar five,','飞行员报告所在位置，在 5 号机库旁。'],
  ['ready to taxi.','飞行员表示已准备好滑行，正在等候管制指令。'],
  ['Cessna Three Alfa Bravo,','地面管制员先叫飞机的呼号，让飞行员知道这条指令是给谁的。'],
  ['hold short of','在指定跑道外等待，整架飞机都要留在等待线外。这条指令需要复诵。'],
  ['Runway Two Seven.','跑道号逐位读，Two Seven 指 27 号跑道。'],
]

export function Radio() {
  const id = useId()
  const [phrase,setPhrase] = useState(1)
  const [sample,setSample] = useState('3AB')
  const [focus,select] = useState<number|string>(1)
  const letter = typeof focus==='number'?sample[focus]:focus
  const ground = phrase>=4
  return <div className="fl-lab">
    <div className="fl-comms">
      <svg viewBox="0 0 720 128" aria-hidden="true">
        <defs>
          <linearGradient id={id} x2="0" y2="1">
            <stop stopColor="#101e32"/><stop offset=".7" stopColor="#335170"/><stop offset="1" stopColor="#c18d68"/>
          </linearGradient>
        </defs>
        <rect width="720" height="128" fill={`url(#${id})`}/>
        <path fill="#2a4259" d="M0 74L56 56 147 79 188 64 241 79 287 72 329 89 373 69 411 77 508 44 543 62 600 55 661 77 720 59V118H0Z"/>
        <path fill="#1d3144" d="M0 82L42 76 138 91 210 84 288 99 373 77 435 89 520 66 593 72 637 64 720 84V118H0Z"/>
        <path fill="#102033" d="M0 93H82V109H325V90L369 82 413 90V108H443V94H514V108H647V84L690 78 720 84V128H0Z"/>
        <path stroke="#a6d4f7" opacity=".6" strokeWidth="3" strokeDasharray="5 4" d="M332 96H405 M451 100H502 M657 91H720"/>
        <path stroke="#f9b768" strokeWidth="2" strokeDasharray="4 43" d="M0 111H720"/>
        <path stroke="#314963" strokeWidth="3" strokeDasharray="35 17" d="M0 122H720"/>
        <g transform="translate(59 26)">
          <ellipse cx="102" cy="91" rx="90" ry="3" fill="#07111c"/>
          <path fill="#e6edf3" d="M8 49L0 15H10L31 45 95 37 126 21H154L170 39 204 44 211 49 208 58 181 64 130 64Z"/>
          <path fill="#152f48" d="M100 41L126 25H131V40Z M135 25H152L155 40H135Z M156 25L169 40H160Z"/>
          <path fill="#e89a3f" d="M6 27H18L24 36H8Z M14 48Q145 47 207 53L128 57Z"/>
          <path d="M112 22Q115 17 125 17H174L177 23H113Z M-4 43H30L32 48H-4Z" fill="#eef5f9"/>
          <path d="M126 87L137 62 163 22 M195 61L198 87 M209 20V83" stroke="#bacdda" strokeWidth="3" fill="none"/>
          <path d="M205 45L219 51 205 56Z" fill="#f2f6f8"/>
          {[126,198].map(x=><circle key={x} cx={x} cy={85} r="5" stroke="#06101d" strokeWidth="5" fill="#92a4bb"/>)}
          <circle cx="3" cy="15" r="2" fill="#ff7d6a"/>
        </g>
        <g transform="translate(582 16)">
          <path d="M-18 50H18V98H-18Z" fill="#617b91"/>
          <path d="M-14 48H-4V98H-14Z M10 48H18V98H10Z" fill="#2d4357"/>
          <path d="M-35 18H35L28 50H-28Z" fill="#132436"/>
          <path d="M-31 22H31L26 37H-26Z" fill="#97deef"/>
          <path d="M-19 20L-16 40 M0 20V40 M19 20L16 40 M-38 18H38 M-34 42H34 M-21 15V2 M4 15V-6 M16 13V1" stroke="#122031" strokeWidth="3"/>
          <path d="M-26 15L-17 9H18L27 15Z" fill="#516b84"/>
          <circle cx="4" cy="-6" r="2.5" fill="#ff7663"/>
        </g>
        <g transform={ground?'translate(747 0) scale(-1 1)':''} stroke={ground?'#84dcff':'var(--accent)'} fill="none" strokeWidth="2">
          <path d="M238 31Q370 9 507 31" strokeDasharray="5 5"/>
          <path d="M250 22Q255 29 253 37 M259 17Q266 27 263 39 M496 22L508 31 494 36" strokeWidth="3" strokeLinecap="round"/>
        </g>
      </svg>
      <div className="fl-spoken" role="group" aria-label="模拟通话片段">
        {['飞行员','地面管制'].map((speaker,row)=><div key={speaker} role="group" aria-label={speaker}>
          <b>{speaker}</b><div>{calls.map(([text],i)=>(i<4)===(row===0) &&
            <button key={i} lang="en" aria-pressed={i===phrase} onClick={()=>setPhrase(i)}>{text}</button>)}</div>
        </div>)}
      </div>
      <p aria-live="polite">{calls[phrase][1]}</p>
    </div>
    <div className="fl-controls">
      <div className="fl-spelling">
        <label>拼读练习
          <input aria-label="拼读练习" type="text" spellCheck="false" autoComplete="off" maxLength={8} placeholder="A–Z / 0–9" value={sample}
            onChange={e=>{setSample(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''));select(0)}}/>
        </label>
        <div className="fl-letters">{Array.from(sample,(char,i)=>
          <button key={i} aria-pressed={focus===i} aria-label={`第 ${i+1} 个字符 ${char}`} onClick={()=>select(i)}>{char}</button>)}</div>
        <div className="fl-word" aria-live="polite">
          {letter ? <><b>{letter} · {alphabet[letter][0]}</b><span>{alphabet[letter][1]}</span></> : '输入字母或数字'}
        </div>
      </div>
      <div className="fl-keys" role="group" aria-label="航空拼读表">
        {Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',char=>
          <button key={char} lang="en" aria-pressed={char===letter} onClick={()=>select(char)}>
            <b>{char}</b>{alphabet[char][0]}
          </button>)}
      </div>
    </div>
  </div>
}
