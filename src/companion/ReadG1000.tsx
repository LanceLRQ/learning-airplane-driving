import SourceNotes from '../SourceNotes'
import { useLayoutEffect, useRef, useState } from 'react'
import { adjust, engineCases, engineOptions, engineReading, swap, type Engine, type Flight, type Values } from './g1000'
import Figure from './Figure'
import './g1000.css'

const cyan='#63ebff', green='#61e972', red='#ff4242', black='#04080d'
const fields={rpm:'RPM',flow:'FFLOW',oil:'OIL PRES'}
const names={rpm:'发动机转速',flow:'燃油流量',oil:'滑油压力'}

function EnginePanel({e}:{e:Engine}) {
  const off=e.screen==='off'
  const label=off ? '两屏都是黑屏' :
    (e.screen==='PFD' ? '左屏亮，右屏黑，左屏左沿' : '双屏亮，右屏左沿')+
    '从上到下显示 RPM '+(e.rpm??'红叉')+'，FFLOW '+(e.flow===null?'红叉':'有指针')+'，OIL PRES '+(e.oil===null?'红叉':'有指针')
  return <svg viewBox="0 0 430 300" role="img" aria-label={label}>
    <rect width="180" height="300" fill={black}/>
    {!off && <>
      <g transform="translate(90 78)">
        <g fill="none" strokeWidth="7">
          <path d="M-58.4 23.6A63 63 0 1 1 58.4 23.6" stroke="white"/>
          <path d="M44.4 -44.7A63 63 0 0 1 60.8 -16.7" stroke={green}/>
          <path d="M63 0A63 63 0 0 1 58.4 23.6" stroke={red}/>
        </g>
        {Array.from({length:31},(_,i)=><path key={i} transform={`rotate(${(i-15)*112/15})`}
          d={i%5?'M0 -61v4':'M0 -61v9'} stroke="white" strokeWidth={i%5?1:2}/>)}
        <circle r="5" fill="#a0aebc"/>
        {e.rpm!==null && <path transform={`rotate(${(e.rpm/1500-1)*112})`} d="M-3 0L-2 -44H-6L0 -58L6 -44H2L3 0Z"/>}
        <text y="23" fontSize="18">RPM</text>
        <text y="55" fontSize="34">{e.rpm}</text>
        <g fontSize="14"><text x="-62" y="43">0</text><text x="65" y="43">3000</text></g>
        {e.rpm===null && <path d="M-73 -65L73 58M73 -65L-73 58" stroke={red} strokeWidth="7"/>}
      </g>
      {(['flow','oil'] as const).map((field,i)=>{
        const value=e[field], fuel=field==='flow'
        return <g key={field} transform={`translate(20 ${188+i*76})`}>
          <text x="70" y="-24">{fuel?'FFLOW GPH':'OIL PRES'}</text>
          <path stroke="white" d="M0 -10V0H140V-10" strokeWidth="2" fill="none"/>
          <path stroke={green} d={fuel?'M0 -4H84':'M58 -4H105'} strokeWidth="6"/>
          {fuel ? <>
            {Array.from({length:9},(_,j)=><path key={j} d={`M${14+j*14} 0v-10`} stroke="white"/>)}
            <g fontSize="15"><text y="16">0</text><text x="140" y="16">20</text></g>
          </> : <path d="M0 -4H23M134 -4H140" stroke={red} strokeWidth="6"/>}
          {value===null ? <path d="M0 -41L140 5M0 5L140 -41" stroke={red} strokeWidth="6"/>
            : <path transform={`translate(${value*140/(fuel?20:120)} 0)`} stroke={black} d="M-7 -19H7V-11L0 -3L-7 -11Z"/>}
        </g>
      })}
    </>}
    <text x="305" y="32" fontSize="17" fill="#b9c6d4" letterSpacing="2">G1000  /  EIS</text>
    {(['PFD','MFD'] as const).map((id,i)=>{
      const on=!off && (!i || e.screen==='MFD')
      return <g key={id} transform={`translate(${196+115*i} 50)`}>
        <rect width="102" height="80" rx="6" stroke="#657080" fill={black}/>
        {on && <g transform="translate(6 10)">
          {i ? <>
            <rect width="90" height="62" fill="#2f5446"/>
            <path d="M28 0L49 24L62 22L90 50V62L54 38L44 40L24 13Z" fill="#397eb1"/>
            <path d="M61 24L55 39L61 35L67 39Z"/>
          </> : <>
            <rect width="90" height="62" fill="#2866a6"/>
            <path d="M0 24H90V62H0Z" fill="#885431"/>
            <circle cx="50" cy="45" r="14" fill={black} stroke="#d9e2ea"/>
            <path d="M32 24H68" stroke="#ffdd38" strokeWidth="3"/>
          </>}
          {e.screen===id && <rect width="17" height="62" fill={black} stroke="var(--gold)" strokeWidth="3"/>}
        </g>}
        <text x="51" y="105">{id}</text>
      </g>
    })}
    <path d="M198 173H413" stroke="#49596a"/>
    {(['rpm','flow','oil'] as const).map((key,i)=><g key={key} transform={`translate(198 ${204+34*i})`}>
      <text textAnchor="start">{fields[key]}</text>
      <text textAnchor="end" x="214" fill="#c0cfde" fontWeight="500">{names[key]}</text>
    </g>)}
  </svg>
}

const radios=[
  {active:'118.300',standby:'121.700'},
  {active:'124.850',standby:'120.600'},
  {active:'122.400',standby:'127.250'}
]

function Horizon() {
  return <>
    <rect width="430" height="300" fill="#805232"/>
    <rect width="430" height="112" fill="#246bb4"/>
    <path d="M0 112H430M120 82H200M144 97H176M135 52H185M144 67H176" stroke="white" strokeWidth="2"/>
    <path d="M160 104L124 119L129 110L160 104L191 110L196 119ZM90 108H116L102 116H90ZM230 108H204L218 116H230Z"
      stroke={black} fill="#ffda30"/>
  </>
}

function ComPanel({pair,com1Mic}:{pair:typeof radios[number];com1Mic:boolean}) {
  return <svg viewBox="0 0 430 300" role="img" aria-label={`COM1 左 ${pair.active}，右 ${pair.standby}。COM2 左 123.450，右 119.800。调谐 COM1，发话 MIC ${com1Mic?1:2}。`}>
    <g transform="translate(-30 104) scale(1.4)">
      <Horizon/>
      <rect x="235" y="30" width="82" height="145" fill="#0d1a2a99"/>
      <path d="M235 62h14M235 87h14M235 112h14M235 137h14" stroke="white" strokeWidth="2"/>
      <text x="280" y="69">2600</text>
      <path fill={black} stroke="white" d="M232 112L247 96H310V128H247Z"/>
      <text x="278" y="120" fontSize="23">2500</text>
    </g>
    <rect width="430" height="104" fill={black}/>
    <g fontSize="35">
      <text x="85" y="43" fill={com1Mic?green:'white'}>{pair.active}</text>
      <text x="277" y="43">{pair.standby}</text>
      <text x="85" y="88" fill={com1Mic?'white':green}>123.450</text>
      <text x="277" y="88" fill="#b5bec9">119.800</text>
    </g>
    <rect x="202" y="9" width="150" height="43" fill="none" stroke={cyan} strokeWidth="3"/>
    <path d="M163 31H193M172 22L163 31L172 40M184 22L193 31L184 40" stroke={cyan} strokeWidth="3" fill="none"/>
    <text x="389" y="39">COM1</text><text x="389" y="84">COM2</text>
  </svg>
}

function NavPanel() {
  return <svg viewBox="0 0 430 300" role="img" aria-label="NAV1 左 112.60，右 113.95 绿色，台标 LAB。NAV2 左 109.20，右 112.20，显示 ID，无台标。调谐 NAV2。">
    <g transform="translate(0 114) scale(1.4)"><Horizon/></g>
    <rect width="430" height="114" fill={black}/>
    <text x="40" y="42">NAV1</text><text x="40" y="90">NAV2</text>
    <g fontSize="30">
      <text x="136" y="44" fill="#b5bec9">112.60</text>
      <text x="136" y="92">109.20</text>
      <text x="297" y="44" fill={green}>113.95</text>
      <text x="297" y="92">112.20</text>
    </g>
    <text x="216" y="90">ID</text><text x="386" y="41" fontSize="24">LAB</text>
    <rect x="79" y="59" width="114" height="43" fill="none" stroke={cyan} strokeWidth="3"/>
  </svg>
}

const navQuestions=[
  {question:'NAV1 现用频率与台标是什么？',choices:['113.95 · LAB','112.60 · LAB'],answer:0,
    why:'左边待用，右边现用。三字母台标在现用值右侧，和是否开识别音分开看。'},
  {question:'NAV2 的 ID 表示什么？',choices:['已收到 LAB','ID 已开，未显示台标'],answer:1,
    why:'ID 表示识别音开关已开。112.20 右侧没有台标，不能凭 ID 判断收到了信号。'},
  {question:'调谐旋钮和导航源分别指向哪一台？',choices:['调谐 NAV2，导航源 VOR1','调谐 NAV1，导航源 VOR2'],answer:0,
    why:'青框选中下排 NAV2 待用值。上排 NAV1 现用为绿色，导航源仍是 VOR1。'}
]

const flights=[
  {actual:{hdg:90,alt:2500},selected:{hdg:120,alt:3000}},
  {actual:{hdg:240,alt:4300},selected:{hdg:210,alt:4100}},
  {actual:{hdg:350,alt:1800},selected:{hdg:10,alt:2000}}
]
const heading=(n:number)=>String(n||360).padStart(3,'0')+'°'
const reading=(v:Values)=>heading(v.hdg)+' · '+v.alt+' 英尺'

function FlightPanel({actual,selected}:Flight) {
  const bug=Math.min(179,Math.max(45,112+(actual.alt-selected.alt)*.25))
  return <svg viewBox="0 0 430 300" role="img"
    aria-label={`罗盘正上方 ${heading(actual.hdg)}，左上 HDG ${heading(selected.hdg)}。高度带中间 ${actual.alt}，顶部 ${selected.alt} 英尺。`}>
    <Horizon/>
    <rect x="262" y="37" width="120" height="150" fill="#0b1c2bb8"/>
    <rect x="262" width="120" height="37" fill={black}/>
    <path d="M270 9H284V15L279 19L284 23V29H270Z" fill={cyan}/>
    <text x="332" y="28" fill={cyan} fontSize="27">{selected.alt}</text>
    {Array.from({length:31},(_,i)=><g key={i} transform={`translate(262 ${37+i*5})`}>
      <path d={i%5?'M0 0h8':'M0 0h19'} stroke="white" strokeWidth="1.5"/>
      {i%5===0 && i>0 && i<30 && <text x="67" y="6" fontSize="17">{actual.alt+(15-i)*20}</text>}
    </g>)}
    <path fill={black} stroke="white" strokeWidth="2" d="M260 112L279 96H382V128H279Z"/>
    <text x="327" y="123" fontSize="31">{actual.alt}</text>
    <path d={`M254 ${bug-9}h14v4l-6 5 6 5v4h-14Z`} fill={cyan} stroke={black}/>
    <g transform="translate(160 222)">
      <circle r="70" fill="#10181fed"/>
      {Array.from({length:72},(_,i)=><g key={i} transform={`rotate(${i*5-actual.hdg})`}>
        <path d={i%2?'M0 -69v5':'M0 -69v10'} stroke="white" strokeWidth={i%2?1:2}/>
        {i%6===0 && <text y="-43" fontSize="16">{i%18?i/2:'NESW'[i/18]}</text>}
      </g>)}
      <path transform={`rotate(${selected.hdg-actual.hdg})`} fill={cyan} d="M-12 -74H12V-62L0 -69L-12 -62Z"/>
      <path d="M0 -22V23M-23 -4H23M-10 18H10" stroke="white" strokeWidth="5"/>
      <path d="M-44 -100H44V-77H5L0 -72L-5 -77H-44Z" fill={black}/>
      <text y="-81" fontSize="24">{heading(actual.hdg)}</text>
    </g>
    <rect x="6" y="138" width="108" height="32" fill={black}/>
    <text x="60" y="161" fill={cyan}>HDG {heading(selected.hdg)}</text>
  </svg>
}

const lessons=['发动机仪表','COM1 换频','航向与高度','NAV 识别','左屏查频','右屏与地图','气压与高度','导航源','发动机与油量','航电考核','列表直飞','输入航点','飞行计划','恢复航段','程序辨认','应答机']
const counts=[engineCases.length,radios.length,flights.length,navQuestions.length]

export default function ReadG1000({initial}:{initial?:string}) {
  const [lesson,setLesson]=useState(initial?lessons.indexOf(initial):0)
  const [index,setIndex]=useState(0)
  const [answer,setAnswer]=useState('')
  const [checks,setChecks]=useState<Record<string,boolean>>({})
  function check(label:string) {
    const id=lesson+'-'+label
    return <label><input type="checkbox" checked={!!checks[id]} onChange={e=>setChecks({...checks,[id]:e.currentTarget.checked})}/>{label}</label>
  }
  const [adjusted,setAdjusted]=useState<Flight>()
  const content=useRef<HTMLDivElement>(null)

  const feedback=useRef<HTMLParagraphElement>(null)
  useLayoutEffect(()=>{
    if (answer) feedback.current?.scrollIntoView({block:'nearest'})
  },[answer])

  function reset(i:number) {
    setIndex(i)
    setAnswer('')
    setAdjusted(undefined)
    content.current?.focus({preventScroll:true})
    content.current?.scrollIntoView({block:'nearest'})
  }

  const tabs=<div className="g-tabs" role="group" aria-label="读屏练习">
      {lessons.map((name,i)=><button key={name} aria-pressed={i===lesson} onClick={()=>{
        if (i!==lesson) { setLesson(i); reset(0) }
      }}>{name}</button>)}
    </div>
  if (lesson===15) return <div className="g1000">
    {tabs}
    <div className="g-task" ref={content} tabIndex={-1}>
      <h2>输入第四位后看哪里？</h2>
      <p>在左屏按 XPDR、Code，按本局分配的四位码逐位输入。只用 0 至 7，保留开头的零。草稿输错可按 BKSP。</p>
      <p>输入第四位，先看 XPDR 有效码与软键。若仍在编辑页，等有效码更新。若已经登记且屏底显示 STBY、ON、ALT，可直接选模式。已登记的错码要重新进 Code 输入。</p>
      <p>网页的两组分别演示延时回首页、立即回模式页。核对代码和模式，收到要求时才用 Ident。具体计时与返回菜单按本局画面确认。</p>
    </div>
  </div>
  if (lesson===14) return <div className="g1000" key="proc">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <Figure spot="mfdProc"/>
      <div className="g-task g-direct">
        <div className="kicker">C172 · G1000 · 固定机位</div>
        <h2>已经装入，为什么目标没变？</h2>
        <p>两屏 PROC 都在 FPL 右侧、MENU 下方。停机练习，游戏中用本局可用的程序。DEMO A、B 和示例点仅供课堂辨认。</p>
        <details>
          <summary>分清离场、进场和进近</summary>
          <p>按 PROC，用 FMS 依次高亮 Select Departure、Select Arrival、Select Approach。离场从起飞机场接入航路，进场从航路进入目的地区域，进近从过渡点引向跑道。</p>
          <p>前两项只辨认。选错可按 CLR 退出重来。若在 FPL，先按 FPL 收起。</p>
          {check('已分清三处入口')}
        </details>
        <details>
          <summary>预览与仅加载</summary>
          <p>选 Select Approach，按 ENT 进入。用 FMS 选 Airport、Approach、Transition，每项按 ENT。课堂 A 组选 SIMC、DEMO A、ACD。Minimums 按 ENT 跳过。</p>
          <p>看到 Load?，先点左屏顶部原航段。按 ENT 只把程序接在原目的地后。点 FPL 的原机场，跳过 ADD WPT 空行，点 APR 首点，再点左屏原航段。品红箭头仍指向 SIMC。</p>
          {check('已核对列表变化和原引导')}
        </details>
        <details>
          <summary>激活后核对首点</summary>
          <p>按 FPL 收起。按 PROC，选 Activate Approach，按 ENT。另一种做法是 B 组选 SIMB、DEMO B、ABC，跳过最低值，点左屏原航段，再从 Load? 转大旋钮到 Activate?，按 ENT 同时装入和激活。</p>
          <p>点左屏顶部的新目标。收起右屏 FPL，点飞机连向 ACD 或 ABC 的品红线。看不到时，退出菜单或平移，检查 GPS 来源和地图量程。</p>
          {check('已核对引导和地图')}
        </details>
      </div>
    </div>
  </div>
  if (lesson===13) return <div className="g1000" key="leg">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <Figure spot="actLeg"/>
      <div className="g-task g-direct">
        <div className="kicker">C172 · G1000 · 固定机位</div>
        <h2>取消直飞后，GPS 指向哪里？</h2>
        <p>网页 A 组已有 SIMC → ABC → MABIX。游戏中用本局的三点计划和一个计划外机场。图中只看实体位置，进入 FPL、高亮航段终点后查可用的激活入口。</p>
        <details>
          <summary>记住活动段，临时直飞</summary>
          <p>在左屏顶栏读 SIMC → ABC，看右屏品红线。按 RANGE 下方的 D→，反向转 FMS 内圈找候选，选 SIMB。按 ENT 核对 Activate?，再按 ENT 激活。</p>
          <p>再按 D→，短按 CLR。窗口关闭后，顶栏仍是 D→ SIMB。若没有变化，检查是否停在确认窗，或误选了频率。</p>
          {check('已比较关窗前后的引导')}
        </details>
        <details>
          <summary>取消直飞，核对恢复段</summary>
          <p>按 D→ 和右邻的 MENU，选 Cancel Direct-To NAV，按 ENT。按 D→ 下方的 FPL，逐行核对三点仍在。</p>
          <p>机位离第二段更近。看品红箭头和左屏顶栏，恢复的是 ABC → MABIX。即使 ABC 更近，也要看整段。B 组从空计划直飞再取消，核对 NO LEG。</p>
          {check('已比较有计划与无计划')}
        </details>
        <details>
          <summary>先放弃，再激活指定航段</summary>
          <p>右屏 FPL 按 FMS 中心开光标，左屏可直接选行。用外圈选终点 ABC。若 ACT Leg 可用，按它打开确认。若灰显，按 MENU 查 Activate Leg，选中后按 ENT。网页「新建计划」组演示快捷键灰显、MENU 可用。两路都不可用时核对是否首行或空行，仍不可用就跳过，保留原航段。</p>
          <p>看到 Activate? 先按 CLR，原段应保留。再试一次，核对 SIMC → ABC 后按 ENT。若看到 Remove?，按 CLR 放弃删除。若另一屏改了计划，回列表重新选终点。</p>
          {check('已核对激活前后的两端')}
        </details>
      </div>
    </div>
    <SourceNotes aircraft="c172" topic="leg"/>
  </div>
  if (lesson===12) return <div className="g1000" key="fpl">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <Figure spot="fpl"/>
      <div className="g-task g-direct">
        <div className="kicker">C172 · G1000 · 固定机位</div>
        <h2>要把新航点插在哪里？</h2>
        <p>网页 A 组在 SIMA 和 SIMC 之间插入 SILON。B 组从空计划建立 SIMA → SIMB，再插入 ABC。游戏里换成本局有的两个机场和一个普通途中点。</p>
        <details>
          <summary>打开计划，核对首尾</summary>
          <p>在 D→ 和 CLR 之间按 FPL。左屏打开就能选行，右屏先按右下角 FMS 中心 PUSH CRSR。用大旋钮移到末尾空行。</p>
          <p>若计划为空，逐个录入起点和终点。游戏可能已经填入起点，先看列表，避免重复。遇到跑道选择按本局设置确认。</p>
          {check('已核对起点和终点')}
        </details>
        <details>
          <summary>在终点前插入，读回顺序</summary>
          <p>用大旋钮选中终点。青色三角在该行上方。顺时针转小旋钮开输入窗，或反向转找候选。查不到时核对标识、设施或城市。</p>
          <p>按 ENT 立即写入。逐行读回 SIMA → SILON → SIMC。再看左屏顶部和右屏地图，品红箭头与引导线表示活动航段，转动光标只改变浏览行。</p>
          {check('已分清插入位置和活动航段')}
        </details>
        <details>
          <summary>试删后放弃，再改点</summary>
          <p>选中途中点，按 CLR。看到 Remove? 时再按 CLR，核对原点仍在。重新按 CLR，看清标识后按 ENT 删除。</p>
          <p>改点或移位可删除后再插入。另一屏已修改时，按 ENT 返回，重新核对行号。练习只涉及普通点，程序里的点可能受限。</p>
          {check('已比较放弃和确认后的列表')}
        </details>
      </div>
    </div>
  </div>
  if (lesson===11) return <div className="g1000" key="waypoint">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <Figure spot="fms"/>
      <div className="g-task g-direct">
        <div className="kicker">C172 · G1000 · 固定机位</div>
        <h2>同名的两个地方，选哪一个？</h2>
        <p>游戏中用本局能找到的目标。ABC 和 ACD 是课堂中两处同名城市 ADA 的示例，图只看位置。</p>
        <details>
          <summary>选输入栏，试转一位</summary>
          <p>按任一屏 RANGE 下方的 D→，找右下角 FMS。外圈选标识、设施或城市，顺时针转小旋钮开始选字。看不到高亮时，按中心 PUSH CRSR 开光标。</p>
          <p>还没输入就反向转小旋钮会打开候选菜单，按 CLR 退回。机内候选随计划和数据库变化。</p>
          {check('已找到光标和输入栏')}
        </details>
        <details>
          <summary>改错字，比较同名城市</summary>
          <p>大旋钮移到下一位，小旋钮选字。没有匹配就退回错位重选。课堂可把 ABD 改成 ABC。</p>
          <p>用城市名找到同名记录后，继续转小旋钮比较。课堂 ADA 的 ABC 在西北，ACD 在东南。对照标识、设施、方位 BRG 和距离 DIS。两处标识不同，不会弹出重复标识窗口。</p>
          {check('已按地点核对标识')}
        </details>
        <details>
          <summary>确认前后看两屏</summary>
          <p>一次 ENT 停在 Activate?，顶栏仍指向原目标。选错可按 CLR 退出。核对无误再按 ENT，左屏看新目标，右屏看品红路线。</p>
          <p>路线不完整时，先收起窗口，回到地图，按 RANGE 退出平移并转动调量程。顶栏已变但罗盘仍在 VOR 时核对 CDI 来源。</p>
          {check('已核对新目标与路线')}
        </details>
      </div>
    </div>
  </div>
  if (lesson===10) return <div className="g1000" key="direct">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <Figure spot="direct"/>
      <div className="g-task g-direct">
        <div className="kicker">C172 · G1000 · 固定机位</div>
        <h2>GPS 指向哪里？</h2>
        <p>游戏里先找一座附近机场，确认没有活动计划。SIMA、SIMB 和 SIMC 只在课堂使用。图只看位置。</p>
        <details>
          <summary>选机场，先看预览</summary>
          <p>左屏下沿按 NRST，转右下角 FMS 选机场标识。右屏复练时用外圈转至 NRST，内圈找 Nearest Airports，按中心开光标，转内圈选机场。</p>
          <p>按 RANGE 下方左键 D→，再按一次 ENT。Activate? 高亮时还没改目标，按 CLR 退出。若误选频率导致直飞窗空白，按 CLR 退出。左屏转回机场标识，右屏按 APT 选机场栏，再按 D→。</p>
          {check('已退出预览，目标没变')}
        </details>
        <details>
          <summary>激活并核对两块屏</summary>
          <p>重新选中标识，按 D→，核对方位和距离。按两次 ENT。左屏顶栏看目标、距离 DIS 和方位 BRG。右屏回地图找品红线，路线通向这个机场。</p>
          <p>若目标在画面外，转 RANGE 扩大量程。罗盘还显示 VOR 时检查 CDI。停机不产生航迹，选目标不会接通自动驾驶。</p>
          {check('已核对目标和路线')}
        </details>
        <details>
          <summary>区分关窗与取消</summary>
          <p>按 D→ 再按 CLR，查看原目标仍在。重新按 D→，用旁边的 MENU 选 Cancel Direct-To NAV，按 ENT 取消。</p>
          <p>无活动计划时直飞引导消失，课堂显示 NO LEG。若有活动计划，取消后恢复最近航段，重新看目标和地图。</p>
          {check('已核对取消结果')}
        </details>
      </div>
    </div>
  </div>
  if (lesson===9) return <div className="g1000">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <Figure spot="two"/>
      <div className="g-task">
        <div className="kicker">网页座舱 · 复习后收起伴学</div>
        <h2>查频</h2>
        <p>A 组从左屏查 SIMB，点 COM2 待用，交换、加听后点 RX。B 组从右屏查 SIMC，点 COM2 待用，原现用不变，再回地图。两组都保留 COM1 两栏和 MIC 1。</p>
        <h2>校表</h2>
        <p>按题给的 inHg 分别校准两表，设置预选高度。点主表指示、备用表和预选值。改过哪一项，就重新读哪一项。</p>
        <h2>导航源</h2>
        <p>选用指定的有效台，点罗盘来源。转动或按压 CRS 向台归中，点归中反馈。换台或切源后重新读回。</p>
        <h2>发动机读数</h2>
        <p>单屏点左屏 RPM。恢复双屏，点右屏两箱指示和计算余量，再回常规地图。黑屏和自检不能读数。</p>
        <h2>直飞</h2>
        <p>复习「列表直飞」和「输入航点」。确认后点左屏当前目标和右屏地图品红线。预览时顶栏仍显示原引导。</p>
        <h2>改计划</h2>
        <p>复习「飞行计划」。按题目建立三点顺序，逐行点标识，再核对左屏活动段。高亮行与活动段可能不同。</p>
        <h2>恢复导航</h2>
        <p>复习「恢复航段」。取消直飞前后各点一次左屏顶栏，有计划看最近航段，空计划看引导是否消失。</p>
        <h2>辨认程序状态</h2>
        <p>复习「程序辨认」。比较 Load 和 Activate，点计划中的程序首点和左屏当前引导。课堂样例不用于真实进近。</p>
        <h2>交卷复盘</h2>
        <p>在座舱查看时间线，点错项回看当时画面。补练不计分，返回原题重考才会新增成绩。课堂样例只供模拟学习，游戏版本差异不评分。</p>
      </div>
    </div>
  </div>
  if (lesson===8) return <div className="g1000">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <Figure spot="eisMenu"/>
      <div className="g-task">
        <div className="kicker">固定运转样例 · EIS</div>
        <h2>追踪同一台发动机</h2>
        <p>右屏无电时先点左屏 RPM。接通 BUS 2，等右屏自检完成，再到地图左侧找 RPM。清晰的零是读数，黑屏、横线或红叉不能读成零。</p>
        <h2>按单位读常规栏</h2>
        <p>FFLOW 是每小时流量，OIL PRES 是滑油压力。OIL TEMP 和 EGT 分别读滑油温度和排气温度。顺着 FUEL QTY 找左箱 L、右箱 R，记下合计加仑数。再点 ENG HRS 工时。</p>
        <h2>核对计算量</h2>
        <p>按右屏下沿 Engine → System。在 Fuel Calc 下点 GAL Used 累计已用量，再点 GAL REM 计算余量。用起始量减去已用量，换组比较。加油后若没同步起始量，余量可能与分箱指示之和不同。</p>
        <h2>返回与备份</h2>
        <p>按 Back 返回。按音频板下方 DISPLAY BACKUP，依次点左、右 RPM，再按红键恢复地图。误入其他页先退出发动机菜单，再长按右屏 CLR。</p>
        <p>图只看按键位置。温度、油量与工时为定格示例，不推算航程。未模拟 VAC 或气缸头温度 CHT，键位和显示以游戏为准。</p>
      </div>
    </div>
  </div>
  if (lesson===7) return <div className="g1000">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <Figure spot="cdi"/>
      <div className="g-task">
        <div className="kicker">固定机位 · 左屏 HSI</div>
        <h2>听到了哪台</h2>
        <p>青框选调谐行，音频板 NAV 1 或 NAV 2 加听，白色 ID 打开识别音。先点罗盘右侧的来源，再点下方反馈。课堂 112.20 无台，NO SIG 时没有偏差杆。</p>
        <h2>罗盘用了哪台</h2>
        <p>按左屏首页第 6 键 CDI，循环选择品红 GPS、绿色 VOR1 单线或 VOR2 双线。GPS 无活动航段时显示 NO LEG。A 组选 NAV1 的 LAB 113.95，B 组选 NAV2 的 EDU 112.25。核对绿色现用及台标，点罗盘右侧的有效来源。</p>
        <h2>转动后再按压</h2>
        <p>转右框 CRS / BARO 小内圈，A 组到 354°，B 组到 006°。顺箭头看偏差杆在左 L 还是右 R，点来源下的偏差反馈。按一下内圈向台归中，再点反馈，核对 TO 和 CTR。倒数航道也能居中，标记改为 FROM 背台。</p>
        <p>图只供定位。固定方位、反馈简写和按压手势以游戏为准，不用于实际导航。</p>
      </div>
    </div>
  </div>
  if (lesson===6) return <div className="g1000">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <Figure spot="height"/>
      <div className="g-task">
        <div className="kicker">固定机位 · 左屏与备用高度表</div>
        <h2>先认气压窗</h2>
        <p>左屏右侧高度带下方是气压。按 PFD Opt、STD Baro，读标准状态。有的版本只显示 STD BARO。网页再次按同一键恢复原设定。在非标准状态按 PFD Opt → ALT Units，按标签选 HPA 或 IN，核对气压窗的数值和单位。</p>
        <h2>分别校表</h2>
        <p>转右框 CRS / BARO 外圈。调高气压，白字高度就升高。再转最右圆表左下旋钮，右窗用英寸汞柱。两表同压后比较高度。长针一小格 20 ft，短针读千位。课堂 NEG 提醒指针已过零，留意负值。</p>
        <h2>转动和按压</h2>
        <p>转 HDG 看青色游标跨过北向，按一下同步到当前航向。左下 ALT 外圈调千位，内圈调百位。分别读出高度带中间白字和顶部青字。预选不改变机头或高度。</p>
        <p>只作停机模拟对照。图供定位，子页键位、手势和气压差值以游戏为准。</p>
      </div>
    </div>
  </div>
  if (lesson===5) return <div className="g1000">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <Figure spot="mfdFms"/>
      <div className="g-task">
        <div className="kicker">固定机位 · 右屏 MFD</div>
        <h2>找机场</h2>
        <p>退出光标，FMS 外圈转到 NRST 组，内圈选 Nearest Airports。按中心或 APT 开光标，内圈选机场，外圈切栏。按 FREQ 高亮频率，也可按 MENU 选频率窗口。</p>
        <h2>核对目的格</h2>
        <p>青框不在目标台时才按 COM 小旋钮。FREQ 高亮后按 ENT。若已写入，直接读待用栏，CLR 不会撤销。若出现 Load Frequency，选目标 Standby，再按 ENT。确认前短按 CLR 可取消。网页 SIMB 组用四格窗，SIMC 组直接写入。核对 COM2 待用、原现用和 COM1 两栏，MIC 1 保持发话。</p>
        <h2>回图与查图</h2>
        <p>长按 CLR 回地图。转 RANGE 缩放，按下后移动指针，再按回中。按 Detail 或在 MENU 选 Declutter，比较道路、空域和机场符号。</p>
        <h2>启动与恢复</h2>
        <p>启动页按 ENT 确认。DISPLAY BACKUP 在两屏之间，按一次比较双屏，再按恢复。右屏无电时检查 BUS 2。图仅供定位，虚构机场、按键时长和复电行为请以游戏为准。</p>
      </div>
    </div>
  </div>
  if (lesson===4) return <div className="g1000">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <Figure spot="nrst"/>
      <div className="g-task">
        <div className="kicker">固定机位 · 左屏 PFD</div>
        <h2>查机场频率</h2>
        <p>按 NRST（Nearest），转右下角 FMS，把高亮移到目标机场的 COM 数字。光标消失时按旋钮。误入资料按 CLR 返回。</p>
        <h2>装入待用</h2>
        <p>青框不在目标行时才按 COM 小旋钮。按 ENT 后点读右栏待用，左栏应保持原值。显示 VOL 时等频率恢复。</p>
        <h2>交换与收听</h2>
        <p>短按 COM ↔，核对左栏。保留 MIC 1，A 组只在 COM 2 灯灭时加听，B 组已随 MIC 1 接收。松开 PTT，检查 VOL，点读目标台 RX。</p>
        <p>课堂 A 组用 COM2 查 SIMB，B 组用 COM1 查 SIMC。网页静音看字幕。机场和播报均为虚构，游戏请按实际显示核对。</p>
      </div>
    </div>
  </div>
  let panel,controls,question,tip,correct,options,explanation
  if (lesson===0) {
    const e=engineCases[index]
    const rpm=e.field==='rpm'
    panel=<EnginePanel e={e}/>
    question=rpm?'现在能读到多少转速？':`在哪块屏幕能读到有效的${names[e.field]}？`
    tip='先看两块屏幕，找找左沿有没有金框。再对照左侧放大的发动机栏。'
    correct=engineReading(e)
    options=engineOptions(e)
    const location=e.screen==='PFD'?'单屏显示时，看左屏 PFD 左沿':'正常双屏时，看右屏 MFD 左沿'
    explanation=e.screen==='off'?'两块屏幕都是黑的，无法判断转速，也不能据此断定发动机停了。':
      e[e.field]===null?`${location}。${fields[e.field]} 上的红叉表示数据不可用，不能读成零。`:
      rpm?`${location}。转速弧下方显示 ${correct}，${e.rpm?'单位是每分钟转数。':'清晰的 0 也是有效读数。'}`:
      `${location}。转速表下方第一条是 FFLOW 燃油流量，第二条是 OIL PRES 滑油压力。`
  } else if (lesson===1) {
    const before=radios[index],after=swap(before)
    const pair=(r:typeof before)=>`现用 ${r.active} 待用 ${r.standby}`
    panel=<ComPanel pair={answer?after:before} com1Mic={index!==1}/>
    question='短按交换键后，COM1 会怎样？'
    tip=answer?'图中已交换。对比上排两格，下排 COM2 保持原样。':'青框在 COM1，左边是现用，右边是待用。网页按 25 kHz 调谐。游戏先看 Channel Spacing（25 或 8.33 kHz）。绿色由音频板的 MIC 选择决定。'
    correct=pair(after)
    options=[pair(before),correct]
    if (index===1) options.reverse()
    explanation=`左边现用 ${after.active}，右边待用 ${after.standby} MHz。MIC ${index===1?2:1} 选中发话台。按住 PTT 才显示 TX，收到信号时显示 RX。`
  } else if (lesson===3) {
    const q=navQuestions[index]
    panel=<NavPanel/>
    question=q.question
    tip='看左上角两行，分别找青框、绿色数字和三字母台标。'
    options=q.choices
    correct=options[q.answer]
    explanation=q.why
  } else {
    const f=adjusted??flights[index]
    panel=<FlightPanel {...f}/>
    question='飞机当前的航向和高度是多少？'
    tip='试调 HDG 航向游标和 ALT 预选高度，观察罗盘和右侧高度带。'
    controls=<div className="g-knobs">
      {(['hdg','alt'] as const).map(key=>{
        const tag=key.toUpperCase(),step=key==='hdg'?10:100
        function turn(delta:number) {
          setAdjusted(adjust(f,key,delta))
          setAnswer('')
        }
        return <div key={key}>
          <button aria-label={'减小 '+tag} disabled={key==='alt' && f.selected.alt===0} onClick={()=>turn(-step)}>−</button>
          {tag}
          <button aria-label={'增大 '+tag} disabled={key==='alt' && f.selected.alt===20000} onClick={()=>turn(step)}>+</button>
        </div>
      })}
    </div>
    correct=reading(f.actual)
    const preset=reading(f.selected)
    options=[correct,preset===correct?reading(flights[index].selected):preset]
    if (index===1) options.reverse()
    explanation=`看罗盘上方和高度带中间，白字是 ${correct}。${preset===correct?'青色预选恰好与实际值相同。':'青色预选不改变定格图里的实际值。'}`
  }

  return <div className="g1000">
    {tabs}
    <div className="g-practice" ref={content} tabIndex={-1}>
      <div className="g-display">
        {panel}
        {controls}
      </div>
      <div className="g-task">
        <div className="kicker">教学简图　{index+1} / {counts[lesson]}</div>
        <h2>{question}</h2>
        <p>{tip}</p>
        <div className={lesson===0?'g-answers compact':'g-answers'}>
          {options.map(option=><button key={option} aria-pressed={option===answer} aria-disabled={!!answer}
            onClick={()=>{if (!answer) setAnswer(option)}}>{option}</button>)}
        </div>
        <p ref={feedback} role="status">{answer && <><b className={answer===correct?'right':''}>{answer===correct?'答对了':'再看看'}</b>{explanation}</>}</p>
        <div className="g-actions">
          {answer && <button onClick={()=>reset(index)}>再试一次</button>}
          <button onClick={()=>reset((index+1)%counts[lesson])}>换一题</button>
        </div>
      </div>
    </div>
  </div>
}
