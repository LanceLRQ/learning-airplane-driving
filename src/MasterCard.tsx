import SendGuide from './SendGuide'
import { LocateLinks } from './LocateLinks'
import { FavoriteButton } from './FavoriteControls'
import { ArrowLeft, Crosshair, MousePointerClick, X } from 'lucide-react'
import { useState } from 'react'
import { capture } from './assessment'
import { eisWindows } from './eis'
import { KnowledgeCard } from './Briefing'
import { details, deviceId, explain, type Device } from './devices'
import { readings, type Panel } from './panel'
import './masterCard.css'

const manual='https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page='
const meters=details.filter(d=>d.readout===604 || d.readout===680)

type Props={
  principle?:React.ReactNode
  device:Device
  p:Panel
  meter?:Device
  show:(meter?:Device)=>void
  neighbor:(device:Device)=>void
  back?:()=>void
  close:()=>void
}

export function MasterCard({principle,device,p,meter,show,neighbor,back,close}:Props) {
  const alt=device.node==='Alt'
  const other=explain(alt?'Bat':'Alt')!
  const on=p.controls[alt?'Alt':'Bat']
  const r=readings(p)
  const screen=r.eis.mfd?'mfd':'display'
  const visible=r.eis[screen] && meters.every(d=>eisWindows(p.eis[screen]).some(row=>row.row===d.readout))
  const [demo,setDemo]=useState(false)
  return <article className="selected master-card" aria-label="MASTER">
    <div className="row">
      <strong>MASTER · {device.mark}</strong>
      <button className="tool" onClick={close} aria-label="关闭定位" title="关闭并回到原机位"><X/></button>
    </div>
    <div className="row">
      <h2>{device.name}</h2>
      <span className={'status'+(on?' live':'')}>{on?'ON · 接通':'OFF · 断开'}</span>
    </div>
    <p>{alt?'允许发动机带动的发电机供电。':'把主电池接到主母线，给机上设备供电。'}</p>
    <figure className="master-map">
      <img src="/companion/panel.webp" alt="前面板全景，左屏左下方的电源面板"/>
      <span>上</span><span>下</span><span>左</span><span>右</span>
      <i/>
    </figure>
    <div className="row">
      <span>电源面板 · 红色{alt?'左':'右'}片</span>
      <button className="text" onClick={()=>show()}><Crosshair/>靠近</button>
    </div>
    <button className="master-action" onClick={()=>show(meters[0])}>看 VOLTS / AMPS</button>
    {principle}
    {meter && <div className="master-meter">
      {visible?<>
        <small>{screen==='mfd'?'右屏 MFD':'左屏 PFD'} · 发动机栏下方</small>
        {meters.map(d=><button key={d.mark} aria-pressed={d===meter} aria-label={d.readout===604?'定位 VOLTS':'定位 AMPS'} onClick={()=>show(d)}>
          <b>{d.readout===604?'VOLTS':'AMPS'}</b>
          {capture(p,screen,d.readout!,0).value}
        </button>)}
        <p>{r.amps===null?'M 列横线表示没有示例值。':r.amps>0?'主电池正在充电。':'主电池正在放电。'}</p>
      </>:<p>当前读不到。{r.eis[screen]?'请先返回发动机仪表主页。':'等屏幕通电、自检完成后再核对。'}</p>}
    </div>}
    {back && <button className="text" onClick={back}><ArrowLeft/>上一个视角</button>}
    {!r.power.essential && <span className="status">已断电</span>}
    <FavoriteButton aircraft="c172" id={deviceId(device)}/>
    <LocateLinks aircraft="c172" id={deviceId(device)}/>
    <SendGuide aircraft="c172" control={deviceId(device)}/>
    <details>
      <summary>操作与核对</summary>
      <p>{alt?'点红色左片。接通 ALT 会带动右片 BAT，单独断开 ALT 会保留 BAT。':'点红色右片。可单独接通 BAT，断开它时左片 ALT 也会断开。'}</p>
      <p>{alt?'先看 RPM，确认发动机持续运转，再看主母线电压和主电池电流。停机时即使 ALT 在 ON，也可能由电池供电。':'看 VOLTS 左列 M，确认主母线有电。左屏还可由上方 STBY BATT 供电，亮屏本身不能证明 BAT 接通。'}</p>
      <p>AMPS 左列 M 为正表示主电池充电，为负表示放电。{alt?'屏框 ALT 键保持高度，ALT SEL 旋钮设定预选高度。':'右侧白色 BUS 1 / 2 控制两路航电。'}</p>
      <div className="row">
        <button className="text" aria-expanded={demo} onClick={()=>setDemo(!demo)}><MousePointerClick/>{demo?'收起示例':'演示手势'}</button>
        <button className="text" onClick={()=>neighbor(other)}>找 {other.mark}</button>
      </div>
      {demo && <div className="master-demo">
        <small>课堂示例 · 不改变当前开关</small>
        <div className="row">
          {(alt?['bank','master-on']:['master-on','bank']).map((file,i)=><div key={file}>
            <img src={'/companion/'+file+'.webp'} alt={file==='master-on'?'两片接通':'两片断开'}/>
            {!i && <MousePointerClick style={{left:alt?'34%':'50%'}}/>}
          </div>)}
        </div>
        <p>{alt?'点左片，ALT 和 BAT 一起接通。':'两片已接通时，点右片可一起断开。'}</p>
      </div>}
      <a className="practice-link" href="#/cockpit/drill/charge/reading">练供电判读</a>
      <p>只读辨认中，按 Esc 返回原机位后再操作。</p>
      <KnowledgeCard described device={device} panel={p}/>
      <p>C172S NAV III · GFC 700<br/>172SPHBUS-02 修订 2 · 2010-11-18</p>
      <a href={manual+228} target="_blank" rel="noopener">设备位置 · 图 7-2</a>
      <a href={manual+265} target="_blank" rel="noopener">电气系统 · 母线与开关</a>
      <a href={manual+267} target="_blank" rel="noopener">电压与电流 · 7-53</a>
      <p>网页固定情景。MSFS 2024 同构建交互与读数待核。</p>
    </details>
  </article>
}
