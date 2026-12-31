import SendGuide from './SendGuide'
import { ContrastLink } from './ContrastLink'
import { isDisconnectScene, isTrackScene, isClimbScene, isHoldScene, isPilotScene } from './autopilot'
import { pilotTask } from './autopilotGround'
import { isProcScene } from './procedures'
import { procTask } from './proceduresGround'
import { isLegScene } from './activeLeg'
import { legTask } from './activeLegGround'
import { isPlanScene } from './flightPlan'
import { planTask } from './flightPlanGround'
import { isWaypointScene } from './waypoint'
import { waypointTask } from './waypointGround'
import { isDirectScene } from './directTo'
import { directTarget } from './directToGround'
import { Crosshair } from 'lucide-react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import type { GroundRound, GroundStep } from './ground'
import { eisTask } from './eisGround'
import { isEisScene } from './eis'
import { cdiTask } from './cdiGround'
import { isCdiScene } from './cdi'
import { isAltimeterScene } from './altimeter'
import { altimeterTask } from './altimeterGround'
import { nearestTarget } from './nearestGround'
import { mapAirport } from './mfdGround'
import { isMfdScene, isAvionicsScene, isRadioScene, isEngineScene, readings, type Panel } from './panel'
import { LightWatch } from './LightWatch'
import { lightSamples } from './lightGround'
import { engineSample } from './engineGround'
import { FuelPath } from './Briefing'
import { PowerDiagram } from './PowerDiagram'

export function PracticeGuide({scene,issue}:{scene:GroundRound['scene'];issue?:string}) {
  switch (scene) {
    case 'baro-check':return <SendGuide aircraft="c172" shortPractice/>
    case 'mfd-off':return <SendGuide aircraft="c172" chapter="workshop/mfd-a"/>
    case 'mfd-boot':case 'map-start':return <SendGuide aircraft="c172" chapter="workshop/mfd-b"/>
    case 'standby':return <SendGuide aircraft="c172" chapter="2" control="volts"/>
    case 'dry-start':case 'primed-start':return <SendGuide aircraft="c172" chapter="3" next="4"/>
    case 'fuel-cut':return <SendGuide aircraft="c172" chapter="1" control="FuelShutoff"/>
    case 'shutdown':return <SendGuide aircraft="c172" chapter="workshop/turnaround/park"/>
    case 'monitor':return <SendGuide aircraft="c172" chapter="workshop/com2-b"/>
    case 'com2':
      return <SendGuide aircraft="c172" chapter="workshop/turnaround/setup" control="COM"/>
    case 'altimeter':
      return <SendGuide aircraft="c172" chapter="workshop/turnaround/setup" control={issue==='standby'?'StandbyBaro':'Baro'}/>
    case 'direct':case 'direct-alt':return <SendGuide aircraft="c172" chapter="workshop/turnaround/setup" control="05:D→ · DIRECT-TO"/>
    case 'track':return <SendGuide aircraft="c172" chapter={issue && issue!=='navSource'?'workshop/route-b':'workshop/route-a'} control={issue}/>
    case 'climb':return <SendGuide aircraft="c172" chapter="workshop/altitude-a"/>
    default:return <SendGuide aircraft="c172"/>
  }
}

type Props={round:GroundRound;p:Panel;step?:GroundStep;locate:()=>void;children?:ReactNode;quiet?:boolean}
export function GroundPractice({round,p,step,locate,children,quiet}:Props) {
  const {pfd,mfd,power,backup,pilotReady,rpm,flow,steady}=readings(p)
  const engine=isEngineScene(round.scene)
  const lights=round.scene==='lights'
  const radio=isRadioScene(round.scene)
  const {scene}=round
  const contrast=scene==='mfd-off'||scene==='mfd-boot'?'mfd':scene==='dry-start'?'start':scene==='primed-start'?'rpm':undefined
  const disconnect=isDisconnectScene(scene),hold=isHoldScene(scene),climb=isClimbScene(scene),track=isTrackScene(scene)
  const avionics=isAvionicsScene(scene)
  const right=isMfdScene(scene)?scene:null
  const altitude=isAltimeterScene(scene)
  const cdi=isCdiScene(scene)
  const eis=isEisScene(scene)
  const direct=isDirectScene(scene)
  const waypoint=isWaypointScene(scene)
  const plan=isPlanScene(scene)
  const leg=isLegScene(scene)
  const proc=isProcScene(scene)
  const nearest=!proc && !leg && !plan && !waypoint && !direct && !eis && avionics && !right && !altitude && !cdi?nearestTarget(scene):null
  const audio=round.scene==='monitor' || round.scene==='transmit'
  const xpdr=round.scene.startsWith('xpdr')
  const nav=round.scene==='nav'
  const independent=(radio || avionics) && quiet && !step?.complete
  const history=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    if (history.current) history.current.scrollTop=history.current.scrollHeight
  },[round.picks,independent,!!step])
  if (scene==='baro-check') {
    const before=pfd==='on'?round.baroBefore:undefined
    const rows=before ?? round.picks
    return <div className="ground">
      {!step?<p>正在回放本轮操作，暂停取证。</p>:<>
        {!step.complete && <p>{altimeterTask(scene)}</p>}
        {!independent && <>
          <div className="row">
            <h2>{step.title}</h2>
            {step.target && <button className="text" onClick={locate}><Crosshair/>找位置</button>}
          </div>
          <p>{step.help}</p>
        </>}
        {independent && pfd!=='on' && <p>{pfd==='boot'?'左屏自检中':'左屏无电'}，只能读备用表。左屏就绪后请重新核对。</p>}
        {round.message && <p role="status">{round.message}</p>}
        {rows.length>0 && <table className="baro-readings" aria-label="主备高度表点读">
          <thead><tr><th>仪表</th>{before && <th>起始</th>}<th>本次</th></tr></thead>
          <tbody>{rows.map(pick=><tr key={pick.row}>
            <th scope="row">{pick.label}</th>
            {before && <td>{pick.value}</td>}
            <td>{round.picks.find(r=>r.row===pick.row)?.value ?? '—'}</td>
          </tr>)}</tbody>
        </table>}
        {children}
      </>}
    </div>
  }
  if (isPilotScene(scene)) return <div className="ground">
    <div className="ground-pair"><span>{scene==='track-alt'?'固定进近':'固定巡航'} · {scene.endsWith('-alt')?'B':'A'} 组</span>
      <span>PFD · {pfd==='off'?'无电':pfd==='boot'?'自检中':backup?'备份':'就绪'}</span>
    </div>
    {!step?<p>正在回放本轮操作，暂停取证。</p>:quiet && pilotReady && !step.restart && !step.complete?<p>{pilotTask(scene)}</p>:<>
      <div className="row">
        <h2>{step.title}</h2>
        {step.target && <button className="text" onClick={locate}><Crosshair/>找位置</button>}
      </div>
      <p>{step.help}</p>
      {round.message && <p role="status">{round.message}</p>}
    </>}
    {children}
    {step && hold && [[34,35,30],[16,15,32]].map(rows=>{
      const [selected,current,active]=rows.map(row=>round.picks.find(pick=>pick.row===row)?.value)
      return (selected || current || active) && <div className="row sample" key={rows[0]}>
        <span>{rows[0]===34?'航向':'高度'}</span>
        <b>{selected ?? '—'} / {current ?? '—'} · {active ?? '—'}</b>
      </div>
    })}
    {step && climb && ['预位','截获','保持'].map((label,i)=>round.picks.length>i*2 && <div className="row sample" key={label}>
      <span>{label}</span>
      <b>{round.picks.slice(i*2,i*2+2).map(pick=>pick.value).join(' · ')}</b>
    </div>)}
    {step && (track || disconnect) && round.picks.length>0 && <div ref={history} className="eis-history" role="log" aria-label="本轮仪表读数" tabIndex={0}>
      {round.picks.map((pick,i)=><div key={i} className="row sample"><span>{pick.label}</span><b>{pick.value}</b></div>)}
    </div>}
    {step && !disconnect && !track && !hold && !climb && [0,3].map(offset=>round.picks.length>offset && <div className="row sample" key={offset}>
      <span>{offset?'切换后':'起始读回'}</span>
      <b>{[30,31,32].map(row=>round.picks.slice(offset,offset+3).find(pick=>pick.row===row)?.value ?? '—').join(' · ')}</b>
    </div>)}
    {!quiet && <details>
      <summary>{disconnect?'怎样区分两种断开？':track?'怎样判断已经跟随？':climb?'NOSE 双键调什么？':hold?'怎样比较预选与保持？':'谁在控制？'}</summary>
      {disconnect && <p>手动断开后，琥珀 AP 短暂闪烁，提示音先停。默认指引失效时，红白 AP 和告警音持续到确认，指引杆消失。静音时仍可看颜色与两轴模式。</p>}
      {track && <>
        <p>网页 AP 键组第三排 NAV 选择横向跟随，下一排 APR 可同时预位 GP。横向看左区，纵向看右区。白字等待，绿字生效。</p>
        <p>格数、信号与航段是课堂条件。首点后切到 FAF12。SUSP 表示暂停航点排序。左屏 CDI、PROC、ENT、FPL 也可在「飞行仪表」操作。</p>
      </>}
      {climb && <>
        <p>先读左屏生效模式和参考单位。网页中 NOSE UP（+）使 VS 增 100 fpm、FLC 减 1 kt。NOSE DN（−）方向相反。游戏中按一下，核对参考值朝目标变化，再决定下一次输入。</p>
        {pfd==='on' && p.afcs?.fd && p.afcs.vertical==='PIT' && <p>PIT 俯仰参考 · {p.afcs.reference}°</p>}
        <p>白字预位，绿字生效。油门需手调，课堂只演示给定动力下的趋势。切换太快可暂停观察，漏读可重新开始。</p>
      </>}
      {hold && <p>读回依次列出预选、当前值和模式。网页 AP 键组第二排是 HDG、ALT 模式键。用下方「飞行仪表」也能转旋钮和同步。</p>}
      <p>FD 给出姿态建议。只有模式栏中央出现绿色 AP 才表示接通。按 AP 可断开，指引仍在。断开后按 FD 可以关闭指引。</p>
      <p>在装有 AP 键组的屏框找 AP 和 FD，再回左屏读模式。网页两边均可操作。也可用上方按键。聚焦视区，方向键转头，Shift 微调，Enter 读回。</p>
      <p>仅演示固定仪表条件。屏框布局、按键分配和告警时序待游戏核对。</p>
    </details>}
  </div>
  const samples=round.picks.map((item,i)=><div key={i} className="row sample">
    <span>{item.row===17?'':item.screen==='mfd'?'右 · ':'左 · '}{lights?lightSamples[i]:engine?engineSample(round.scene,i,item.row):eis?item.label.split(' · ')[0]:item.label.split(' · ').at(-1)}</span><b>{item.value}</b>
  </div>)
  const state=steady?'稳定运转':{stopped:'停转',cranking:'带转',firing:'已点着',running:'运转',coasting:'惯性转动'}[p.engine]
  return <div className="ground">
    {lights || round.scene==='configuration' ? null : engine && rpm!==null ? <div className="ground-pair">
      <span>{state} · {Math.round(rpm/10)*10} RPM</span>
      <span>FFLOW {flow?.toFixed(1)} GPH</span>
    </div> : audio && pfd==='on' && mfd==='on' ? <div className="ground-pair">
      <span>发话 · COM{p.controls.Mic1?1:2}</span>
      <span>监听 · {[p.controls.Listen1 && '1',p.controls.Listen2 && '2'].filter(Boolean).join(' + ')}</span>
    </div> : <div className="ground-pair">
      <span>PFD · {pfd==='off'?'无电':pfd==='boot'?'自检中':backup?'备份':p.proc.display?'PROC':p.plan.display?'FPL':p.direct.display?'D→':'就绪'}</span>
      <span>MFD · {mfd==='off'?'无电':mfd==='boot'?'自检中':backup?'备份':p.proc.mfd?'PROC':p.plan.mfd?'FPL':p.direct.mfd?'D→':p.mfdPage.page==='map'?'地图':p.mfdPage.page==='startup'?'启动':'NRST'}</span>
    </div>}
    {!step?<p>正在回放本轮操作，暂停取证。</p>:independent?<p>
      {proc?procTask(scene):leg?legTask(scene):plan?planTask(scene):waypoint?waypointTask(scene):direct?'从 SIMA 直飞 '+directTarget(scene)+'。预览退出后激活，点左屏目标、右屏路线。再开窗退出，取消直飞并点左屏无引导状态。':eis?eisTask:cdi?cdiTask(scene):altitude?altimeterTask(scene):right==='map-start'?'确认右屏启动，切到显示备份再恢复地图。':
        right?'从右屏最近机场查 '+mapAirport(right)+'，装入并读回 COM2 待用。保留 COM1 两栏、COM2 现用和 MIC 1 发话。返回地图，缩放、平移、回中，最后调整细节。':
        nearest?'从左屏最近机场查 '+nearest.id+'，用 COM'+nearest.radio+' 收听，保留 MIC 1 和另一台频率。请在屏上读回待用和 RX。':xpdr?'设置 0421 和 ALT，短按 Ident，再点主屏有效读数。':nav?(round.navFind!==undefined?step.title:'将 NAV1 换到 113.95，点选待用、现用，开启监听与 ID 后点台标。用同样设置核对 NAV2 现用 112.20。'):audio?(round.scene==='monitor'?'保持 COM1 发话，加听 COM2 的 120.825，按住并松开 PTT。':'改用 COM2 发话，按住并松开 PTT，恢复 120.825 接收。'):<>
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
    {step?.complete && contrast && <ContrastLink topic={contrast}/>}
    {children}
    {step && !(avionics && independent) && <>
      {(engine || lights || altitude || cdi || eis || direct || waypoint || plan || leg || proc) && samples.length>0 && <small>本轮取样 · 历史读数</small>}
      {(eis || leg || proc) && samples.length>0 ? <div ref={history} className="eis-history" role="log" aria-label="本轮仪表读数" tabIndex={0}>
        {samples}
      </div>:samples}
    </>}
    {proc && !quiet && <details>
      <summary>进场和进近有什么区别？</summary>
      <p>Departure 离场从起飞机场接入航路。Arrival 进场从航路进入目的地区域。Approach 进近从过渡点引向跑道。前两项仅辨认。</p>
      <p>{procTask(scene)}</p>
      <p>按 PROC，用 FMS 外圈选行，ENT 逐项确认，CLR 退出。Load? 只把程序接在原目的地后，Activate? 同时引导至首点。已装入时可回 PROC 选 Activate Approach。</p>
      <p>键盘可在「飞行仪表」选择按键。聚焦左座视区用方向键瞄准，Shift 微调，Enter 读回。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">打开 G1000 读屏伴学</a>
    </details>}
    {leg && !quiet && <details>
      <summary>关窗、取消直飞和选段</summary>
      <p>{legTask(scene)}</p>
      <p>D→ 窗口按 CLR 只关窗。取消直飞用 D→、MENU、ENT。若有活动计划，核对最近航段和右屏品红线。</p>
      <p>FPL 选终点，右屏先按 FMS 中心。按 MENU、ENT 或右屏第 10 键 ACT Leg，看到 Activate? 后按 CLR 放弃或 ENT 确认。若 ACT Leg 灰显，在有效终点尝试 MENU → Activate Leg。若两路都不可用，游戏中跳过该项。Remove? 是删除，按 CLR 保留航点。</p>
      <p>键盘在「飞行仪表」选按键。在左座视区用方向键瞄准，Shift 微调，Enter 读回。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">打开 G1000 读屏伴学</a>
    </details>}
    {plan && !quiet && <details>
      <summary>插入、改点和调整顺序</summary>
      <p>{planTask(scene)} 选末尾空行可以追加。外圈换行，内圈上拖开空白窗手输，下拖选课堂候选。按 ENT 立即写入。</p>
      <p>选中普通航点，按 CLR，核对 Remove?，ENT 删除或 CLR 放弃。改点和移位可删后重插。另一屏已修改时按 ENT 回列表重新核对。</p>
      <p>键盘在「飞行仪表」分区选按键。聚焦座舱后用方向键瞄准，Shift 微调，Enter 读回。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">打开 G1000 读屏伴学</a>
    </details>}
    {waypoint && !quiet && <details>
      <summary>FMS 双圈与同名地点</summary>
      <p>{waypointTask(scene)} 按 D→，外圈选 IDENT 标识、FACILITY 设施或 CITY 城市。内圈上拖从 A 开始，外圈移位，错字可退回改。点中心开关光标。</p>
      <p>未输入时下拖内圈打开候选菜单，CLR 退出。NO MATCH 表示没有匹配。城市 ADA 有两处记录，在末位转内圈，比较 WEST 和 EAST 的标识、方位和距离。</p>
      <p>按 ENT 停在 Activate?，再按 ENT 激活。按 CLR 放弃。键盘在「飞行仪表」分区选按键，聚焦视区后用方向键和 Shift 微调，Enter 读回。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">打开 G1000 读屏伴学</a>
    </details>}
    {direct && !quiet && <details>
      <summary>选机场、开窗与取消</summary>
      <p>从 SIMA 直飞 {directTarget(scene)}。左屏用 NRST，右屏用 FMS 外圈换组，点中心开光标。选机场标识，按 D→ 和一次 ENT 后先按 CLR 退出。再开窗按两次 ENT，点左屏目标和右屏品红线。</p>
      <p>再按 D→、CLR 看目标保留。用 D→、MENU、ENT 取消，点 NO LEG。辅助按键在「飞行仪表」分区，视区按方向键配合 Shift 微调，Enter 取样。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">打开 G1000 读屏伴学</a>
    </details>}
    {eis && !quiet && <details>
      <summary>分箱、流量与累计器</summary>
      <p>{eisTask}</p>
      <p>FUEL QTY 的 L、R 来自两箱指示。FFLOW 是每小时流量。System 中的 GAL REM 用上次设定量减去 GAL Used，加油后起始量可能没同步。对照换组前后的三处读数。</p>
      <p>数字和刻度为固定样例，横线表示没有示例值。VAC 和气缸头温度 CHT 未模拟。课堂不推算航程。</p>
      <p>键盘在供电与航电分区按 BUS 2，在飞行仪表分区操作屏底键和显示备份。聚焦视区，方向键转头，Shift 微调，Enter 读回。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">打开 G1000 读屏伴学</a>
    </details>}
    {cdi && !quiet && <details>
      <summary>选源、航道和偏差杆</summary>
      <p>{cdiTask(scene)}</p>
      <p>青框选调谐行，音频板和 ID 管识别音。按左屏首页第 6 键 CDI，在品红 GPS、绿色 VOR1 单线和 VOR2 双线间循环。GPS 无活动航段时显示 NO LEG，NO SIG 表示无台，两种情况都没有偏差杆。</p>
      <p>转右框 CRS 内圈，每格约 9 像素。沿箭头看，偏差杆在左为 L，在右为 R。满偏约 10°，超出显示 MAX。TO 向台，FROM 背台，两者都可能居中。有效台按内圈向台归中。</p>
      <p>键盘在飞行仪表分区操作。视区用方向键和 Shift 微调，按 Enter 读数。机位与台站固定，课堂简写和手势不计分。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">打开 G1000 读屏伴学</a>
    </details>}
    {altitude && !quiet && <details>
      <summary>气压窗、指针与青色目标</summary>
      <p>{altimeterTask(scene)}</p>
      <p>机位固定，气压窗调高 0.01 inHg，指示约升 10 ft。切单位只换写法。STD 使用标准气压。备用表看右窗，左下旋钮单独调压，停电仍可操作。</p>
      <p>长针一圈 1000 ft，短针读千位。课堂用 NEG 提醒低于零。另两只圆表看空速和姿态，保持停机示意。ALT STATIC 只演示拉钮行程。</p>
      <p>旋钮上拖增加，下拖减小。HDG 点按同步。ALT 转外圈调千位，内圈调百位。键盘用飞行仪表分区，聚焦视区后用方向键、Shift 微调，按 Enter 读表。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">打开 G1000 读屏伴学</a>
    </details>}
    {right && !quiet && <details>
      <summary>{right==='map-start'?'启动、告警与恢复':'选频、返回与地图符号'}</summary>
      {right!=='map-start' && <>
        <p>FMS 在右屏右下角。外圈换组，内圈翻页，点中心开关光标。光标打开后，内圈选机场，外圈切换 APT 和 FREQ 栏。先选目标 COM，FREQ 上按 ENT，读右上待用栏。A 组弹出 Load Frequency，选目的格再按 ENT，短按 CLR 可取消。B 组直接装入选中台的待用栏。长按 CLR 回地图。</p>
        <p>RANGE 上下拖缩放，点按进入指针，再拖平移，再点回中。圈旁 NM 是海里。蓝圈是机场，三角是交叉点。按 Detail 从 All 逐档隐藏道路、空域与机场，再恢复全部。</p>
      </>}
      <p>启动页仅在「右屏启动」练习出现。ENT 进入地图。断开 BUS 2 会中断编辑，复电后等自检。左屏 LOW VOLTS 表示低电压，STBY BATT 表示备用电池放电。告警随实际状态显示。</p>
      <p>只演示部分页面和虚构数据。键位、时长和复电行为未按游戏构建核实，不计分。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">打开 G1000 读屏伴学</a>
    </details>}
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
      <p>按小旋钮选行，上下拖动约 9 像素一格。青框指向左侧待用，右侧现用绿色表示导航源。左屏 CDI 选择导航源，切换调谐行不会切源。</p>
      <p>仅有 113.95 LAB 和 112.25 EDU 两个课堂样例。要听点划，选音频板 NAV 1 或 NAV 2，再按左上 VOL/ID 并调高音量。已有字幕可打开顶部声音重听。</p>
    </details>}
    {xpdr && !quiet && <details>
      <summary>应答机有什么用</summary>
      <p>四位码帮助管制区分飞机。STBY 待机，ON 模拟应答，ALT 加报高度。Ident 让目标短时突出。这里仅演示屏幕反馈。</p>
      <p>软键只用 0 至 7。青色 Code 还在编辑，白色 XPDR 才是有效码。网页一组延时登记并回首页，另一组第四位立即登记并回模式页。看有效码与软键，再选所需模式。</p>
    </details>}
    {radio && !nav && !xpdr && !quiet && !audio && <details>
      <summary>怎样读频率和操作旋钮</summary>
      <p>右上角每行左边是现用，右边是待用。按 COM 小旋钮选行，青框内的待用值可以改。绿色表示发话台。两屏显示同一组数据。</p>
      <p>外圈调整数，内圈调小数。上下拖动约 9 像素走一格，向上加。本网页固定 25 kHz。游戏先看 Channel Spacing（25 或 8.33 kHz），按待用读数调到目标，再短按双箭头交换。</p>
      <a href="/companion/#g1000" target="_blank" rel="noopener">练习 G1000 读屏</a>
    </details>}
    {engine && <details>
      <summary>供油、点火与示例条件</summary>
      <FuelPath panel={p}/>
      <p>起动机靠主电源带转。发动机带动磁电机，断电后点火仍可能继续。滑油压力 OIL PRES 另看 PSI。</p>
      <p>按 172S NAV III 第 4、7 节简化。单路点火按 4-30 演示下降趋势。预注、时长、转速和压力都是课堂示例，不计分。</p>
    </details>}
    {!(avionics && quiet) && <details>
      <summary>供电路径与示例条件</summary>
      <PowerDiagram panel={p}/>
      <p>必要母线{power.essential?'有电':'无电'}，供 COM 1 和备用表照明。它与航电 1 都可供主屏、大气与姿态、NAV 1 和发动机数据。</p>
      <p>航电 1 · 前部和主屏风扇{power.frontFans?'有电':'无电'}。航电 2 · 右屏、第二组电台、应答机、音频板和选装 AP {power.audio?'有电':'无电'}。</p>
      <p>固定停机位。按 172S NAV III 图 7-7 简化。灯光和加温用固定负载比较电流变化。备用单供时 M 无示值，S 为负。游戏请按本局读数核对。</p>
    </details>}
  </div>
}
