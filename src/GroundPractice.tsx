import { Crosshair } from 'lucide-react'
import type { ReactNode } from 'react'
import type { GroundRound, GroundStep } from './ground'
import { nearestTarget } from './nearestGround'
import { isAvionicsScene, isRadioScene, isEngineScene, readings, type Panel } from './panel'
import { LightWatch } from './LightWatch'
import { lightSamples } from './lightGround'
import { engineSample } from './engineGround'
import { FuelPath } from './Briefing'
import { PowerDiagram } from './PowerDiagram'

type Props={round:GroundRound;p:Panel;step?:GroundStep;locate:()=>void;children?:ReactNode;quiet?:boolean}
export function GroundPractice({round,p,step,locate,children,quiet}:Props) {
  const {pfd,mfd,power,backup,rpm,flow,steady}=readings(p)
  const engine=isEngineScene(round.scene)
  const lights=round.scene==='lights'
  const radio=isRadioScene(round.scene)
  const nearest=isAvionicsScene(round.scene)?nearestTarget(round.scene):null
  const audio=round.scene==='monitor' || round.scene==='transmit'
  const xpdr=round.scene==='xpdr'
  const nav=round.scene==='nav'
  const independent=(radio || nearest) && quiet && !step?.complete
  const state=steady?'稳定运转':{stopped:'停转',cranking:'带转',firing:'已点着',running:'运转',coasting:'惯性转动'}[p.engine]
  return <div className="ground">
    {lights || round.scene==='configuration' ? null : engine && rpm!==null ? <div className="ground-pair">
      <span>{state} · {Math.round(rpm/10)*10} RPM</span>
      <span>FFLOW {flow?.toFixed(1)} GPH</span>
    </div> : audio && pfd==='on' && mfd==='on' ? <div className="ground-pair">
      <span>发话 · COM{p.controls.Mic1?1:2}</span>
      <span>监听 · {[p.controls.Listen1 && '1',p.controls.Listen2 && '2'].filter(Boolean).join(' + ')}</span>
    </div> : <div className="ground-pair">
      <span>PFD · {pfd==='off'?'无电':pfd==='boot'?'自检中':backup?'备份':'就绪'}</span>
      <span>MFD · {mfd==='off'?'无电':mfd==='boot'?'自检中':backup?'备份':'地图'}</span>
    </div>}
    {!step?<p>正在回放本轮操作，暂停取证。</p>:independent?<p>
      {nearest?'从左屏最近机场查 '+nearest.id+'，用 COM'+nearest.radio+' 收听，保留 MIC 1 和另一台频率。请在屏上读回待用和 RX。':xpdr?'设置 0421 和 ALT，短按 Ident，再点主屏有效读数。':nav?(round.navFind!==undefined?step.title:'将 NAV1 换到 113.95，点选待用、现用，开启监听与 ID 后点台标。用同样设置核对 NAV2 现用 112.20。'):audio?(round.scene==='monitor'?'保持 COM1 发话，加听 COM2 的 120.825，按住并松开 PTT。':'改用 COM2 发话，按住并松开 PTT，恢复 120.825 接收。'):<>
      {round.scene.startsWith('com1')?'交换 COM1 后换回原值。':'把 COM2 换到 120.825，保留 COM1。'}
      在屏上依次点选本台现用、待用值。</>}
    </p>:<>
      <div className="row">
        <h2>{step.title}</h2>
        {step.target && <button className="text" onClick={locate}><Crosshair/>找位置</button>}
      </div>
      <p>{step.help}</p>
      {round.message && <p role="status">{round.message}</p>}
    </>}
    {lights && <LightWatch p={p}/>}
    {children}
    {step && !(nearest && independent) && <>
      {(engine || lights) && round.picks.length>0 && <small>本轮取样 · 历史读数</small>}
      {round.picks.map((item,i)=><div key={i} className="row sample">
        <span>{item.screen==='mfd'?'右':'左'} · {lights?lightSamples[i]:engine?engineSample(round.scene,i,item.row):item.label.split(' · ').at(-1)}</span><b>{item.value}</b>
      </div>)}
    </>}
    {nearest && !quiet && <details>
      <summary>查表、换频与收听</summary>
      <p>左屏下沿的黑键跟随屏底文字。NRST 打开列表。向上拖 FMS 逐格前进，向下退回，点中心切换光标。选标识按 ENT 看资料，CLR 返回，列表中再按 CLR 取消。</p>
      <p>选频率按 ENT 装入青框所在行。点右侧待用，再短按 COM ↔。RX 只代表收到信号。先松开 PTT，检查音频板 COM 监听灯和本台 VOL。网页静音可看字幕。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">打开 G1000 读屏伴学</a>
    </details>}
    {audio && !quiet && <details>
      <summary>为什么听不到天气</summary>
      <p>先松开 PTT。检查 COM2 左栏是否为 120.825，RX 表示收到信号。点音频板右列 COM 2 加听，选中下排青框再调 VOL。若已有字幕，点顶部声音键开启播放。</p>
      <p>MIC 自动接通同台接收。BUS 2 断开后，音频板与 COM2 无电，课堂仅保留左座直通 COM1。只播放离线示例，不录音、不发射。</p>
    </details>}
    {nav && !quiet && <details>
      <summary>怎样核对 NAV 信号</summary>
      <p>按小旋钮选行，上下拖动约 9 像素一格。青框指向左侧待用，右侧现用绿色表示导航源。课堂固定 VOR1，切换调谐行不会切换导航源。</p>
      <p>仅有 113.95 LAB 和 112.25 EDU 两个课堂样例。要听点划，选音频板 NAV 1 或 NAV 2，再按左上 VOL/ID 并调高音量。已有字幕可打开顶部声音重听。</p>
    </details>}
    {xpdr && !quiet && <details>
      <summary>应答机有什么用</summary>
      <p>四位码帮助管制区分飞机。STBY 待机，ON 模拟应答，ALT 加报高度。Ident 让目标短时突出。这里仅演示屏幕反馈。</p>
      <p>软键只用 0 至 7。青色 Code 还在编辑，白色 XPDR 才是有效码。输入停顿或按 Back 放弃编辑时，原码保留。</p>
    </details>}
    {radio && !nav && !xpdr && !quiet && !audio && <details>
      <summary>怎样读频率和操作旋钮</summary>
      <p>右上角每行左边是现用，右边是待用。按 COM 小旋钮选行，青框内的待用值可以改。绿色表示发话台。两屏显示同一组数据。</p>
      <p>外圈调整数，内圈调小数。上下拖动约 9 像素走一格，向上加。课堂固定 25 kHz，短按双箭头交换两栏，不实际收发。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">练习 G1000 读屏</a>
    </details>}
    {engine && <details>
      <summary>供油、点火与示例条件</summary>
      <FuelPath panel={p}/>
      <p>起动机靠主电源带转。发动机带动磁电机，断电后点火仍可能继续。滑油压力 OIL PRES 另看 PSI。</p>
      <p>按 172S NAV III 第 4、7 节简化。单路点火按 4-30 演示下降趋势。预注、时长、转速和压力都是课堂示例，不计分。</p>
    </details>}
    {!(nearest && quiet) && <details>
      <summary>供电路径与示例条件</summary>
      <PowerDiagram panel={p}/>
      <p>必要母线{power.essential?'有电':'无电'}，供 COM 1 和备用表照明。它与航电 1 都可供主屏、大气与姿态、NAV 1 和发动机数据。</p>
      <p>航电 1 · 前部和主屏风扇{power.frontFans?'有电':'无电'}。航电 2 · 右屏、第二组电台、应答机和音频板{power.audio?'有电':'无电'}。</p>
      <p>固定停机位。按 172S NAV III 图 7-7 简化。数值、时长和灯光只作示例，不计分。旧例 E 23.8 V 偏低，不能当作正常示范。</p>
    </details>}
  </div>
}
