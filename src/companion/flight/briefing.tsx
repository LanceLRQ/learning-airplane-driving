import { useState } from 'react'
import { ArrowLeftRight, RotateCcw } from 'lucide-react'
import { Skyhawk } from '../../Skyhawk'
import type { FlightLesson } from './course'
import { departureInput, initialDeparture } from './briefingModel'
import './briefing.css'

export function DeparturePractice() {
  const [state,setState]=useState(initialDeparture)
  const {wind,runway,feedback}=state
  const eastWind=wind==='090'
  const eastbound=runway==='09'
  const heading=runway?'机头朝'+(eastbound?'东':'西'):''
  return <div className="fl-departure">
    <svg className="fl-departure-map" viewBox="0 0 360 204" role="img"
      aria-label={`风袋与跑道，来风 ${wind}°，风袋大口朝${eastWind?'东':'西'}。西端 09，东端 27。${heading}`}>
      <rect width="360" height="204" fill="#203c39"/>
      <path fill="#152e32" d="M0 0H360V66H0Z"/>
      <g fontSize="18" textAnchor="middle" fill="var(--gold)" fontWeight="550">
        <text x={eastWind?288:72} y="40">来风 {wind}°</text>
        <text x={eastWind?52:308} y="40">吹向{eastWind?'西':'东'}</text>
      </g>
      <g transform={eastWind?'translate(180 33)':'translate(180 33) scale(-1 1)'}>
        <path d="M-55 0H-89L-81 -8M-89 0L-81 8" fill="none" stroke="var(--gold)" strokeWidth="3" strokeLinecap="round"/>
        <path d="M-39 -6L39 -17V17L-39 6Z" fill="#fa8742"/>
        <path d="M-24 -8L-8 -10.4V10.4L-24 8Z M8 -12.6L24 -15V15L8 12.6Z" fill="#fff6dc"/>
        <ellipse cx="39" rx="5" ry="17" stroke="#ffaf65" strokeWidth="3" fill="#673721"/>
      </g>
      <rect x="10" y="75" width="340" height="83" fill="#101f29"/>
      <rect x="15" y="80" width="330" height="73" fill="#364653"/>
      <path d="M16 82H344M16 151H344" stroke="#e7edf1"/>
      <path d="M80 116.5H280" stroke="#f4fafc" strokeWidth="2" strokeDasharray="13 8"/>
      <g fill="#f4fafc" fontWeight="700" fontSize="24" textAnchor="middle">
        <path d="M32 90V146M328 90V146" stroke="#f4fafc" strokeWidth="19" strokeDasharray="6 4"/>
        <text transform="translate(59 116.5) rotate(90)" y="8">09</text>
        <text transform="translate(301 116.5) rotate(-90)" y="8">27</text>
      </g>
      {runway && <g transform={eastbound?'translate(109 116.5)':'translate(251 116.5) rotate(180)'}>
        <g color="#f6fbff" transform="rotate(90) scale(.51)"><Skyhawk/></g>
        <path d="M37 0H130L119 -10M130 0L119 10" stroke="var(--mint)" strokeWidth="5" strokeLinecap="round" fill="none"/>
      </g>}
      <g fill="#e8f4ee" textAnchor="middle" fontSize="18">
        <text x="57" y="187">西端 · 09</text>
        <text x="303" y="187">27 · 东端</text>
        <text x="180" y="187" fill="var(--mint)">{heading||'上北下南'}</text>
      </g>
    </svg>
    <div className="fl-pick" role="group" aria-label="选择迎风方向">
      {(['09','27'] as const).map(number=><button key={number} aria-pressed={runway===number}
        onClick={()=>setState(departureInput(state,number))}>{number} 跑道</button>)}
    </div>
    <div className="fl-departure-tools">
      <button onClick={()=>setState(departureInput(state,'switch'))}><ArrowLeftRight/>换风向</button>
      <button onClick={()=>setState(departureInput(state,'reset'))}><RotateCcw/>复位</button>
    </div>
    <p role="status">{feedback}</p>
  </div>
}

export const briefing:FlightLesson={
  id:'briefing',title:'起飞前简报',goal:'读懂风袋，说清从哪端向哪飞',
  before:'图中是虚构跑道，来风和跑道方向采用同一基准。本课只讲重点。回到游戏，在试车区停稳，按当前机内检查单逐项完成适用检查。',
  cues:['停稳驻车，按清单检查操纵与油路','核对航电、发动机、配平和襟翼','复述风向和跑道，未获许可不越线'],
  question:'你能指出配平和襟翼的位置，说清起飞方向和还要等什么许可吗？',
  steps:[
    {title:'停稳后检查操纵方向',action:'在指定试车位置停稳，设好停车刹车，确认周围空旷。按机内清单检查座椅、安全带和舱门，再分别转盘、推拉和踩舵，逐项回中。',
      where:'驾驶盘（YOKE）和下方两块方向舵脚蹬。可切到机外看两侧机翼和尾翼。',why:'除了看驾驶盘和脚蹬，还要确认对应的舵面方向正确、全程顺畅。',check:'向左转盘时左副翼上偏、右副翼下偏。拉盘时升降舵后缘上偏，踩左舵时方向舵向左偏。'},
    {title:'检查仪表和油路',spot:'selector',action:'先看左屏飞行仪表和备用仪表，按清单核对气压设置。再查两侧油量、红色混合比手柄和选油器位置。',
      where:'左屏气压设置看 BARO。白色选油器在两座之间的地板上，LEFT 和 RIGHT 之间标着 BOTH。',why:'油量读数告诉你还剩多少油，选油器决定从哪边供油。',check:'主要读数没有红叉，油量符合计划。按清单确认选油器指向 BOTH（两侧供油）。'},
    {title:'对准起飞配平标记',spot:'trim',action:'按清单完成适用的自动驾驶检查，确认自动驾驶已断开。看升降舵配平轮旁的指针，偏离起飞标记时小幅调整。',
      where:'中央台的黑色竖轮左边有白色指针。找 NOSE DOWN 和 NOSE UP 之间的 TAKEOFF。',why:'配平会影响维持俯仰姿态所需的操纵力。驾驶盘回中时，配平仍可能偏离起飞位置。',check:'指针落在起飞标记处。若松开输入后指针还在走，先暂停检查配平绑定。'},
    {title:'按清单进行发动机试车',spot:'throttle',action:'确认停车刹车仍锁定，螺旋桨前方和机尾后方都净空。按照游戏清单设置试车转速，逐项做磁电机和发动机检查，再按清单收小油门。',
      where:'黑色 THROTTLE 在红色混合比手柄左边。点火钥匙在面板左下方。',why:'试车时要观察转速变化、发动机和电气读数，及早发现异常。',check:'飞机始终停稳。按清单核对转速变化与告警，确认钥匙恢复 BOTH。发现异常先暂停练习。'},
    {title:'扫一遍双屏和离场设置',spot:'mfd',action:'双屏就绪后，在右屏左列复核转速、滑油压力与温度。再按游戏任务核对通信频率、应答机和计划航向。',
      where:'右侧多功能显示器（MFD）地图左边找 RPM。通信频率看 COM，应答机看 XPDR。',why:'发动机仪表的位置会随显示状态变化。确认读数后再把注意力移回窗外。',check:'能找到转速读数，清单要求的各项指示正常，没有未处理的告警。'},
    {title:'核对襟翼实际位置',spot:'flaps',action:'在机内检查单找到本次起飞要求的襟翼档位，按要求设置，等位置指示停稳再读一次。',
      where:'红色混合比手柄右边找 WING FLAPS 下的白柄。左边色条旁的小白针指示实际位置，图中停在 UP（收起）。',why:'手柄选定目标档位，机翼后缘的襟翼需要时间移动。图只用来认位置，档位按本次清单选。',check:'指针与清单要求相符。拿不准时，从侧窗或机外看两侧襟翼。'},
    {title:'说出起飞方向和计划',action:'先说风从哪来，再报指定跑道、机头方向和离地后的航向。复述清单里的抬轮和爬升参考空速，想好本次游戏练习遇到异常时怎样暂停。',
      where:'看跑道标牌、风袋和游戏里的离场指示。风袋大口朝来风，细尾指向风吹去的一侧。',why:'跑道编号通常对应沿跑道前进的近似磁航向。09 约为 090°，从西端向东。反过来 27 从东端向西。',check:'例如风从东来，机头朝东就是逆风。能复述指定方向，不凭风向自行更换跑道。'},
    {title:'停在等待线前核对许可',action:'已在指定等待位置就保持停稳。还要滑行时，先确认游戏许可和周围交通，踩住脚刹，解除驻车，再松脚刹慢滑。让整架飞机停在第一条黄实线前。',
      where:'从滑行道靠近跑道时，先见两条黄实线，再见两条黄虚线。',why:'滑到等待位置、进入跑道等待和起飞分别需要相应许可。',check:'保持制动，核对跑道号码和管制指令。没有相应许可就不越线、不起飞。本段在线前暂停游戏，再回顾。'}
  ],
  issues:[
    {id:'runway-end',symptom:'总把跑道两端看反',explain:'编号表示顺着跑道看去的方向。09 写在西端，沿跑道向东看才能正着读到它。',next:'在图上选 09，跟着机头从西端向东看。再选 27，对比起点和机头方向。'},
    {id:'windsock',symptom:'把风袋细尾当成来风方向',explain:'风从大口进入，细尾随风飘向下风一侧。风向报的是风从哪里来。',next:'点“换风向”，先看大口朝哪边，再试着让机头朝那边。迎面吹来是逆风，从身后吹来是顺风。'},
    {id:'trim-mark',symptom:'驾驶盘回中了，配平还偏着',explain:'驾驶盘和配平轮是两个独立输入，松开驾驶盘不会让配平回到起飞位置。',next:'保持停稳，盯住配平轮旁的 TAKEOFF 标记，小幅调整一次后先看指针移动方向。'},
    {id:'flap-pointer',symptom:'襟翼手柄和指针没对上',explain:'手柄先到位，襟翼可能还在移动。若指针一直停在别处，也可能是其他输入在干扰。',next:'停稳看指针是否继续移动。对照清单检查档位，再核对 FLAPS 绑定和辅助设置，未确认前先不继续。'},
    {id:'clearance',symptom:'风向合适，可以越线了吗？',explain:'逆风只描述风和机头的相对方向。滑行许可也不等于获准进入跑道。',next:'保持在线前，核对游戏管制指令中的跑道和动作。获准进入等待，也要另等起飞许可。'}
  ],
  Practice:DeparturePractice
}
