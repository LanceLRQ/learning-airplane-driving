import { useId, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { FlightLesson } from './course'
import { initialMission, missionInput, missionStages } from './missionModel'
import './mission.css'

export function MissionPractice() {
  const [state,setState]=useState(initialMission)
  const {stage,scene,feedback}=state
  const choose=(input:string)=>setState(missionInput(state,input))
  const sky=useId()
  return <div className="fl-mission">
    <div className="fl-mission-route">
      <svg className="fl-mission-view" viewBox="0 0 360 148" role="img"
        aria-label={`航程示意，${stage.label}，${scene.observation}。`}>
        <defs>
          <linearGradient id={sky} x2="0" y2="1">
            <stop stopColor="#102b49"/><stop offset=".48" stopColor="#345c79"/>
            <stop offset=".86" stopColor="#efa777"/><stop offset="1" stopColor="#ffdc96"/>
          </linearGradient>
        </defs>
        <rect width="360" height="118" fill={`url(#${sky})`}/>
        <circle cx="248" cy="82" r="32" fill="#ffc379" opacity=".12"/>
        <circle cx="248" cy="82" r="17" fill="#ffe4a5"/>
        <path d="M202 74H248L232 71H218ZM264 30L290 27L300 28L315 23L328 27L342 26L360 30ZM10 72L29 67L63 69L74 66L100 72Z" fill="#ffe9c6" opacity=".32"/>
        <path d="M0 82L25 78L46 85L67 80L106 94L129 88L141 90L173 76L191 83L210 79L240 95L256 89L268 92L293 80L323 89L360 73V120H0" fill="#526775"/>
        <path d="M0 87L19 93L44 88L63 99L95 95L122 101L173 92L197 97L214 91L247 102L288 93L312 98L360 84V121H0" fill="#2d4c5a"/>
        <path d="M0 99L27 103L77 97L115 106L158 99L230 108L285 101L336 105L360 100V148H0" fill="#172e3a"/>
        <g fill="#769299">
          <path d="M0 111V97L21 92L42 97V111ZM48 111V101H75V111ZM111 111V102H164V111Z"/>
          <path d="M3 112V99H28V112ZM51 111V104H69V111ZM114 111V105H134V111ZM138 111V105H158V111Z" fill="#263d4c"/>
          <path d="M86 111V91L82 84H100L96 91V111Z" fill="#a0b0ae"/>
          <path d="M82 85H100L98 90H84Z" fill="#ffc58b"/>
          <path d="M80 83H102M91 83V75" stroke="#213c4b" strokeWidth="2"/>
          <path d="M187 111V91" stroke="#bfcccd"/>
          <path d="M187 89L205 95V98L187 95Z" fill="#ff9465"/>
          <path d="M192 91L197 92V97L192 96Z" fill="#ffeed5"/>
        </g>
        <path d="M0 113H293M0 141H293" stroke="#9db6ba" strokeDasharray="1 11" strokeWidth="2"/>
        <path d="M0 126H267C292 126 300 65 330 65H360" fill="none" stroke="var(--mint)" strokeWidth="2.5"/>
        {missionStages.map((item,i)=><g key={item.label} transform={`translate(${30+i*60} ${item.label==='平飞'?65:126})`}>
          <path d="M0 4V83" stroke={stage===item?'var(--gold)':'#a7c1ca'} strokeDasharray="2 4"/>
          {stage===item?<g stroke="#172b3d" strokeLinejoin="round" strokeWidth="1.3">
            <circle r="6" fill="var(--gold)"/>
            <path d="M-20 -14L-23 -24H-19L-13 -17H-5L-1 -21H8L12 -16L21 -15L22 -10L6 -8H-2Z" fill="#ffcb79"/>
            <path d="M-4 -16L0 -20H6L9 -16Z" fill="#264458" stroke="none"/>
            <path d="M-6 -22H11M-4 -21L5 -9M4 -9L2 -6M16 -10L17 -7M23 -19V-6" fill="none" stroke="#fff5d6" strokeWidth="1.8"/>
          </g>:<circle r="4.5" fill="#172e3a" stroke="var(--mint)" strokeWidth="2"/>}
        </g>)}
        <g fill="#f3f9ff">
          <text x="14" y="23" fontSize="16" fill="var(--gold)">航程示意 · {stage.label}</text>
          <text x="14" y="50" fontSize="20" fontWeight="600">{scene.observation}</text>
        </g>
      </svg>
      <div className="fl-pick" role="group" aria-label="航程阶段">
        {missionStages.map(item=><button key={item.label} aria-pressed={item===stage}
          onClick={()=>choose(item.label)}>{item.label}</button>)}
      </div>
    </div>
    <div className="fl-mission-query">
      <p aria-live="polite" aria-atomic="true"><span>{scene.observation}。</span>{stage.question}</p>
      <button onClick={()=>choose('换情景')}>换情景</button>
      <button onClick={()=>choose('复位')}><RotateCcw/>复位</button>
    </div>
    <div className="fl-mission-answers" role="group" aria-label="航程判断">
      {stage.choices.map(choice=><button key={choice} onClick={()=>choose(choice)}>{choice}</button>)}
    </div>
    <p role="status">{feedback}</p>
  </div>
}

export const mission:FlightLesson={
  id:'mission',title:'综合飞行',goal:'从停机位一路飞到稳定平飞',
  before:'选有塔台管制的低海拔机场，晴天微风，从停机位冷舱开始。点图中任一段试答，飞前读完操作详解。座舱图只标位置，读数以游戏为准。平飞稳定后暂停游戏再自查。',
  cues:['试操纵，按清单启动，慢滑试刹','停稳做简报，获准起飞再加速','看空速抬轮爬升，提前改平再配平'],
  question:'回想从停机位到平飞的六段，哪些地方还想再练？',
  steps:[
    {title:'设备 · 在停机位试操纵',spot:'cold',action:'选择默认 Cessna 172 Skyhawk (G1000) 的普通停机位。确认发动机已停、驻车锁定，按提示完成绕机。如有操纵锁，先按游戏提示解除。试左滚转和向后拉，每次都回中。',
      where:'左屏下方是驾驶盘。在 CONTROLS 中找当前设备的副翼、升降舵、方向舵、刹车、油门、配平和暂停输入。',why:'键盘松键未必回中，轴方向或重复绑定也会改变操纵结果。',check:'盘面先向左转，再单独向座椅拉出，两次都能回中。知道如何暂停游戏再继续。'},
    {title:'冷舱 · 先供电，再核对转速',spot:'zero',action:'确认停车刹车锁定。按机内检查单核对两侧油量、选油器和断油阀，关闭两路航电。完成备用电池检查，确认桨前净空，再按清单接通主电源和信标灯。',
      where:'两座间的选油器指向 BOTH。左屏下方找红色 MASTER，屏幕自检后看左上方 RPM（转速）。',why:'主屏可以靠电池点亮，发动机此时仍可能静止。',check:'螺旋桨静止，转速为零。红叉或空白代表读数不可用，先暂停排查。'},
    {title:'冷舱 · 按清单为冷机预注',spot:'flow',action:'按冷机清单略开黑油门，拉出红色混合比手柄到底。打开电动燃油泵，推入红杆到底。燃油流量一稳定就把红杆拉到底、关泵。',
      where:'左屏下方找 FUEL PUMP。红色 MIXTURE 在黑油门右侧，流量看左屏转速表下的 FFLOW。',why:'预注是为冷机点火预先送入少量燃油。一直供油反而可能难以启动。',check:'流量先上升再回落，泵已关，红杆拉出。异常就暂停游戏，不反复预注。'},
    {title:'冷舱 · 让发动机持续运转',spot:'oil',action:'确认周围净空，转钥匙到 START。点火后松手让钥匙回 BOTH，同时平稳推入红杆到底。微调油门稳住转速，立即检查滑油压力。',
      where:'点火钥匙在面板左下。预先备好钥匙和红杆两个输入。滑油压力看左屏发动机栏的 OIL PRES。',why:'起动机带转也有转速。松开启动输入后还要确认发动机能自行运转。',check:'转速稳定、滑油压力正常，再按清单检查供电，接通航电，复核双屏和告警。未点火也要松手，异常就暂停游戏。'},
    {title:'滑行 · 先试刹车再跟黄线',spot:'heel',action:'核对游戏滑行许可、路线和周围净空。踩住双轮刹车，解除驻车，再松脚刹慢起步。刚滚动就收小油门，试着直线刹停。确认能停、前方仍畅通再走。',
      where:'驾驶盘下方脚蹬的下部横杆控制方向，上缘是刹车。设备上分别找 RUDDER 和 BRAKES。',why:'单侧刹车也会让机头偏转。滑行时看黄线远端，小量踩舵，接近对正就回中。',check:'能沿黄线慢滑，在指定试车位置停稳并驻车。靠近跑道时整架飞机留在等待线的第一条黄实线前。'},
    {title:'简报 · 查构型，复述起飞计划',spot:'flaps',action:'按机内清单检查操纵、油路、航电和发动机，按要求完成试车。核对起飞配平和襟翼。说出风向、指定跑道、抬轮和爬升参考空速、离场航向和目标高度。',
      where:'中央台配平轮旁找 TAKEOFF。红色混合比手柄右边找 WING FLAPS，白柄左侧看实际位置指针。',why:'襟翼手柄选了档位，指针还可能在移动。风袋大口朝来风，风向不能代替塔台许可。',check:'指针停在清单要求的位置。按许可滑至等待线前停稳，核对跑道和净空。未获准进入就在线前等。'},
    {title:'起飞 · 对正后再加速',spot:'throttle',action:'获准进入指定跑道且净空后，慢滑对正白色中线。若只获准进入等待，对正后停稳。确认起飞许可和净空，松开刹车，平稳推到清单要求的起飞功率。',
      where:'黑色 THROTTLE 在红色手柄左边。看中线远端，短看右屏左侧发动机栏。',why:'加油门时机头可能偏转。按偏转趋势轻踩方向舵修正，不踩刹车纠偏。',check:'方向可控，转速和发动机指示正常，空速逐渐增加。异常就暂停游戏并重置练习。'},
    {title:'起飞 · 看空速抬轮，核实爬升',spot:'ias',action:'方向稳定、各项正常且达到抬轮参考空速时，轻拉驾驶盘抬起前轮。机头稍抬就稳住，让飞机离地。按清单核对爬升动力、空速和襟翼。',
      where:'左座主屏 PFD 左边黑色读数窗看指示空速。看窗外远景，交替扫视右边高度带。',why:'机头抬起时主轮可能还在地面。离地后若一直拉盘，空速又可能下降。',check:'地面逐渐远离，高度持续增加。轻调俯仰，让空速在爬升参考范围趋稳。'},
    {title:'平飞 · 守住航向，接近目标时改平',spot:'height',action:'按离场指令看远处参照物，保持机翼水平。接近目标高度时，平顺放低机头，让上升趋势减弱，保持高度并加速到计划巡航空速。',
      where:'主屏下方罗盘正上方读当前航向。右边高度带黑窗读当前高度，紧挨高度带右边看升降率 VSI。',why:'高度带上方是预选值。经过目标高度时若升降率仍为正，飞机还会往上飞。',check:'连续几次看到高度在目标附近稳定，升降率接近零，航向保持住。'},
    {title:'平飞 · 调整动力，配平卸力',spot:'trim',action:'按计划调好巡航动力。用驾驶盘稳住姿态，空速和高度稳定后再小量调配平。若还需持续前推，向前转一点，若需后拉，向后转一点。',
      where:'左座右边的中央台找黑色竖轮 ELEV TRIM，向前是 NOSE DOWN，向后是 NOSE UP。',why:'配平减轻持续用力。动力和速度改变时，手上所需的力也会变化。',check:'逐渐减轻输入，航向、空速、高度仍稳。暂停游戏，再回来标记想补练的阶段。'}
  ],
  issues:[
    {id:'setup',symptom:'设备输入和驾驶盘反向',explain:'当前设备可能启用了轴反向，或另一个绑定也在控制同一动作。',next:'在停机位先单独试左滚转，看盘面是否左转。核对副翼绑定后再试回中。'},
    {id:'startup',symptom:'冷舱通电后不确定是否启动',explain:'主屏亮只说明有电。起动机带转时出现的转速也可能再次归零。',next:'重练冷舱，对比启动前和松开钥匙后的 RPM，核对滑油压力和告警。'},
    {id:'taxi',symptom:'滑行刹车时总往一边偏',explain:'两侧脚尖用力可能不同，也可能有一侧刹车轴没有完全释放。',next:'停稳后查左右刹车绑定，再从慢速直线试停开始，观察转向和制动能否分开。'},
    {id:'briefing',symptom:'简报后不确定能否进跑道',explain:'完成检查、风向合适、获准滑行，都不能代替进入跑道的许可。',next:'在第一条黄实线前停稳，复述塔台指令中的跑道和动作。获准进入等待也要另等起飞许可。'},
    {id:'takeoff',symptom:'起飞时拿不准何时抬头',explain:'地面掠过的快慢和转速不能代替指示空速，还要确认方向和发动机指示正常。',next:'先在清单中找本次抬轮参考。再练时看中线远端，间歇扫视左屏空速带的黑色读数窗。'},
    {id:'climb',symptom:'改平后高度仍在变化',explain:'经过目标高度时可能还在爬升。加速和调整动力也会改变俯仰趋势。',next:'比较几次当前高度和升降率，用驾驶盘先稳住姿态。空速、航向和高度稳定后再配平。'}
  ],
  Practice:MissionPractice
}
