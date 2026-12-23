import { useId, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { FlightLesson } from './course'
import { initialTakeoff, takeoffInput } from './takeoffModel'
import './takeoff.css'

export function TakeoffPractice() {
  const [state,setState]=useState(initialTakeoff)
  const {heading,phase,pitch,speed,height,question,choices}=state.scene
  const sky=useId()
  const offset=heading==='偏左'?40:heading==='偏右'?-40:0
  const horizon=55+pitch*1.8
  const airborne=height==='上升'
  const choose=(input:string)=>setState(takeoffInput(state,input))
  return <div className="fl-takeoff">
    <svg className="fl-takeoff-view" viewBox="0 0 360 218" role="img"
      aria-label={`起飞示意，${phase}，机头${heading}，${pitch?'机头上仰':'机头平直'}，空速${speed}，高度${height}。`}>
      <defs>
        <linearGradient id={sky} x2="0" y2="1">
          <stop stopColor="#285583"/><stop offset="1" stopColor="#afd8df"/>
        </linearGradient>
      </defs>
      <rect width="360" height="145" fill="#466958"/>
      <rect width="360" height={horizon} fill={`url(#${sky})`}/>
      <g transform={`translate(${offset} ${horizon})`}>
        <path d="M-45 0V-12L3 -27L18 -23L44 -29L104 -10L145 -17L202 -4L256 -18L272 -16L301 -28L322 -21L341 -25L407 -8V0" fill="#698b9b"/>
        <path d="M-45 0V-8L14 -14L23 -13L52 -19L138 -3L184 -8L233 -3L274 -12L302 -10L369 -19L407 -10V0" fill="#435f6b"/>
        <path d="M-45 2H410M-45 7H410M-45 17H410M-45 34H410M-45 63H410" stroke="#759164" opacity=".7"/>
        <g transform={airborne?'translate(0 6)':''}>
          <path d="M6 0V-10L22 -14H45L55 -10V0M75 0V-7H107V0" fill="#b3c9cb"/>
          <path d="M8 0V-8H32V0M35 0V-8H51V0M79 -5H104" fill="#294659" stroke="#294659"/>
          <path d="M61 0V-18L57 -26H74L70 -18V0" fill="#d5e0dc"/>
          <path d="M58 -25H73L71 -20H60ZM66 -27V-34" fill="#173645" stroke="#264255"/>
          <path d="M283 2V-22" stroke="#e6dfdb"/>
          <path d="M283 -22L302 -17V-14L283 -16Z" fill="#ff8049"/>
          <path d="M288 -20L294 -18.5V-15L288 -15.5Z" fill="#fff6e6"/>
        </g>
        <g transform={airborne?'translate(180 13) scale(.42 .68)':'translate(180 2)'}>
          <path d="M-7 0H7L305 94H-305Z" fill="#344353"/>
          <path d="M-6 0L-287 94H-272L-5 0M6 0L287 94H272L5 0" fill="#d5e4e8"/>
          <path d="M-1 2H1V5H-1ZM-1.4 8H1.4L2 14H-2ZM-2.5 19H2.5L3 30H-3ZM-4 38H4L5 57H-5ZM-6 69H6V94H-6Z" fill="white"/>
        </g>
      </g>
      <path d="M0 143Q180 92 360 143V166H0Z" fill="#8ba0b0"/>
      <path d="M0 143Q180 100 360 143V166H0Z" fill="#1f2d3a"/>
      <path d="M169 129L180 109L191 129L180 124Z" fill="var(--gold)" stroke="#182636"/>
      <rect y="142" width="360" height="76" fill="#101e2c"/>
      <rect x="126" y="143" width="108" height="75" fill="#275e93"/>
      <g transform={`translate(180 ${180+pitch})`}>
        <path d="M-54 0H54V38H-54Z" fill="#895635"/>
        <path d="M-54 0H54M-8 -10H8M-15 -20H15M-8 10H8" stroke="white" fill="none"/>
      </g>
      <path d="M132 180H157V186M203 186V180H228M175 180H185" stroke="#19202c" strokeWidth="6" fill="none"/>
      <path d="M132 180H157V186M203 186V180H228M175 180H185" stroke="#ffcc62" strokeWidth="3" fill="none"/>
      <g fill="#cad8e3" fontSize="17" textAnchor="middle">
        <text x="63" y="171">空速</text><text x="297" y="171">高度</text>
        <g fontSize="20" fontWeight="600">
          <text x="63" y="200" fill={speed==='下降'?'var(--gold)':'var(--mint)'}>{speed==='增加'?'↗':speed==='稳定'?'→':'↘'} {speed}</text>
          <text x="297" y="200" fill="var(--mint)">{airborne?'↗':'→'} {height}</text>
        </g>
      </g>
    </svg>
    <div className="fl-takeoff-tools">
      <div className="fl-pick" role="group" aria-label="起飞阶段">
        {['滑跑','抬头','爬升'].map(label=><button key={label} aria-pressed={phase===label} onClick={()=>choose(label)}>{label}</button>)}
      </div>
      <button onClick={()=>choose('换情景')}>换情景</button>
      <button onClick={()=>choose('复位')}><RotateCcw/>复位</button>
    </div>
    <p>{question}</p>
    <div className="fl-takeoff-answers" role="group" aria-label="看图判断">
      {choices.map(choice=><button key={choice} onClick={()=>choose(choice)}>{choice}</button>)}
    </div>
    <p role="status">{state.feedback}</p>
  </div>
}

export const takeoff:FlightLesson={
  id:'takeoff',title:'第一次起飞',goal:'沿中线加速，平稳离地并开始爬升',
  before:'选游戏里有塔台管制的低海拔机场，白天、微风、干跑道。在等待位置停稳，先读完操作详解和机内检查单。回到游戏，核对相应许可，连续操纵到初始爬升，全程看游戏。遇到异常先暂停，重置练习。',
  cues:['获准起飞，对正后平稳加油门','看远端轻修方向，扫视空速','按清单轻抬头，核对空速与爬升'],
  question:'你怎样保持方向？哪些变化说明飞机已经离地，正在稳定爬升？',
  steps:[
    {title:'在等待线前记住两个参考空速',action:'先在跑道等待线前完成起飞前检查。按游戏机内检查单核对本次襟翼、配平和混合比，记住正常起飞的抬轮和爬升参考空速。',
      where:'找机内检查单的正常起飞项目。抬轮指抬起前轮，爬升参考用于离地后。',why:'跑道条件、飞机构型和重量会影响起飞表现。下面的座舱图只标位置，停机读数不能当作飞行目标。',check:'能复述两处参考和本次构型。参考不清、跑道条件不符或有告警就先不开始。'},
    {title:'核对塔台许可，对正白色中线',action:'看清两侧和进近方向，确认跑道净空、获准进入指定跑道后，解除制动，慢滑到白色中线上。若只获准进入等待，对正后停稳等待。',
      where:'沿白色虚线看向跑道远端，选一处与跑道延长线重合的远景。',why:'进入跑道等待和获准起飞是两种指令。抬头后近处中线会被机头遮住，远景能帮你保持方向。',check:'跑道编号和方向与指令一致，前轮已摆正。未获起飞许可，不开始加速。'},
    {title:'松开刹车，平稳推入油门',spot:'throttle',action:'确认已获起飞许可且前方仍净空。完全松开刹车，平稳连续地把黑色油门推到清单要求的起飞功率，本例为全油门。',
      where:'面板下沿黑色 THROTTLE，在红色混合比手柄左侧。',why:'突然加大动力，机头容易偏转。刹车还压着也会拖慢加速。',check:'发动机声音增强，跑道标线向后掠过，飞机开始加速。从加油门起就要顾好方向。'},
    {title:'看远端，用脚蹬小量修正',spot:'heel',action:'看中线远端，余光留意两侧跑道边线。机头开始偏左就轻踩右舵，偏右就轻踩左舵。快对正时减小输入，再看偏转趋势。',
      where:'脚蹬下部横杆控制方向舵（RUDDER），脚尖避开上缘刹车。',why:'加速后舵面反应更明显。用刹车纠偏会损失加速能力，也可能突然偏转。',check:'中线在视野中的位置逐渐稳定。示意图按机身中心看，游戏左座视角略偏左，不必把虚线硬对到屏幕正中。'},
    {title:'短看发动机，再看窗外',spot:'mfd',action:'保持方向的同时，快速看一眼转速和发动机指示，再把视线移回远端。',where:'双屏正常显示时，右屏 MFD 地图左侧找 RPM（转速）、滑油压力和温度。',why:'转速能帮助判断发动机是否响应油门。光听声音无法核实动力是否正常。',check:'转速和其他发动机指示符合清单，飞机继续加速。异常时先暂停游戏，排查后重置。'},
    {title:'确认指示空速在增加',spot:'ias',action:'在看远端的间隙扫视左屏。空速开始显示后，比较前后几次读数，接近抬轮参考时把注意力放回窗外。',
      where:'左侧主飞行显示器（PFD）左边空速带的黑色读数窗。KIAS 表示以节为单位的指示空速。',why:'飞机刚动时可能还没有读数。地面掠过的快慢、发动机转速和下方的真空速 TAS 都不能替代指示空速。',check:'读数持续增大，方向仍稳。若明显加速后仍无可信空速，先暂停游戏，不凭感觉拉起。'},
    {title:'轻拉驾驶盘，让飞机离地',spot:'attitude',action:'达到清单的抬轮参考且各项正常时，轻轻向后拉驾驶盘，让前轮抬起。机头稍抬就稳住，保持方向，让主轮自然离地。',
      where:'看机头与远处地平线。短看 PFD 中央，比较固定的飞机符号和蓝棕交界的地平线。',why:'抬头时，地平线相对飞机符号下移。只看这个变化，还无法判断主轮是否离地。',check:'机头平顺抬起，地面逐渐远离。别因为暂时看不见中线就继续猛拉。'},
    {title:'用高度和空速核实爬升',action:'离地后按离场指令保持方向，保持机翼水平，用脚蹬协调。核对动力，轻调俯仰，让空速接近清单的爬升参考。达到清单规定的安全条件后再按要求收襟翼。',
      where:'看外界远景，交替扫视 PFD 左边的空速、中央的姿态和右边高度带的当前读数。',why:'仰角过大时，高度仍可能增加，空速却在下降。动力正常且拉得过多时，稍松拉力，观察空速趋势。',check:'地面远离，高度持续增加，空速在参考范围趋稳，方向可控。初始爬升稳定后暂停游戏，再回来复盘。'}
  ],
  issues:[
    {id:'drift',symptom:'加油门后机头偏向一边',explain:'动力变化可能让机头偏转。只看近处中线、过晚减小舵量或误踩单侧刹车，都会让偏差扩大。',next:'重置后先查方向舵和刹车绑定。再练时看跑道远端，按实际偏转轻修，快对正就减小输入。'},
    {id:'airspeed',symptom:'发动机很响，空速却没起来',explain:'刚起步时空速可能还不显示。若地面移动也很慢，检查制动和动力。若地面掠过已明显加快，留意是否读错了窗口或有告警。',next:'先暂停游戏，不靠声音抬轮。重置后查驻车和脚刹，区分右屏 RPM 与左屏空速带的黑色读数窗。'},
    {id:'rotation',symptom:'机头抬起来了，不知道是否离地',explain:'前轮先抬起时，主轮仍可能接地。地平线下移只能说明姿态变了。',next:'在“抬头”图里换情景。比较同一姿态下的两种高度趋势，再结合跑道是否远离来判断。'},
    {id:'speed-loss',symptom:'高度增加，空速却在下降',explain:'刚离地时若一直向后拉，机头可能过高。还要核对起飞动力和襟翼实际位置。',next:'先暂停并重置。再练时对照爬升参考，在动力正常且拉得过多时稍松拉力，观察空速能否趋稳。'}
  ],
  Practice:TakeoffPractice
}
