import { Component, Suspense, useCallback, useRef, useState, useEffect, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas } from '@react-three/fiber'
import { useMachine } from '@xstate/react'
import { AgXToneMapping, PCFShadowMap } from 'three'
import {
  CircleHelp, Expand, Eye, EyeOff, Moon, Mouse, PanelRightOpen,
  RotateCcw, Shrink, Sun, X
} from 'lucide-react'
import { light, panel } from './panel'
import { Cabin } from './Cabin'
import { Lighting } from './Lighting'
import { eye, Seat, useSeat } from './Seat'
import { Controls } from './Controls'
import { Probe, type Measurement } from './Probe'
import './screen.css'

class LoadBoundary extends Component<{ children: ReactNode }> {
  state = { reason: '' }
  static getDerivedStateFromError(error: Error) {
    const message = error.message
    if (message.includes('left-seat.glb')) return { reason: '无法加载座舱模型，请检查 left-seat.glb。' }
    if (message.includes('airfield.hdr')) return { reason: '无法加载环境贴图，请检查 airfield.hdr。' }
    if (/^(检查模型节点|未找到铭牌贴图)/.test(message)) return { reason: message }
    return { reason: '无法创建三维视图，请检查 WebGL 2 和浏览器硬件加速设置。' }
  }
  render() {
    if (!this.state.reason) return this.props.children
    return <div className="placeholder" role="alert">
      <h2>座舱加载失败</h2>
      <p>{this.state.reason}</p>
      <button className="primary" onClick={() => location.reload()}>重试</button>
    </div>
  }
}

const views = [
  ['home', '驾驶位'], ['power', '电源面板'], ['display', 'G1000'], ['lower', '开关排']
] as const

// 平面示意图以主屏中心为基准，把视线与仪表板交点换算到图内。
function Locator({ seat }: { seat: ReturnType<typeof useSeat> }) {
  const { pose, reset } = seat
  const [x, y, z] = eye(pose)
  const depth = z + .62
  const dx = 76 + 260 * (x - Math.tan(pose.yaw) * depth)
  const dy = 10 - 260 * (y + Math.tan(pose.pitch) * depth / Math.cos(pose.yaw))
  return <button className="locator" aria-label="视野定位图，点击回正" onClick={reset}>
    <svg viewBox="0 0 170 112" fill="none" stroke="#8e969d">
      <path d="M6 103V26Q6 9 33 9H165V103Z"/>
      <rect x="39" y="11" width="76" height="53" rx="3"/>
      <rect x="48" y="15" width="56" height="42" rx="1" fill="#3a4147"/>
      <path d="M15 30h18v9H15zm-2 20h20v12H13zm0 23h86v9H13zm0 15h86v10H13zM120 12h13v52h-13zm17 0h25v52h-25"/>
      {[115,135,155].map(n => <circle key={n} cx={n} cy="80" r="8"/>)}
      <rect x={Math.max(0, Math.min(116, dx - 27))} y={Math.max(0, Math.min(76, dy - 18))}
        width="54" height="36" rx="3" stroke="#ffc16b" fill="#ffc16b" fillOpacity=".1" strokeWidth="2"/>
    </svg>
  </button>
}

function App() {
  const [state, send] = useMachine(panel, { input: 'preview' })
  const [message, setMessage] = useState('')
  const [night, setNight] = useState(false)
  const [rpm, setRpm] = useState(0)
  const [yoke, setYoke] = useState(true)
  const [sidebar, setSidebar] = useState(true)
  const [immersive, setImmersive] = useState(false)
  const [ready, setReady] = useState(false)
  const [measuring, setMeasuring] = useState(false)
  const [report, setReport] = useState<Measurement | string | null>(null)
  const help = useRef<HTMLDialogElement>(null)
  const seat = useSeat()
  const loaded = useCallback(() => setReady(true), [])
  const done = useCallback((r: Measurement | string) => {
    setReport(r)
    setMeasuring(false)
  }, [])

  function measure() {
    setReport(null)
    setMeasuring(!measuring)
  }
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2300)
    return () => clearTimeout(timer)
  }, [message])

  const press = (type: 'ALT' | 'BAT') => send({ type })
  const setDim = (value: number) => send({ type: 'DIM', value })
  const p = state.context

  return <div className={'app' + (night ? ' night' : '') + (immersive ? ' immersive' : '')}>
    <header>
      <div className="brand">
        <img src="/wing.svg" alt=""/>左座课堂
        <span className="model">Cessna 172 · G1000</span>
      </div>
      <nav aria-label="预设视角">
        {views.map(([id, title]) => <button key={id} aria-pressed={seat.view === id}
          onClick={() => id === 'home' ? seat.reset() : seat.focus(id)}>{title}</button>)}
      </nav>
      <div className="tools">
        <button className="text" aria-label="夜间" aria-pressed={night} onClick={() => setNight(!night)}>
          {night ? <Sun/> : <Moon/>}{night ? '切换日间' : '切换夜间'}
        </button>
        <button className="tool" title="操作说明" aria-label="操作说明" onClick={() => help.current?.showModal()}><CircleHelp/></button>
        <button className="tool" title="沉浸视图" aria-label="沉浸视图" onClick={() => setImmersive(true)}><Expand/></button>
      </div>
    </header>
    <main>
      <div className="viewport">
        <section aria-label="左座视区" {...seat.bind}>
          <LoadBoundary>
            <Suspense fallback={<div className="placeholder" role="status">正在加载三维座舱</div>}>
              <Canvas shadows="percentage" dpr={1} frameloop={measuring ? 'always' : 'demand'}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
                camera={{ position: [0,0,0], near: .01, far: 30, fov: 50 }}
                onCreated={({ gl }) => {
                  gl.toneMapping = AgXToneMapping
                  gl.toneMappingExposure = 1.12
                  gl.shadowMap.type = PCFShadowMap
                }}
                fallback={<div className="placeholder">此浏览器需要启用 WebGL 2。</div>}>
                <Lighting night={night} light={light(p)}/>
                <Seat pose={seat.pose}/>
                <Cabin p={p} rpm={rpm} press={press} setDim={setDim}
                  ready={loaded} onControl={setMessage} yoke={yoke} look={seat.look}/>
                {measuring && <Probe done={done} night={night}/>}
              </Canvas>
            </Suspense>
          </LoadBoundary>
          {message && <output className="notice">{message}</output>}
          {ready && seat.pose.lean > .2 && <Locator seat={seat}/>}
          {immersive && <button className="exit tool" onClick={() => setImmersive(false)} aria-label="退出沉浸视图"><Shrink/></button>}
        </section>
        <footer>
          <span className="inline hint"><Mouse/>右键转头<span>滚轮俯身</span></span>
          <div className="tools">
            <button className="text" onClick={() => setYoke(!yoke)}>
              {yoke ? <EyeOff/> : <Eye/>}{yoke ? '隐藏驾驶盘' : '显示驾驶盘'}
            </button>
            <button className="text" onClick={seat.reset}><RotateCcw/>回正</button>
            {!sidebar && <button className="text" onClick={() => setSidebar(true)}><PanelRightOpen/>展开侧栏</button>}
          </div>
        </footer>
      </div>
      {sidebar && <Controls p={p} rpm={rpm} press={press} setDim={setDim}
        onRpm={setRpm} onClose={() => setSidebar(false)}
        measuring={measuring} measure={measure} report={report} ready={ready}/>}
    </main>
    <dialog ref={help} aria-label="操作说明">
      <div className="row"><h2>座舱操作</h2><button className="tool" aria-label="关闭" onClick={() => help.current?.close()}><X/></button></div>
      <dl className="readings">
        <dt>转头</dt><dd>右键拖动 / 空格加拖动</dd>
        <dt>俯身或后退</dt><dd>滚轮 / 双指滚动</dd>
        <dt>键盘视角</dt><dd>方向键、＋、－、Home</dd>
        <dt>主电源开关</dt><dd>点按 ALT 或 BAT</dd>
        <dt>钥匙</dt><dd>单击进档 / Shift 加单击退档</dd>
        <dt>起动档</dt><dd>BOTH 时按住钥匙，松开回位</dd>
        <dt>调光</dt><dd>上下拖动调光旋钮</dd>
      </dl>
      <p>这是 C172 左座局部样件。航电开关、灯光、电泵与钥匙演示机械档位。仪表为显示测试数据，仅供模拟学习。切换转速样例不会启动发动机。</p>
    </dialog>
  </div>
}

createRoot(document.getElementById('root')!).render(<App/>)
