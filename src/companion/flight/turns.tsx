import { useId, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { FlightLesson } from './course'
import { initialTurn, turnInput, turnView } from './turnsModel'
import './turns.css'

export function TurnPractice() {
  const [state,setState]=useState(initialTurn)
  const {heading,selected,bank,course,target,heights,question,choices}=turnView(state)
  const choose=(choice:string)=>setState(turnInput(state,choice))
  const attitude=bank>0?'右坡度':bank<0?'左坡度':'机翼水平'
  const sky=useId()
  return <div className="fl-turns">
    <div className="fl-turns-tools">
      <div className="fl-pick" role="group" aria-label="机动练习">
        {['转弯','高度'].map(label=><button key={label} aria-pressed={state.mode===label} onClick={()=>choose(label)}>{label}</button>)}
      </div>
      <button onClick={()=>choose('换情景')}>换情景</button>
      <button onClick={()=>choose('复位')}><RotateCcw/>复位</button>
    </div>
    <svg className="fl-turns-view" role="img" viewBox="0 0 344 264" textAnchor="middle" fill="white" fontSize="17"
      aria-label={`机动示意，${attitude}，当前航向 ${heading}，预选航向 ${selected}，三次高度读数为 ${heights.join('、')} 英尺。`}>
      <defs>
        <linearGradient id={sky} x2="0" y2="1">
          <stop stopColor="#183c62"/><stop offset="1" stopColor="#529bd0"/>
        </linearGradient>
      </defs>
      <g transform={`rotate(${-bank} 172 58)`}>
        <rect x="-24" y="-56" width="392" height="120" fill={`url(#${sky})`}/>
        <rect x="-24" y="64" width="392" height="100" fill="#865635"/>
        <path d="M-24 64H368M161 50H183M161 78H183M149 92H195" stroke="white"/>
        <path d="M165 6H179L172 16Z"/>
        {[-60,-45,-30,-20,-10,10,20,30,45,60].map(angle=>
          <path key={angle} transform={`rotate(${angle} 172 58)`} d={angle%30?'M172 11V16':'M172 5V16'} stroke="white"/>)}
      </g>
      <path d="M172 16L165 26H179ZM165 28H179V32H165Z" stroke="#243442" strokeWidth=".8"/>
      <path d="M95 58H131V66H138V54H95ZM249 58H213V66H206V54H249ZM168 54H176V62H168Z" stroke="#142535" fill="#ffc85a"/>
      <text x="14" y="26" textAnchor="start">姿态</text>
      <text x="330" y="26" textAnchor="end">{attitude}</text>
      <rect y="104" width="344" height="160" fill="#112436"/>
      <g fill="#68e3fa">
        <text x="15" y="126" textAnchor="start">预选 HDG</text>
        <text x="15" y="149" textAnchor="start" fontSize="20" fontWeight="600">{selected}</text>
      </g>
      <text x="330" y="128" textAnchor="end">当前航向</text>
      <path d="M216 122H254" stroke="#94aabc"/>
      <path d="M136 107H208V136H178L172 143L166 136H136Z" fill="#020509" stroke="#c6d3de" strokeWidth="1"/>
      <text x="172" y="129" fontSize="22" fontWeight="600">{heading}</text>
      <g transform={`rotate(${-course} 172 294)`}>
        <circle cx="172" cy="294" r="150" fill="#071421" stroke="#8095a6"/>
        {Array.from({length:29},(_,i)=><path key={i} transform={`rotate(${(i-14)*5} 172 294)`}
          d={i%2?'M172 144V150':'M172 144V155'} stroke="#d8e6ee"/>)}
        {['33','N','3'].map((label,i)=>
          <text key={label} transform={`rotate(${(i-1)*30} 172 294)`} x="172" y="173" fontWeight="600">{label}</text>)}
        <path transform={`rotate(${target} 172 294)`} d="M160 144H184V154H178L172 148L166 154H160Z" fill="#59e4ff" stroke="#092338" strokeWidth="1"/>
      </g>
      <path d="M172 180L175 190L189 196V199L175 196V203L181 206V208H163V206L169 203V196L155 199V196L169 190Z"/>
      <rect y="213" width="344" height="51" fill="#1a3043"/>
      <text x="14" y="244" textAnchor="start" fill="#ccdae5">高度 ft</text>
      <path d="M143 238H169L163 232M169 238L163 244M234 238H260L254 232M260 238L254 244" fill="none" stroke="#95afc4"/>
      {heights.map((value,i)=><text key={i} x={110+i*91} y="246" fontSize="21" fontWeight="600" fill="var(--mint)">{value}</text>)}
    </svg>
    <p>{question}</p>
    <div className="fl-turns-answers" role="group" aria-label="看图判断">
      {/* 改平后原位切到再练，键盘焦点跟着最后一个选项。 */}
      {choices.map((choice,i)=><button key={choices.length-i} onClick={()=>choose(choice)}>{choice}</button>)}
    </div>
    <p role="status">{state.feedback}</p>
  </div>
}

export const turns:FlightLesson={
  id:'turns',title:'基础机动',goal:'浅转弯守高度，直飞练升降',
  before:'先暂停游戏，在这里练读表。回到游戏，在高度和空间充足的练习空域手动直飞，稳定平飞后再选一项练。遵守游戏许可，不擅改离场航向或高度。图中数字只用于例题。',
  cues:['先扫视，确认空间和许可','浅转弯守高度，接近目标就回平','直飞练升降，核对空速和高度'],
  question:'转弯时，哪些读数说明机翼已回平、航向和高度都稳住了？直飞时怎样判断升降？',
  steps:[
    {title:'先扫视，再定目标',action:'看前方、两侧和上下方，特别留意准备转向的一侧。确认没有其他飞机或地形影响练习。先记住平飞时的航向、空速和高度，再选获准的目标。',
      where:'看窗外远处的地平线和参照物，再扫一眼左座主飞行显示器（PFD）。',why:'转弯会改变前方视野。练习时也要不断观察周围。',check:'能保持直线平飞，确认有足够的高度和空域。条件不符就暂停，另选场景。'},
    {title:'看当前航向，判断往哪边转',spot:'hsi',action:'从当前航向沿罗盘找目标。例题从 350° 转到 010°，向右跨过正北只转 20°。反过来从 010° 回到 350°，向左更近。游戏指定了方向就按指令飞。',
      where:'PFD 下方罗盘（HSI）正上方黑底窗口是当前航向。左上青色 HDG 是预选航向。座舱图里 360° 和 000° 都表示正北。',why:'航向是机头所指方向。手动飞行时，改变预选值只移动标记。风还可能让地面航迹偏离航向。',check:'能分开读出两个值，指出目标在机头哪侧。'},
    {title:'让一侧机翼稍低，配合方向舵',spot:'attitude',action:'确认转弯一侧空旷。右转就轻向右转驾驶盘，配合右舵，左转反过来。建立小坡度后减小滚转输入，按需要微调驾驶盘和脚蹬。',
      where:'看窗外地平线，再看 PFD 中央。右坡度时，蓝棕交界的地平线逆时针转。坡度指针下方的短横条显示侧滑。',why:'滚转改变机翼倾斜的角度，也就是坡度。飞机倾斜后，升力的一部分使飞机转弯。方向舵用来协调机头和机身的运动。',check:'坡度不再加大，短横条与指针居中对齐。右转时实际航向顺时针变化，罗盘刻度向左移。'},
    {title:'稳住浅坡度，检查高度和空速',spot:'ias',action:'保持对外观察，短看高度和空速。空速充足时，按需轻加一点拉力来保持高度。若空速有下降趋势，核对动力并适量补油门。',
      where:'PFD 左边看指示空速，右边看当前高度和升降率。',why:'机翼倾斜后，原来的升力向上托住飞机的部分变小了。只顾拉盘还可能损失空速。',check:'航向持续变化，高度和空速基本稳定。若无法兼顾，先协调回平，恢复直飞。'},
    {title:'接近目标，提前改平机翼',action:'右转时向左轻转驾驶盘，配合左舵。左转时反过来。随着坡度减小，逐渐放松刚才加的拉力。两翼回平就收住滚转和方向舵输入。',
      where:'交替看窗外、姿态指示和罗盘正上方的当前航向。',why:'改平需要时间，机翼还斜着时航向仍会变化。提前多少取决于转弯情况。',check:'两翼水平，当前航向在目标附近稳定，空速和高度都稳。重新扫视，再考虑反方向练习。'},
    {title:'直飞时，连续看几次实际高度',spot:'height',action:'回到稳定直飞。像“高度”题一样，比较几次实际读数，再用升降率核对。要保持高度时，小幅修正俯仰，同时留意空速和动力。',
      where:'PFD 右边高度带黑色窗口读当前高度，单位为英尺（ft）。高度带上方是预选值，右侧是升降率（VSI）。',why:'机翼水平仍可能爬升或下降。一次高度读数只告诉你现在飞到多高。',check:'读数连续增加表示爬升，连续减小表示下降。高度趋稳时，升降率也应接近零。'},
    {title:'另选一次直飞，练习改变高度',spot:'throttle',action:'重新扫视，确认新高度和许可。爬升时按清单设爬升动力，平顺抬头。下降时适量减小动力，平顺降低机头。都要用俯仰配合动力，守住计划空速，用脚蹬协调。',
      where:'面板下方黑色 THROTTLE 调动力。看窗外机头位置，再核对转速、空速、航向和高度。',why:'只推低机头容易越飞越快，只抬高机头可能让空速持续减小。',check:'实际高度向目标变化，空速合适，航向稳定。下降时始终保留充足的离地高度。'},
    {title:'在新高度恢复平飞',spot:'vsi',action:'接近目标高度就逐渐恢复平飞姿态。下降改平时平顺增加动力，爬升改平时先加速再调巡航动力。稳定后才用配平减轻持续推拉的用力。',
      where:'看前方地平线和 PFD，比较高度余量与升降率。',why:'升降越快，通常越要提前准备改平。驾驶盘控制俯仰，配平不能替你保持高度。',check:'升降率接近零，高度不再持续变化，航向和空速也稳定。暂停游戏再回来复盘。'}
  ],
  issues:[
    {id:'heading-bug',symptom:'调了 HDG，飞机没转',explain:'手动飞行时，青色标记只给出预选方向。机头所指方向要看罗盘正上方的黑底窗口。',next:'在“转弯”题里先读两个航向，再选滚转方向。建立浅坡度后，观察当前航向怎样接近预选值。'},
    {id:'overshoot',symptom:'机翼回平时已经转过头',explain:'接近目标后还保持坡度，或把驾驶盘回中当成机翼回平，都会让航向继续变化。',next:'再练时提早向反方向轻转驾驶盘并配合脚蹬，看两翼是否水平，再确认航向停止变化。'},
    {id:'height-loss',symptom:'转弯时高度一直掉',explain:'坡度增加时，升力向上的部分会变小。只盯航向，容易漏掉机头和空速变化。',next:'先协调地减小坡度，核对空速和动力，平顺恢复平飞。再练浅转弯时，交替看外界和高度，按需稍加拉力。'},
    {id:'descent',symptom:'下降时空速越来越大',explain:'机头降低过多或动力仍偏大，飞机会在下降中加速。',next:'先暂停，核对下降计划和可用高度。重练时平顺减小动力，避免机头过低，交替观察空速与实际高度。'}
  ],
  Practice:TurnPractice
}
