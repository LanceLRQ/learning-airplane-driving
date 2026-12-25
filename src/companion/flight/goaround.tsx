import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { FlightLesson } from './course'
import { decisions, reasons, scenarios, views } from './goaroundModel'
import './goaround.css'

function Approach({view}:{view:keyof typeof views}) {
  const sky=useId()
  const drifting=view==='unstable'
  return <svg role="img" aria-label={'36 进近，'+views[view]} viewBox="0 0 360 152" fill="#f8f9ed">
    <defs>
      <linearGradient id={sky} x2="0" y2="1">
        <stop stopColor="#4b83ac"/><stop offset="1" stopColor="#e5ece5"/>
      </linearGradient>
    </defs>
    <rect width="360" height="42" fill={'url(#'+sky+')'}/>
    <path d="M0 43V35L40 30L79 37L126 31L171 36L214 33L239 36L310 29L360 36V43" fill="#79928e"/>
    <path d="M0 39H360V152H0Z" fill="#869c79"/>
    <path d="M0 64L102 46L140 47L0 88ZM360 60L232 47L360 84ZM360 92L300 80L354 144H360Z" fill="#b5b477"/>
    <path d="M25 152L111 78L78 66M350 120L312 85L360 91M287 55L360 72" fill="none" stroke="#657f60" strokeWidth="4"/>
    <g transform={drifting?'matrix(1 0 .65 1 180 40)':'translate(180 40)'}>
      <path d="M-148 20L-65 7H-21L-43 21ZM-150 53L-69 30H-49L-79 53Z" fill="#c6c8b8"/>
      <path d="M-102 13V3H-82V13ZM-75 16V6H-49V16ZM-128 21V6H-122V21Z" fill="#586875"/>
      <path d="M-105 5L-99 0H-84L-78 5ZM-78 8L-72 3H-51L-46 8ZM-131 2H-119V7H-131Z"/>
      <path d="M-130 4H-120" stroke="#465963"/>
      <path d="M-18 7L-101 93H-44M-20 9H-3M-52 43H-15" fill="none" stroke="#c9c9b8" strokeWidth="4"/>
      <path d="M-7 6H7L45 99H-45Z" fill="#465560" stroke="#f8f9ed" strokeWidth="2"/>
      <path d="M0 9V12M0 14V19M0 22V29M0 34V44M0 50V62" stroke="#f8f9ed" strokeWidth="2.8"/>
      <path d="M-19 49L-24 62H-16L-13 49ZM19 49L24 62H16L13 49Z"/>
      <text textAnchor="middle" y="84" fontSize="22" fontWeight="700">36</text>
      <path d="M-36 93H-5M5 93H36" stroke="#fff" strokeDasharray="4 3" strokeWidth="8"/>
    </g>
    {view==='occupied' && <g transform="translate(180 80)">
      <path d="M-15 1V-8H4L9 -4H14V1Z" fill="#ffc15e" stroke="#202d38"/>
      <path d="M1 -7H4L7 -4H1Z" fill="#2b485d"/>
      <circle cx="-9" cy="2" r="3" fill="#172631"/><circle cx="9" cy="2" r="3" fill="#172631"/>
      <path d="M18 -5L41 -24H56" fill="none" stroke="#172631" strokeWidth="3"/>
      <path d="M18 -5L41 -24H56" fill="none" stroke="#ffca70"/>
      <rect x="55" y="-38" width="82" height="27" rx="5" fill="#142536"/>
      <text x="63" y="-18" fontSize="16">车辆横穿</text>
    </g>}
    <path d="M0 0H18L6 142Q180 149 354 142L342 0H360V152H0Z" fill="#172631"/>
    <path d="M180 133V151" stroke="#2b3034" strokeWidth="7"/>
    <path d="M180 133V151" stroke="#ffc461" strokeWidth="4"/>
    <g transform="translate(15 80)">
      <rect width="106" height="57" rx="7" fill="#102130" fillOpacity=".94"/>
      <text x="9" y="22" fontSize="16">空速</text>
      <text x="9" y="47" fontSize="16">下沉</text>
      <path d="M49 15H97M49 40H97" stroke="#546674" strokeDasharray="3 3"/>
      <path d={drifting?'M49 8L65 10L80 16L97 23M49 47L65 46L80 42L97 32':'M49 15H97M49 40H97'}
        stroke={drifting?'#ffca70':'#86e3c6'} strokeWidth="2.6" fill="none"/>
    </g>
  </svg>
}

export function GoAroundPractice() {
  const [index,setIndex]=useState(0)
  const [decision,setDecision]=useState('')
  const [reason,setReason]=useState('')
  const [checked,setChecked]=useState(false)
  const heading=useRef<HTMLElement>(null)
  const feedback=useRef<HTMLDivElement>(null)
  const item=scenarios[index]
  const missed=[decision!==item.decision && '决定',reason!==item.reason && '依据'].filter(Boolean)
  useLayoutEffect(()=>{
    if (checked) feedback.current?.scrollIntoView({block:'nearest'})
  },[checked])
  function show(i:number) {
    setIndex(i)
    setDecision('')
    setReason('')
    setChecked(false)
    heading.current?.focus({preventScroll:true})
    heading.current?.scrollIntoView({block:'start'})
  }
  return <div className="fl-goaround">
    <div className="fl-goaround-title">
      <strong ref={heading} tabIndex={-1} aria-live="polite">情景 {index+1} / {scenarios.length}</strong>
      <span>KHQZ · 36 最后进近</span>
    </div>
    <Approach view={item.view}/>
    <p>{views[item.view]}</p>
    <div className="fl-goaround-tower"><strong>游戏塔台</strong>{item.tower}</div>
    <div className="fl-goaround-choices" role="group" aria-label="决定">
      <strong>决定</strong>
      {decisions.map(choice=><button key={choice} aria-pressed={decision===choice} onClick={()=>{
        setDecision(choice)
        setChecked(false)
      }}>{choice}</button>)}
    </div>
    <div className="fl-goaround-choices" role="group" aria-label="依据">
      <strong>依据</strong>
      {reasons.map(choice=><button key={choice} disabled={!decision} aria-pressed={reason===choice} onClick={()=>{
        setReason(choice)
        setChecked(false)
      }}>{choice}</button>)}
    </div>
    <div className="fl-goaround-actions">
      <button disabled={!reason} onClick={()=>checked?show(index):setChecked(true)}>{checked?'重做本题':'核对答案'}</button>
      <button onClick={()=>show((index+1)%scenarios.length)}>换一题</button>
    </div>
    <div ref={feedback} role="status" aria-label="决策反馈">{checked && <>
      <strong>{missed.length?'再看'+missed.join('、'):'判断正确'} · {item.decision}</strong>
      <p>{item.why}</p>
    </>}</div>
  </div>
}

export const goaround:FlightLesson={
  id:'goaround',title:'继续进近还是复飞',goal:'根据跑道、进近趋势和最新指令作决定',
  before:'在 MSFS 2024 选默认 C172 G1000，白天弱风，按 KHQZ 跑道 36 左航线手飞。先暂停，选决定和依据。“资料不足”只用于读题。回游戏前展开详解，按本局清单核对复飞动作。',
  cues:['查跑道、稳定性和最新指令','复飞加动力，稳姿态和方向','分段收襟翼，查空速和爬升'],
  question:'哪条线索让你继续或复飞？怎样确认飞机在爬升？有依据地复飞也能完成本课。',
  steps:[
    {title:'先在暂停时做好复飞准备',action:'从上一课的 36 最后进近接入。先查游戏电子飞行包（EFB）的本机检查单和操纵绑定，确认手动接管。找出当前襟翼位置、复飞功率、爬升空速和收襟翼条件。',
      where:'看本局机型、航电和辅助设置，再查游戏塔台的新消息。',why:'下文用 Cessna 172S NAV III 手册 4-22、4-44 的满襟翼情景示范。游戏版本和清单差异尚未实测。',check:'能在不看副屏时找到操纵件并复述动作。条件对不上就暂停核对，先用网页练判断。'},
    {title:'看跑道、看趋势，听最新指令',spot:'ias',action:'对照 36 中线和两侧边线，检查跑道内有无冲突。交替看下滑位置、空速和下降趋势，再核对构型与着陆许可。条件都合适才继续进近，持续复查。',
      where:'前窗找跑道，左座主飞行显示器（PFD）左侧看指示空速。听本局塔台。',why:'跑道对正不能证明空速合适，着陆许可也不能排除新冲突。',check:'听到 Go around、看见冲突或进近严重失稳，立即复飞。不能确认安全着陆也要复飞，不等网页提示。'},
    {title:'平顺加动力，同时稳住机头',spot:'throttle',action:'及时平顺推入黑色 THROTTLE，本例用全油门。同时用驾驶盘控制俯仰，平顺转到爬升姿态。机头抬得太快就减小拉力，必要时轻推。',
      where:'中央备用仪表下方，红色 MIXTURE 左侧的黑柄。旁边的 GA 复飞按钮不能代替推油门。',why:'动力增加时机头可能迅速上仰。先看前窗的地平线，别低头盯着手柄。',check:'双屏正常时短看右屏地图左侧的 RPM（转速）是否随动力上升，同时检查机头没有猛抬。'},
    {title:'加动力时也要守住方向',spot:'heel',action:'用驾驶盘左右转动保持两翼水平。看远处参照，若机头向左偏就轻踩右舵，偏右就轻踩左舵。接近对正时逐步减小输入。',
      where:'左座驾驶盘下方，方向舵脚蹬的下部横条。上缘为刹车。',why:'加大动力时飞机可能偏转。控向和控俯仰要与推油门同时做。',check:'机头不再往一侧摆，航迹符合游戏指令，持续避开冲突。'},
    {title:'按当前构型先减一部分襟翼',spot:'flaps',action:'本例从满襟翼开始，推足油门后随即按清单部分收起襟翼。把白柄朝 UP 移至清单指定的首个复飞位置。若已在更小档位，不要照例反向放大。',
      where:'面板右下，红色混合比右侧的白色 WING FLAPS 手柄。',why:'先减小阻力，同时保留部分升力。不要等到确认爬升才开始首次减襟翼，突然全收又可能下沉。',check:'短看白柄左边的位置指针是否移到预期处。继续用驾驶盘控制姿态，核对指示空速。'},
    {title:'用实际读数确认爬升',spot:'vsi',action:'对照本机复飞爬升空速，配合动力微调俯仰。若机头过高、空速下降，核对动力并适量减小抬头。再看升降率（VSI）和当前高度的变化。',
      where:'PFD 右侧高度带黑色读数窗显示当前高度，右边紧邻升降率。',why:'机头抬起和上方青色预选高度改变，都不能证明飞机已爬升。',check:'实际高度从下降转为持续增加，升降率为正，空速合适。动力或姿态与预期不符时暂停游戏排查。'},
    {title:'满足条件后分段收起，稳定再配平',spot:'trim',action:'按清单核对越障要求，满足条件再逐段减小襟翼。越障后，高度和空速都满足本机要求再收至 UP。用驾驶盘稳住后，小量转动配平轮减轻持续的手力。',
      where:'每次移动白柄都看位置指针。升降舵配平轮在左座脚舱右侧的中央台。',why:'减襟翼会改变升力和俯仰。先稳住飞机，再调配平。',check:'每段都复查空速、方向和实际爬升。最终确认指针到 UP，姿态稳定，持续推拉的用力减轻。'},
    {title:'听后续指令，再决定怎样加入',spot:'hsi',action:'按游戏塔台指定的航向、高度和加入方式飞行，不要马上左转。若获准按本例 36 左航线重入，沿跑道方向向北爬升，检查交通和转弯条件后向西飞侧风边，再向南飞下风边。',
      where:'前窗看交通，PFD 下方罗盘顶端看当前航向。向南飞时从左窗找跑道。',why:'复飞后可能换跑道或调整顺序。若本局改用 18，停止套用 36 示例。',check:'重核跑道和航线，按游戏要求转入基线、最后进近。重新检查稳定性、净空和新的着陆许可。只练复飞可在稳定后暂停复盘。'}
  ],
  issues:[
    {id:'clearance',symptom:'听到许可就没再看跑道',explain:'已有许可后仍可能出现冲突，塔台也可能改变指令。',next:'重做前三题。前两题只比较塔台话音，第三题找到跑道上的车辆，再说出复飞依据。'},
    {id:'pitch',symptom:'加动力后机头猛抬',explain:'进近时的配平与新增动力会影响俯仰。',next:'回看黑油门和脚蹬的位置。再练时看远处，推油门同时用驾驶盘稳住俯仰，扫一眼空速。'},
    {id:'flaps',symptom:'没看清襟翼位置',explain:'手柄表示选择，实际行程要看指针。',next:'展开白色襟翼手柄特写，指出左侧指针。暂停游戏复述当前档位、首次减襟翼和最终收起条件。'},
    {id:'climb',symptom:'机头抬起却不确定是否爬升',explain:'飞机可能仍在下沉。姿态、空速和高度变化要分开看。',next:'在升降率特写找零线，再找旁边的当前高度。下次比较两次高度读数，核对升降率方向和空速。'},
    {id:'rejoin',symptom:'复飞后不知道往哪飞',explain:'原来的着陆许可没有给出下一圈的加入方式。',next:'暂停核对游戏指令。回看最后一步，逐项说出本次航向、高度、跑道和获准加入的位置。'}
  ],
  Practice:GoAroundPractice
}
