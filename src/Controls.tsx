import { ChevronRight, CircleGauge, Sun, Timer, X } from 'lucide-react'
import { useRef } from 'react'
import type { Panel } from './panel'
import type { Measurement } from './Probe'

type Props = {
  p: Panel
  rpm: number
  onRpm: (value: number) => void
  press: (type: 'ALT' | 'BAT') => void
  setDim: (value: number) => void
  onClose: () => void
  measuring: boolean
  measure: () => void
  report: Measurement | string | null
  ready: boolean
}

function Result({ value }: { value: Measurement }) {
  return <dl className="readings" data-p95={value.p95} data-duration={value.ms}>
    <dt>{value.night ? '夜间' : '日间'} · 绘制缓冲区</dt><dd>{value.width} × {value.height}</dd>
    <dt>平均帧率</dt><dd>{value.fps.toFixed(1)} fps</dd>
    <dt>帧间隔 P95</dt><dd>{value.p95.toFixed(2)} ms</dd>
    <dt>最长帧</dt><dd>{value.max.toFixed(2)} ms</dd>
    <dt>样本数</dt><dd>{value.samples.toLocaleString()}</dd>
    <dt>绘制调用 / 纹理数</dt><dd>{value.calls} / {value.textures}</dd>
    <dt>三角面数</dt><dd>{value.triangles.toLocaleString()}</dd>
  </dl>
}

export function Controls({ p, rpm, onRpm, press, setDim, onClose, measuring, measure, report, ready }: Props) {
  const metrics = useRef<HTMLDialogElement>(null)
  return <aside aria-label="座舱控制">
    <div className="caption row">
      <h1>座舱控制 <small>样件测试</small></h1>
      <button className="tool" aria-label="收起侧栏" title="收起侧栏" onClick={onClose}><X/></button>
    </div>
    <div className="settings">
      <div className="row">
        <h2>主电源开关</h2>
        <span className={'status' + (p.bat ? ' live' : '')}>{p.bat ? '电池供电' : '已断电'}</span>
      </div>
      <div className="diagram">
        <div className="plate-label">MASTER</div>
        <div className="switches">
          <span>发电机</span>
          <div className="bezel">
            {(['ALT', 'BAT'] as const).map(name =>
              <button key={name} className="rocker" aria-pressed={name === 'ALT' ? p.alt : p.bat}
                onClick={() => press(name)}>{name}</button>)}
          </div>
          <span>主电池</span>
        </div>
        <div className="switch-state">
          <span>{p.alt ? 'ON' : 'OFF'}</span>
          <span>{p.bat ? 'ON' : 'OFF'}</span>
        </div>
      </div>
      <p className="feedback" aria-live="polite">
        {!p.bat ? '主电池已断开。接通 BAT，观察主飞行显示器和面板背光。' :
          !p.dim ? '主电池已接通。调高仪表亮度，查看屏幕读数。' :
          p.alt ? 'ALT 已接通。发电机是否在供电，还要结合发动机和电气读数判断。' :
          'BAT 为仪表供电。屏幕亮起，并不代表发动机已启动。'}
      </p>
      <div className="setting">
        <label className="row" htmlFor="dim">
          <span className="inline"><Sun/>仪表亮度</span>
          <output>{!p.bat && '背光 0% · 旋钮 '}{Math.round(p.dim * 100)}%</output>
        </label>
        <input type="range" id="dim" min="0" max="1" step=".01" value={p.dim}
          onChange={e => setDim(e.currentTarget.valueAsNumber)}
          aria-valuetext={Math.round(p.dim * 100) + '%'}
          style={{backgroundSize: (p.dim * 100) + '% 100%'}}/>
      </div>
      <div className="setting">
        <div className="row"><span className="inline"><CircleGauge/>转速样例</span><span className="unit">RPM</span></div>
        <div className="segments" role="group" aria-label="转速样例">
          {[0, 1080].map(r => <button key={r} aria-pressed={r === rpm} onClick={() => onRpm(r)}>{r}</button>)}
        </div>
      </div>
    </div>
    <div className="metrics">
      <button className="row" onClick={() => metrics.current?.showModal()}>
        <span className="inline"><Timer/>{measuring ? '正在测量帧率' : '性能测量'}</span><ChevronRight/>
      </button>
    </div>
    <dialog ref={metrics} aria-label="性能测量">
      <div className="row"><h2>性能测量</h2>
        <button className="tool" aria-label="关闭" onClick={() => metrics.current?.close()}><X/></button>
      </div>
      <p>保持窗口大小和光照不变，在前台记录 60 秒。依次正视、转头、俯身操作，每段约 20 秒。</p>
      {report && (typeof report === 'string' ? <p>{report}</p> : <Result value={report}/>)}
      <button className="primary" disabled={!ready} onClick={() => { measure(); metrics.current?.close() }}>
        {measuring ? '取消本轮测量' : '开始测量 60 秒'}
      </button>
    </dialog>
  </aside>
}
