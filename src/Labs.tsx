import { useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { initialPanel, readings, setControl } from './panel'
import { standardUnits } from './principles'
import { PowerDiagram } from './PowerDiagram'

const flights=[
  {name:'平飞',pitch:0,bank:0,ias:100,tas:105,feet:3000,vs:0,hdg:'090'},
  {name:'爬升',pitch:8,bank:0,ias:80,tas:84,feet:2800,vs:500,hdg:'090'},
  {name:'右转',pitch:1,bank:23,ias:95,tas:100,feet:3000,vs:0,hdg:'120'},
  {name:'下降',pitch:2,bank:0,ias:75,tas:78,feet:2500,vs:-500,hdg:'180'}
]
const regions=[
  {name:'姿态',box:[197,35,283,208]},
  {name:'空速',box:[38,31,141,304]},
  {name:'高度',box:[498,12,119,287]},
  {name:'升降率',box:[622,50,87,244]},
  {name:'航向',box:[191,245,296,186]}
]

export function Instruments() {
  const [scene,show]=useState(flights[0])
  const [focus,read]=useState(0)
  const {pitch,bank,ias,tas,feet,vs,hdg}=scene
  const [x,y,w,h]=regions[focus].box
  const samples=[
    (pitch?'抬头 '+pitch+'°':'机头水平')+'，'+(bank?'向右倾斜 '+bank+'°':'双翼水平')+'。对照固定的飞机符号和活动的地平线。',
    '指示空速 '+ias+' kt，真空速 '+tas+' kt。地速还要考虑风，不能只看这两项。',
    '指示高度 '+feet+' ft，预选高度 3000 ft。'+(feet===3000?'两者一致。':'比预选值低 '+(3000-feet)+' ft。'),
    vs?(vs>0?'每分钟上升 ':'每分钟下降 ')+Math.abs(vs)+' 英尺。'+(vs<0?'即使机头略微抬起，高度也在下降。':'看高度带右侧的指针方向。'):'升降率为零，高度暂时不变。',
    '机头朝向 '+hdg+'°。罗盘上的青色标记是预选航向 090°。'
  ]
  return <>
    <div className="lab-options lab-tabs">{flights.map(f=><button key={f.name} aria-pressed={scene===f}
      onClick={()=>show(f)}>{f.name}</button>)}</div>
    <svg className="lab-picture" viewBox="0 0 720 442" textAnchor="middle" role="img" aria-label="主飞行显示器读数示意">
      <defs>
        <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#124c9a"/><stop offset="1" stopColor="#5ca9ee"/></linearGradient>
      </defs>
      <rect width="720" height="442" fill="url(#sky)"/>
      <g transform={'translate(338 173) rotate('+-bank+') translate(0 '+pitch*5+')'}>
        <rect x="-500" width="1000" height="540" fill="#784722"/>
        <path d="M-500 0H500" stroke="white" strokeWidth="3"/>
        {[-20,-15,-10,-5,5,10,15,20].map(t=><g key={t} transform={'translate(0 '+-t*5+')'}>
          <path d={t%10?'M-20 0H20':'M-48 0H48'} stroke="white" strokeWidth="2"/>
          {t%10===0 && <text x="-68" y="6">{Math.abs(t)}</text>}
        </g>)}
      </g>
      <path d="M247 94 A120 120 0 0 1 429 94" fill="none" stroke="white" strokeWidth="3"/>
      <path d="M328 50h20l-10 16Z" fill="#fff"/>
      <path d="M210 168h65l22 13h-32l-8-5h-47ZM466 168h-65l-22 13h32l8-5h47ZM330 173l8-8 8 8-8 8Z" fill="#ffda31" stroke="#17140a" strokeWidth="2"/>
      <g fill="#182638bf" stroke="#fff8">
        <rect x="55" y="44" width="98" height="247"/><rect x="508" y="44" width="98" height="247"/>
        <path d="M628 60h48v222h-48z"/>
      </g>
      <path d="M151 64V264" stroke="#43e290" strokeWidth="8"/>
      {[-2,-1,0,1,2].map(i=><g key={i} transform={'translate(0 '+(173-i*50)+')'}>
        <path d="M132 0h16M508 0h12M628 0h16" stroke="#fff" strokeWidth="2"/>
        {i!==0 && <><text x="96" y="7">{ias+i*10}</text><text x="560" y="7">{feet+i*100}</text></>}
      </g>)}
      <path d="M48 148h86l17 25-17 25H48ZM606 148h-81l-17 25 17 25h81Z" fill="#0b121c" stroke="#fff" strokeWidth="2"/>
      <text x="97" y="184" fontSize="34">{ias}</text><text x="561" y="183" fontSize="30">{feet}</text>
      <g fill="#07131f"><rect x="46" y="294" width="125" height="35"/><rect x="507" y="16" width="100" height="36"/></g>
      <text x="108" y="318">TAS {tas} KT</text><text x="557" y="42" fill="#5bf7ff" fontSize="26">3000</text>
      <g transform={'translate(628 '+(173-vs/10)+')'}>
        <path d="M0 0l11 -18h65v36H11Z" fill="#070e17"/><text x="40" y="7">{vs>0?'+':''}{vs}</text>
      </g>
      <circle cx="338" cy="419" r="127" fill="#12191fc9" stroke="white"/>
      <g transform={'rotate('+-Number(hdg)+' 338 419)'}>
        {Array.from({length:36},(_,i)=><g key={i} transform={'rotate('+i*10+' 338 419)'}>
          <path d="M338 295v10" stroke="#fff" strokeWidth="2"/>
          {i%3===0 && <text x="338" y="330" fontSize="21">{({0:'N',9:'E',18:'S',27:'W'} as Record<number,string>)[i]??i}</text>}
        </g>)}
        <path d="M443 409h17v20h-17l7-10Z" fill="#5cf9fd" stroke="#123145"/>
      </g>
      <rect x="296" y="249" width="84" height="36" fill="#080f18"/><text x="338" y="276" fontSize="25">{hdg}°</text>
      <path d="M338 383v50m-34-24h68" stroke="#fff" strokeWidth="5"/>
      <rect x={x} y={y} width={w} height={h} rx="9" fill="none" stroke="#ffcb67" strokeWidth="4"/>
    </svg>
    <div className="part-info">
      <div className="lab-options">{regions.map(({name},i)=><button key={name} aria-pressed={focus===i}
        onClick={()=>read(i)}>{name}</button>)}</div>
      <p role="status">{samples[focus]}</p>
      <p className="lab-note">PFD 读数练习 · 四幅定格示意，选一项查看对应的金色框。</p>
    </div>
  </>
}

const strokes=[
  ['进气','进气门打开，活塞下移，吸入燃油和空气的混合气。'],
  ['压缩','两个气门关闭，活塞上移，混合气被压缩。'],
  ['做功','压缩行程末端点火，气体膨胀推动活塞下移，曲轴获得动力。'],
  ['排气','排气门打开，活塞上移，把燃烧后的废气排出气缸。']
]

export function Engines() {
  const [jet,compare]=useState(false)
  const [step,move]=useState(0)
  const down=step%2===0
  const color=['#75d7ff','#a8d4ed','#ffa04d','#c9c1b6'][step]
  return <>
    <div className="lab-options lab-tabs">
      <button aria-pressed={!jet} onClick={()=>compare(false)}>活塞发动机</button>
      <button aria-pressed={jet} onClick={()=>compare(true)}>涡扇发动机</button>
    </div>
    <svg className="lab-picture" viewBox="0 0 720 397" role="img" aria-label={jet?'涡扇发动机气流剖面':'气缸和曲轴的四冲程剖面'}>
      <defs><linearGradient id="steel" x2="0" y2="1">
        <stop stopColor="#dbe8f5"/><stop offset=".5" stopColor="#75859b"/><stop offset="1" stopColor="#384459"/>
      </linearGradient></defs>
      {jet?<g>
        {[1,-1].map(s=><g key={s} transform={'translate(0 203) scale(1 '+s+')'}>
          <path d="M121 111Q100 142 144 145H300L517 103L328 118Q260 123 121 111M268 47L514 38L626 24L527 54L345 76Q303 79 268 47" fill="url(#steel)"/>
          <path d="M185 8L202 110H220L212 8M280 4L295 48H304L299 6M317 6L330 46H339L333 6M353 0L367 42H376L370 0M476 8L481 35H495L490 8M513 8L518 35H532L523 8" fill="url(#steel)"/>
          <path d="M392 21Q390 6 405 10L464 18L413 33Q390 38 392 21" fill="#ff9d52"/>
          <path d="M42 79C183 79 339 102 655 68M42 34Q135 24 271 31" fill="none" stroke="#7bd5ff" strokeWidth="5" className="lab-flow"/>
          <path d="M466 22L674 17" stroke="#ff9d52" strokeWidth="5" className="lab-flow"/>
        </g>)}
        <path d="M145 203Q158 184 203 188L390 197H545L597 203L545 209H390L203 218Q158 222 145 203" fill="url(#steel)"/>
        <text x="73" y="39">风扇</text><path d="M125 33H197V98" stroke="#aac0d3" fill="none"/>
        <text x="297" y="38" fill="#8edaff">外涵道气流 →</text><text x="574" y="253" fill="#ffb071">核心喷流 →</text>
        <text x="45" y="382">推力 ←</text><text x="324" y="385" textAnchor="middle">压气机</text><text x="436" y="385" textAnchor="middle">燃烧室</text><text x="591" y="385" textAnchor="middle">涡轮</text>
        <path d="M324 249V362M429 247L436 362M509 249L591 363" stroke="#aac0d3" fill="none"/>
      </g>:<g>
        <rect x="254" y="84" width="212" height="74" fill={color} opacity=".37"/>
        <path d="M247 228V77H274V54Q273 30 242 30H166M473 228V77H446V54Q447 30 478 30H554M166 55H245V82M554 55H475V82M320 76H400"
          stroke="#8197ae" strokeWidth="13" fill="none"/>
        <text x="54" y="51">进气道</text><text x="581" y="51">排气道</text>
        {[0,3].map(i=><g key={i} transform={'translate('+(i===0?296:424)+' '+(i===step?100:77)+')'}>
          <path d="M0 -57V0M-25 0H25" stroke={i===step?color:'#d1e4ed'} strokeWidth="9"/>
        </g>)}
        {step===0 && <path d="M175 43H260Q283 50 279 82T288 136" stroke={color} fill="none" strokeWidth="5" className="lab-flow"/>}
        {step===3 && <path d="M432 137Q440 126 441 82T460 43H545" stroke={color} fill="none" strokeWidth="5" className="lab-flow"/>}
        <path d="M360 36V88" stroke="#f1de99" strokeWidth="12"/>
        {step===2 && <path fill="#ffe692" d="M360 89L370 110L392 97L383 117L416 123L371 135L366 150L351 130L317 134L336 117L319 101L352 112Z"/>}
        <circle cx="360" cy="312" r="61" fill="#334659" stroke="#9eb0c0" strokeWidth="4"/>
        <circle cx="360" cy="312" r="17" fill="#162638" stroke="#8196a9" strokeWidth="7"/>
        <path d={'M360 184L'+(down?405:315)+' 312'} stroke="url(#steel)" strokeWidth="26"/>
        <circle cx={down?405:315} cy="312" r="14" fill="#8799ac" stroke="#c7dfed" strokeWidth="4"/>
        <rect x="254" y="156" width="212" height="51" rx="4" fill="url(#steel)"/>
        <path d="M254 165H466M254 174H466" stroke="#405069" strokeWidth="4"/>
        <path d="M464 187H549M424 314H549" stroke="#8396a9"/>
        <text x="565" y="194">活塞</text><text x="565" y="321">曲轴</text>
        <g transform={'translate(166 175) scale(1 '+(down?1:-1)+')'}>
          <path d="M0 -48V48M-13 31L0 48L13 31" stroke={color} strokeWidth="6" fill="none"/>
        </g>
        <text x="90" y="262" fill={color}>活塞{down?'下移':'上移'}</text>
      </g>}
    </svg>
    <div className="part-info">
      {jet?<><h2>两股气流，一起提供推力</h2>
        <p>一部分空气进入核心机，经过压缩、燃烧，推动涡轮旋转。涡轮带动前面的风扇，大量空气从外围的外涵道向后流出。</p></>:
        <><div className="lab-options">{strokes.map(([name],i)=><button key={name}
          aria-pressed={i===step} onClick={()=>move(i)}>{name}</button>)}</div>
          <p role="status">{strokes[step][1]}</p>
          <button className="lab-ghost" onClick={()=>move((step+1)%4)}>下一冲程<ArrowRight/></button></>}
      <p className="lab-note">原理剖面 · 为方便观察，图中省略部分零件，未按实物比例绘制。</p>
    </div>
  </>
}

export function Power() {
  const [p,set]=useState(()=>initialPanel('cold'))
  const running=p.engine==='running'
  const r=readings(p)
  return <>
    <PowerDiagram panel={p} experiment/>
    <div className="part-info">
      <div className="row"><h2>供电实验</h2>
        <button className="lab-ghost" onClick={()=>set(initialPanel('cold'))}><RotateCcw/>全部关闭</button></div>
      <p role="status">{r.charging?'发电机正在供电，主电池充电。比较主母线电压和主电池电流。':
        p.controls.Bat?'主电池正在放电。接通 BUS 2 看副屏，再接通 ALT 并让发动机运转。':
        p.controls.Standby?'备用电池在供电，观察主屏与副屏的差别。':'先接通 BAT，看看哪一块屏幕获得了电力。'}</p>
      <div className="part-buttons">
        {([['Bat','BAT'],['Alt','ALT'],['Bus1','BUS 1'],['Bus2','BUS 2'],['Standby','STBY BATT']] as const).map(([id,label])=>
          <button key={id} aria-pressed={!!p.controls[id]}
            onClick={()=>set(setControl(p,{type:'SET',id,value:1-p.controls[id]}))}>{label}</button>)}
        <button aria-pressed={running} onClick={()=>set({...p,engine:running?'stopped':'running',rpm:running?0:1000})}>发动机运转</button>
      </div>
      <p className="lab-note">绿色表示供电路径 · BUS 1 给主屏另一条供电路径，也给前部与主屏风扇供电。实验只画设备供电，省略自检。不会操作你的座舱。</p>
    </div>
  </>
}

export function Units() {
  const [kind,choose]=useState(standardUnits.kt)
  const [input,type]=useState(String(kind.sample))
  const [dist,fly]=useState(30)
  const [gs,speed]=useState(60)
  const value=kind.convert(Number(input))
  const valid=input!=='' && Number(input)>=0 && Number.isFinite(value)
  const time=Math.round(dist/gs*600)/10
  return <>
    <svg viewBox="0 0 720 224" className="lab-picture" aria-label="直飞航段示例" role="img">
      <defs>
        <pattern id="grid" width="42" height="42" patternUnits="userSpaceOnUse">
          <path d="M0 42V0H42" fill="none" stroke="#9ec8f02e"/>
        </pattern>
      </defs>
      <rect width="720" height="224" fill="url(#grid)"/>
      <g fill="none" stroke="#7eb2e342" strokeWidth="2">
        <path d="M-60 210Q82 179 142 52T334 6M-38 240Q96 192 161 74T353 22M356 220Q490 114 593 152T786 60"/>
      </g>
      <path d="M77 145L643 84" stroke="#87d4ff" strokeWidth="3" strokeDasharray="10 8" className="lab-flow"
        style={{animationDuration:60/gs+'s'}}/>
      <g fill="#1a2836" stroke="#bddefb" strokeWidth="4">
        <circle cx="77" cy="145" r="8"/><circle cx="643" cy="84" r="8"/>
      </g>
      <path d="M-42 0l-3 -22 6 0 10 18h19L-22 -51h9L8 -6Q49 -8 49 0Q49 8 8 6L-13 51H-22L-10 4H-29L-39 22H-45Z"
        transform="translate(170 135) rotate(-6)" fill="#ffc16b"/>
      <text x="50" y="193">起点</text><text x="596" y="54">目的地</text>
      <text x="317" y="75" fontSize="28" fill="#92d8fb">{dist} NM</text>
      <text x="387" y="173" fontSize="31">{time} 分钟</text>
    </svg>
    <div className="part-info">
      <label className="lab-slider">航程<input type="range" aria-label="航程" min="5" max="150" step="5"
        value={dist} onChange={e=>fly(e.target.valueAsNumber)}/><b>{dist} NM</b></label>
      <label className="lab-slider">地速<input type="range" aria-label="地速" min="30" max="300" step="5"
        value={gs} onChange={e=>speed(e.target.valueAsNumber)}/><b>{gs} kt</b></label>
      <p className="lab-note">保持地速不变，时间（分钟）＝ 航程（NM）÷ 地速（kt）× 60</p>
      <h2 className="converter-title">单位换算</h2>
      <div className="lab-options">{Object.values(standardUnits).map(k=><button key={k.name} aria-pressed={kind===k}
        onClick={()=>{choose(k);type(String(k.sample))}}>{k.name}</button>)}</div>
      <div className="unit-entry">
        <label><input type="number" step="any" min="0" aria-label={kind.unit} value={input}
          onChange={e=>type(e.target.value)}/>{kind.unit}</label>
        <ArrowRight/>
        <output>{valid?value.toLocaleString('zh-CN',{maximumFractionDigits:3})+' '+kind.to:'请输入非负数'}</output>
      </div>
      {kind===standardUnits.mach && <p className="lab-note">示例取标准大气海平面声速约 340.3 m/s。实际声速会随温度改变。</p>}
    </div>
  </>
}
