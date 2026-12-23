import { useId, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { FlightLesson } from './course'
import { initialTrim, trimInput, trimView, wheelLimit } from './climbModel'
import './climb.css'

export function ClimbPractice() {
  const [state,setState]=useState(initialTrim)
  const {scenario,released,wheel,feedback}=state
  const {force,effort,drift,trim,pitch,speed,height,vsi}=trimView(state)
  const sky=useId()
  const tone=drift?'var(--gold)':'var(--mint)'
  const angle=drift?Math.sign(drift)*5+drift*2:0
  const toggle=released?'重新稳住':'模拟松手'
  return <div className="fl-climb">
    <div className="fl-climb-tools">
      <div className="fl-pick" role="group" aria-label="平飞时的起始用力">
        {(['起初前推','起初后拉'] as const).map(label=>
          <button key={label} aria-pressed={scenario===label} onClick={()=>setState(trimInput(state,label))}>{label}</button>)}
      </div>
      <button onClick={()=>setState(initialTrim)}><RotateCcw/>复位</button>
    </div>
    <svg className="fl-climb-view" role="img" viewBox="0 0 344 238"
      aria-label={`配平示意，${force}，机头${pitch}，空速${speed}，高度${height}，升降率${vsi}，配平轮${trim}。`}>
      <defs>
        <linearGradient id={sky} x2="0" y2="1">
          <stop stopColor="#193c62"/><stop offset="1" stopColor="#94c5d4"/>
        </linearGradient>
      </defs>
      <rect width="344" height="238" fill="#101e2c"/>
      <rect width="344" height="116" fill={`url(#${sky})`}/>
      <path d="M0 49Q8 36 23 41Q38 25 56 42Q68 40 76 49ZM262 77Q269 64 285 66Q296 46 319 58Q333 52 344 60V77Z" fill="#e6f7ff" opacity=".32"/>
      <path d="M0 95L31 83L47 86L71 77L103 94L133 88L175 100L211 91L232 93L273 80L291 85L319 76L344 84V116H0" fill="#648ba0"/>
      <path d="M0 97L41 91L93 102L126 99L175 108L241 103L281 94L298 97L344 92V116H0" fill="#3c6474"/>
      <path d="M0 105L46 101L152 114L247 109L310 104L344 105V116H0" fill="#254857"/>
      <path d="M0 65H344" stroke="#e0f6fa" strokeDasharray="6 5" opacity=".8"/>
      <g fill="#fff" fontSize="17" fontWeight="600">
        <text x="14" y="25">{released?'模拟松手':'手动平飞'}</text>
        <text x="330" y="25" textAnchor="end">机头{pitch}</text>
      </g>
      <g transform="translate(191 65)">
        <g className="fl-climb-plane" style={{transform:`translateY(${-drift}px) rotate(${-angle}deg)`}}>
          <path d="M10 9L5 30M46 8L50 29" stroke="#f3ecd8" strokeWidth="3"/>
          <circle cx="5" cy="30" r="6" fill="#142331" stroke="#c8d3d6"/>
          <circle cx="50" cy="29" r="4.6" fill="#142331" stroke="#c8d3d6"/>
          <path d="M-95 -8L-103 -34H-92L-69 -10L-29 -12L-14 -22H20L33 -7L56 -4Q63 -3 63 5L59 10L34 11L25 15H-5L-33 6L-94 -2Z" fill="#fff6dd" stroke="#203c51" strokeWidth="1.4"/>
          <path d="M-100 -25L-103 -34H-92L-78 -18L-94 -24ZM-83 -7L0 5L60 3L59 7L0 9Z" fill="#d98437"/>
          <path d="M-67 -4L3 10L52 8L34 11L-3 13Z" fill="#1e5362"/>
          <path d="M-22 -10L-12 -19H-1V-6L-19 -7ZM2 -19H15L17 -6H2ZM18 -19H21L31 -7H20Z" fill="#183c52"/>
          <path d="M-106 -7H-77L-72 -4H-109ZM-26 -23L19 -26Q28 -26 31 -21L-24 -19Z" fill="#f9fbf5" stroke="#254155" strokeWidth="1.5"/>
          <path d="M-18 -19L12 13" stroke="#244455" strokeWidth="4"/>
          <path d="M-18 -19L12 13" stroke="#e4eee8" strokeWidth="2"/>
          <ellipse cx="66" cy="2" rx="3" ry="26" fill="#10354a" opacity=".4"/>
          <path d="M62 -2L71 2L62 6Z" fill="#f4b663"/>
        </g>
      </g>
      <path d="M115 129V164M229 129V164M13 177H331" stroke="#37495b" strokeWidth="1"/>
      <g textAnchor="middle" fontSize="17" fill="#c4d1dd">
        <text x="57" y="139">空速</text><text x="172" y="139">高度</text><text x="287" y="139">升降率</text>
        <g fontSize="19" fontWeight="600" fill={tone}>
          <text x="57" y="163">{drift>0?'↘':drift<0?'↗':'→'} {speed}</text>
          <text x="172" y="163">{drift>0?'↗':drift<0?'↘':'→'} {height}</text>
          <text x="287" y="163">{vsi}</text>
        </g>
        <text x="42" y="201">驾驶盘</text><text x="42" y="227">配平轮</text>
        <text x="290" y="201" fill={effort?'var(--gold)':'var(--mint)'}>{force}</text>
        <text x="290" y="227" fill="var(--mint)">{trim}</text>
      </g>
      <path d="M87 195H237M87 221H237" stroke="#40566a" strokeWidth="4" strokeLinecap="round"/>
      <path d="M162 186V204M162 212V230" stroke="#adc0d0"/>
      {effort?<g transform={`translate(162 195) scale(${Math.sign(effort)} 1)`} fill="var(--gold)">
        <rect y="-2" width={Math.abs(effort)*15-6} height="4"/>
        <path transform={`translate(${Math.abs(effort)*15} 0)`} d="M0 0L-9 -7V7Z"/>
      </g>:<circle cx="162" cy="195" r="5" fill="var(--mint)"/>}
      <circle cx={162+wheel*25} cy="221" r="6" fill="var(--mint)" stroke="#102735"/>
    </svg>
    <div className="fl-climb-buttons" role="group" aria-label="配平与操纵">
      <button disabled={released||wheel===-wheelLimit} onClick={()=>setState(trimInput(state,'向后转'))}>向后转<small>NOSE UP</small></button>
      <button disabled={released||wheel===wheelLimit} onClick={()=>setState(trimInput(state,'向前转'))}>向前转<small>NOSE DOWN</small></button>
      <button onClick={()=>setState(trimInput(state,toggle))}>{toggle}</button>
    </div>
    <p role="status">{feedback}</p>
  </div>
}

export const climb:FlightLesson={
  id:'climb',title:'爬升与平飞',goal:'从爬升改为平飞，保持航向和高度',
  before:'接上节课的初始爬升。先暂停游戏，读完操作详解，核对离场航向、目标高度和本次巡航设置。本例在晴天微风中手动直飞。座舱图只标位置，停机读数不能当作目标。',
  cues:['稳住航向，核对爬升空速','接近目标高度，平顺放低机头','调好巡航动力，稳定后配平卸力'],
  question:'哪些读数说明已经平飞？配平后，手上需要的力有什么变化？',
  steps:[
    {title:'用空速检查爬升姿态',spot:'ias',action:'恢复游戏后，看远处地平线，核对爬升动力。按机内检查单确认爬升空速和襟翼设置。若动力正常、机头过高且空速在掉，稍松拉力再观察。',
      where:'左座主屏（PFD）左边空速带的黑色读数窗。KIAS 表示以节为单位的指示空速。',why:'爬升时机头抬得太高，高度可能仍在增加，空速却越来越低。',check:'空速在本次爬升参考范围内趋稳。交替看窗外和主屏，确认高度仍在增加。'},
    {title:'守住离场航向',spot:'hsi',action:'按游戏指令选定前方远处的参照物，保持两翼水平。若机翼倾斜，轻转驾驶盘改平并用脚蹬协调。航向有偏差时，用小坡度转回，接近目标就回平。',
      where:'PFD 下方罗盘（HSI）正上方黑底窗口读当前航向。左上方青色 HDG 是预选航向。',why:'航向是机头所指的方向。有风时，飞机在地面上经过的路线可能偏向一侧。',check:'机翼回平，当前航向不再持续变化。改变动力后再核对一次。'},
    {title:'看清离目标高度还有多远',spot:'height',action:'短看几次当前高度，与获准的目标高度比较。随着差距缩小，准备改平，也就是从爬升过渡到保持高度。',
      where:'PFD 右边高度带，黑色窗口显示当前高度，图中单位为英尺（ft）。上方的预选高度要分开看。',why:'飞机需要一段时间才能停止爬升。等读数正好到目标才动手，容易爬过头。',check:'能说出现在的高度、目标高度，以及两者的差距是在缩小还是扩大。'},
    {title:'用升降率判断改平时机',spot:'vsi',action:'看高度带紧右侧的升降率指示（VSI），再看目标还差多少。相同条件下，爬得越快，越要提前开始改平。',
      where:'升降率刻度中间为零，上方表示爬升，下方表示下降。图中刻度“1”代表每分钟一千英尺（1,000 ft/min）。',why:'高度告诉你飞到了哪里，升降率告诉你高度变得多快。',check:'爬升时升降率为正，高度读数也在增大。两者都要看，别只追着指针动。'},
    {title:'平顺放低机头，逐渐停止爬升',spot:'attitude',action:'接近目标时，逐渐减小拉力，必要时轻轻前推，让机头相对远处地平线降低。保持航向，随空速增加小幅修正俯仰，让高度停在目标附近。',
      where:'先看窗外，再看 PFD 中央的固定飞机符号和蓝棕交界的地平线。放低机头时，屏幕上的地平线向上移。',why:'平飞看高度能否保持。不同空速下能保持高度的姿态不同，不必把飞机符号压在地平线上。',check:'升降率逐渐接近零，高度带连续几次读数基本不变。若高度开始下降，减小前推量。'},
    {title:'加速到巡航，再调整动力',spot:'throttle',action:'改平后先暂时保持爬升动力，让飞机加速。达到计划巡航空速时，平稳调到本次巡航功率，同时用驾驶盘稳住高度，脚蹬配合保持方向。',
      where:'面板下沿黑色 THROTTLE 是油门。右屏左侧看 RPM（转速），左屏看空速和高度。',why:'加速和动力变化都会改变机头趋势。姿态和速度还在变时，手上需要的力也会变。',check:'转速符合本次设置，航向、空速和高度都趋稳，升降率接近零。'},
    {title:'稳住后，小量转轮减轻手力',spot:'trim',action:'握住驾驶盘保持姿态。一直要前推，就把配平轮向前转一点（NOSE DOWN）。一直要后拉，就向后转一点（NOSE UP）。每次只转一点，边稳住边减轻用力。',
      where:'中央台黑色竖轮 ELEV TRIM。用设备操作时，先在游戏中核对升降舵配平方向。',why:'配平能减轻维持当前姿态所需的持续用力，不能自动保持高度。若转反或转过头，手会更累或要反向施力。',check:'轻握时机头没有明显偏离，空速和高度仍稳。没有力反馈时，看保持姿态所需的持续输入是否减小。'},
    {title:'放轻手，再看一轮',action:'手留在操纵器上，逐渐减小持续输入。看外界、航向、空速、高度和升降率。发现偏离，先用驾驶盘和油门恢复稳定，再决定是否微调配平。',
      where:'回看前方参照物和主屏。图解中的“模拟松手”只用于比较趋势，游戏里不用突然松开操纵器。',why:'动力、空速或气流一变，原先的配平可能不再合适。',check:'能保持航向和高度，空速稳定，手不必一直推或拉。暂停游戏再回来复盘。'}
  ],
  issues:[
    {id:'nose-up',symptom:'机头持续抬高',explain:'改平加速时机头可能又抬起来。若一直需要前推才能稳住，也可能是抬头配平偏多。',next:'先轻推驾驶盘稳住，核对动力、空速和高度。稳定后若仍要前推，往 NOSE DOWN 方向微调，观察前推用力能否减轻。'},
    {id:'nose-down',symptom:'机头持续低下去',explain:'改平时推得太多、动力变化或低头配平偏多，都可能让机头继续降低。',next:'先减小前推，必要时轻拉，核对动力和空速。恢复稳定后若仍要后拉，往 NOSE UP 方向微调。'},
    {id:'oscillation',symptom:'机头一上一下，反复振荡',explain:'刚做完一次修正就反向推拉，或一边改姿态一边大幅转配平轮，容易反复越过目标。',next:'先停转配平轮，减小推拉幅度。看远处稳住姿态，比较几次高度和升降率趋势，再决定是否还要修正。'},
    {id:'speed-loss',symptom:'爬升时空速一直下降',explain:'高度还在增加，不能说明空速合适。先分辨机头过高、动力不足，还是襟翼设置不符。',next:'核对转速、襟翼和爬升参考。动力正常且拉得太多时，稍松拉力，观察空速趋势。若有告警，先暂停游戏并重置练习。'},
    {id:'release',symptom:'松手后偏离原来的姿态',explain:'刚才可能一直靠手稳住飞机。普通手柄和摇杆的回中弹力，也不能直接代表飞机上的操纵力。',next:'暂停后查设备回中和重复绑定，键盘松键未必回中。再练时稳住姿态和动力，少量配平，逐渐减小输入，对照机头和空速趋势。'}
  ],
  Practice:ClimbPractice
}
