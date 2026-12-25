import { useState } from 'react'
import type { FlightLesson } from './course'
import { mission } from './mission'
import { pattern } from './pattern'
import './circuit.css'

const route=[
  {name:'冷舱滑行',plane:'translate(154 170) rotate(90)',path:'M142 170H180V215H217',
    text:'西侧停机位冷舱启动，沿平行滑行道向南。慢滑试刹，停稳做起飞前检查。图中地面路线只示意方向，进跑道和起飞分别核对许可。'},
  {name:'起飞与转弯',plane:'translate(55 131) rotate(180)',path:'M217 215V67Q217 38 188 38H84Q55 38 55 67V232Q55 261 84 261H188',
    text:'36 起飞边向北，按指令左转向西飞侧风边。下风边向南，跑道在左窗。再左转向东飞基线，从左前方找 36 入口。'},
  {name:'最后进近',plane:'translate(217 242) rotate(0)',path:'M114 261H188Q217 261 217 232V209',
    text:'从南侧向北，五边就是最后进近。先分开看对正、高低和空速。稳定、跑道可用且获准才继续。有冲突、无法稳定或听到复飞指令就复飞。'},
  {name:'复飞再来',dashed:true,plane:'translate(217 145) rotate(0)',path:'M217 243V67Q217 38 188 38H84Q55 38 55 67V232Q55 261 84 261H188Q217 261 217 232',
    text:'虚线表示复飞。加动力，稳住姿态和方向。按本局指令核对加入方式。图中获准重入 36 左航线，再经侧风边、下风边和基线回到最后进近。重新核对着陆许可。'},
  {name:'着陆',plane:'translate(217 175) rotate(0)',path:'M217 245V106',
    text:'符合继续条件才着陆。向北对正，看远、拉平，主轮先接地。等前轮落稳再平顺制动，沿中线减到滑行速度。'},
  {name:'滑回关车',plane:'translate(151 125) rotate(-90)',path:'M217 150V107H180V125H142',
    text:'图中向西脱离，机尾、翼尖也要过等待线。停稳做落地后检查，另核对滑回许可。按本局路线回停机位，驻车并照清单关车。'}
]

export function CircuitPractice() {
  const [segment,setSegment]=useState(route[0])
  return <div className="fl-circuit">
    <svg viewBox="0 0 352 302" role="img" aria-label={'航程图，KHQZ 36 左航线，北朝上。西侧机位出发，向北起飞，向西、南、东转回最后进近，复飞再来或着陆滑回关车。当前'+segment.name+'。'}
      fontSize="16" textAnchor="middle" fill="#e5f1f4">
      <rect width="352" height="302" rx="13" fill="#132e36"/>
      <path d="M0 67H352M0 223H352M89 0V302M298 0V302" stroke="#22434d" strokeWidth="1.4" strokeDasharray="3 5"/>
      <path d="M0 195L85 92L137 80L159 0M0 211L110 302M267 0L274 135L308 213L352 227" fill="none" stroke="#1d3e49" strokeWidth="9"/>
      <text x="16" y="25" textAnchor="start" fontWeight="650">KHQZ</text>
      <path d="M320 14L312 34L320 30L328 34Z" fill="#ecf5f6"/>
      <text x="320" y="53">北</text>
      <g fill="#8295a0" stroke="#afbec7" strokeWidth="1">
        <rect x="119" y="111" width="41" height="29" rx="3"/>
        <rect x="119" y="155" width="41" height="30" rx="3"/>
      </g>
      <g fill="none">
        <path d="M205 107H180V215H205M142 125H180M142 170H180" stroke="#778c99" strokeWidth="9"/>
        <path d="M205 107H180V215H205M142 125H180M142 170H180" stroke="#f1d391" strokeWidth="1.4"/>
        <path d="M130 116V121M140 116V121M150 116V121M130 175V180M140 175V180M150 175V180" stroke="#f4de99"/>
      </g>
      <rect x="201" y="85" width="32" height="139" fill="#314650" stroke="#e7f0f1"/>
      <path d="M205 88V96M229 88V96M205 213V221M229 213V221" stroke="white" strokeWidth="4"/>
      <path d="M217 124V187" stroke="white" strokeDasharray="8 6" strokeWidth="2"/>
      <text transform="rotate(180 217 104)" x="217" y="108">18</text>
      <text x="217" y="207">36</text>
      <path d="M217 85V67Q217 38 188 38H84Q55 38 55 67V232Q55 261 84 261H188Q217 261 217 232V224" stroke="#77c8bb" fill="none" strokeWidth="2.6"/>
      <g fill="#9fe7da">
        <path d="M217 49L210 62H224ZM128 38L141 31V45ZM55 173L48 160H62ZM141 261L128 254V268ZM217 228L210 241H224Z"/>
      </g>
      <g fontWeight="520">
        <text x="145" y="25">侧风边</text>
        <text x="273" y="77">起飞边</text>
        <text x="27" y="127">下</text><text x="27" y="147">风</text><text x="27" y="167">边</text>
        <text x="133" y="286">基线</text>
        <text x="275" y="251">最后进近</text>
        <text x="129" y="99">停机坪</text>
      </g>
      <path d={segment.path} fill="none" stroke="var(--gold)" strokeLinecap="round" strokeLinejoin="round"
        strokeWidth="4" strokeDasharray={segment.dashed?'7 7':undefined}/>
      <g transform={segment.plane}>
        <circle r="22" fill="#071d29" opacity=".72"/>
        <path d="M0 -18Q4 -17 4 -7L17 -4V2L4 1L2 12L8 14V17L0 16L-8 17V14L-2 12L-4 1L-17 2V-4L-4 -7Q-4 -17 0 -18Z"
          fill="var(--gold)" stroke="#0d1923" strokeWidth="1.4"/>
      </g>
    </svg>
    <div className="fl-pick" role="group" aria-label="预览航程">
      {route.map(part=><button key={part.name} aria-pressed={part===segment} onClick={()=>setSegment(part)}>{part.name}</button>)}
    </div>
    <p aria-live="polite">{segment.text}</p>
  </div>
}

export const circuit:FlightLesson={
  id:'circuit',title:'完整飞一圈',goal:'从冷舱出发，沿左航线飞回原机场关车',
  before:'MSFS 2024 默认 C172 G1000，白天晴朗、弱风。选 KHQZ 跑道 36 左航线。先在图上切换航段，展开详解对照本局检查单。游戏里从停机位开始，连续操纵无需点网页。暂停或停妥后再复盘。',
  cues:['冷舱启动，慢滑试刹，获准起飞','看跑道和空速，随时准备复飞','整机脱离，获准滑回，驻车关车'],
  question:'从出发到关车，哪些地方想再练？',
  steps:[
    {title:'对照机场和本局条件',action:'在自由飞行地图搜索 KHQZ，核对 Mesquite Metro、默认机型、常温冷机和塔台管制。打开电子飞行包（EFB），核对机场图和各阶段检查单，特别是进近、复飞、落地后及停机。',
      where:'地图北朝上，36 在南端，西侧找平行滑行道与停机坪。确认本局指令、天气、辅助设置和手动操纵方式。',why:'图中只画相对位置，无法提供许可、转弯点和地面路线。实际游戏版本、键位、时机与数值未实测，差异不扣分。',check:'使用 36 且获准按左航线练习再照图飞。18 仅用于反向辨认。方向或场景不符就停用示意路线，暂停核对。'},
    // 沿用综合飞行从设备到初始爬升的详解，不插入巡航平飞。
    ...mission.steps.slice(0,8),
    {title:'起飞边 · 朝北爬升',spot:'height',action:'按离场指令稳住方向和空速。按清单核对爬升动力和收襟翼条件，接近获准的航线高度时调整俯仰和动力，保持计划高度。',
      where:'前窗看远处，左座主飞行显示器（PFD）右侧看当前高度与升降率，下方罗盘顶端看当前航向。',why:'抬头只是姿态变化，实际爬升要看高度趋势。36 只表示大致方向。',check:'高度持续增加，空速符合计划。过北端后跑道在身后。看交通，按本局要求确定何时转弯。'},
    ...pattern.steps.slice(3),
    {title:'继续还是复飞 · 重新检查证据',spot:'ias',action:'核对跑道是否可用、游戏塔台指令和着陆许可。分别看中线、高低、空速与下降趋势。方向、下滑、速度、构型和许可都合适才继续，持续复查。',
      where:'前窗看跑道与交通。如能看清，左侧 PAPI（进近坡度指示灯）辅助判断高低。PFD 左侧空速带读当前指示空速。',why:'灯光不能说明空速，对正也不能排除跑道冲突。',check:'若接到 Go around、出现冲突或无法稳定着陆，立即按清单复飞。继续着陆可直接看后面的拉平步骤。'},
    {title:'复飞 · 加动力，控制姿态与方向',spot:'throttle',action:'按本机清单及时平顺加动力，同时用驾驶盘稳住俯仰和机翼，脚蹬控制方向。手册满襟翼示例中，推足油门后随即按清单部分收襟翼。已在较小档位时别反向放大。',
      where:'中央备用仪表下是黑油门，旁边的 GA 按钮不能代替它。面板右下找白色 WING FLAPS 手柄，左边看实际位置指针。',why:'动力增加时机头可能猛抬。首次减襟翼可减阻，一次全收可能导致下沉。',check:'转速上升，姿态受控，襟翼到预期位置。看当前高度持续增加、升降率转正和空速是否合适。'},
    {title:'复飞后再加入 · 重新核对许可',spot:'hsi',action:'按本局清单满足越障、高度和空速条件后分段收完襟翼，稳定再配平。听游戏塔台后续航向、高度与加入方式。获准按示例重入才沿跑道方向向北，经侧风边、下风边、基线再进近。',
      where:'扫视前方和两侧交通，核对 PFD 下方罗盘（HSI）顶端的当前航向。',why:'复飞后可能改用其他跑道或调整顺序，不能默认立即左转或仍可着陆。',check:'重新判断稳定性、净空和着陆许可。只练到复飞可在稳定后暂停游戏，直接复盘。'},
    {title:'拉平与接地 · 逐渐减慢下沉',spot:'throttle',action:'决定继续后，接近道面时视线移向跑道前方。平顺收黑油门至慢车，轻轻后拉驾驶盘减慢下沉。保持方向和略抬头姿态，让主轮先着地。',
      where:'前窗看中线远端，余光看两侧边线展开。',why:'看远有助判断下沉与横向偏移。持续飘浮时强压机头可能让前轮先着地。',check:'主轮接地后视景趋稳。若无法安全接地或严重弹跳，按本局清单复飞，别硬压。'},
    {title:'滑跑与脱离 · 看整架飞机',spot:'toe',action:'主轮持续贴地后平顺放下前轮。脚蹬保持方向，前轮落稳后按需均匀制动。减到滑行速度，按游戏指令沿可用出口滑出，不赶出口。',
      where:'脚蹬上缘是脚刹。沿黄线从跑道向外看，先过两条虚线，再过两条实线。',why:'转出并不代表整机已经过线。没有其他指令且前方畅通时，继续慢滑到整机脱离。',check:'机尾和两翼尖也都过线。按指令在合适处停稳，未获后续滑行许可就等候。'},
    {title:'滑回 · 先做落地后检查',spot:'brake',action:'整机脱离并停稳后按清单收襟翼、关 STROBE 频闪灯。对照游戏图和许可，确认路线与净空后慢滑至停机位。双轮刹停，保持脚刹，锁定 PARK BRAKE。',
      where:'核对沿途滑行道标牌，停车刹车手柄在驾驶盘下方。',why:'脱离和获准滑回是两件事。出口、路线和机位按本局核实。',check:'机位标记不再移动，逐渐松脚仍停稳。'},
    {title:'关车 · 分别核对桨、点火和电源',spot:'mix',action:'对照本局停机清单。手册示例依次确认黑油门慢车，关用电设备和两路 AVIONICS 航电，拉出红色 MIXTURE 至 IDLE CUTOFF。待桨停，关点火钥匙、MASTER 两片和 STBY BATT。',
      where:'混合比在黑油门右侧，左下找钥匙，左屏下找主电源与备用电池。',why:'熄屏无法证明发动机已停。备用电源也可能让单屏暂时保持亮起。',check:'确认螺旋桨停转，点火和各电源开关在 OFF。若清单列出操纵锁或选油器，按游戏提示完成，再回来复盘。'}
  ],
  issues:[
    ...mission.issues.slice(0,5),
    {id:'climb',symptom:'离地后抬头却没看清爬升',explain:'抬头不代表高度持续增加，拉得过多还可能掉速。',next:'只重看爬升部分，比较两次当前高度、升降率和空速。'},
    {id:'pattern',symptom:'转弯后找不到跑道',explain:'机头向南时，东在左手。36 下风边的跑道在飞机左侧。',next:'切到下风边，先看左窗，再转回前窗说出下一段方向。'},
    {id:'final',symptom:'最后进近没看清高低或空速',explain:'跑道居中只是一条方向线索。',next:'再看两帧，分开描述中线、高低与空速变化。'},
    {id:'goaround',symptom:'拿不准何时复飞或怎样再加入',explain:'新指令、跑道冲突和进近失稳都能改变决定。',next:'比较同一画面的两条塔台消息，复述复飞依据和下一次加入条件。'},
    {id:'landing',symptom:'拉平后飘浮、弹跳或偏向一侧',explain:'异常可能在接地前就开始。',next:'回放到最早变化的一帧，分清是否持续贴地。严重失稳按本局清单复飞。'},
    {id:'parking',symptom:'没看清机尾过线、滑回许可或关车状态',explain:'机头出线不代表整机脱离，熄屏也不能代替停桨确认。',next:'切换出口视图找机尾，再复述滑回许可，按清单分别检查驻车、桨和电源。'}
  ],
  Practice:CircuitPractice
}
