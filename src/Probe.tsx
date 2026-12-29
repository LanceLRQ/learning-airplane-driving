import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { lightNames, qualityNames, useCockpitDisplay, type Display } from './CockpitDisplay'

// 系统休眠时有些设备的高精度时钟会暂停，另用墙钟核对停顿。
export const interrupted = (elapsed: number, wall: number) =>
  elapsed >= 2000 || Math.abs(wall - elapsed) >= 2000

export function summarize(values: number[]) {
  const ordered = [...values].sort((a, b) => a - b)
  const ms = values.reduce((a, b) => a + b, 0)
  return {
    samples: values.length, ms, fps: 1000 * values.length / ms,
    p95: ordered[Math.ceil(values.length * .95) - 1],
    max: ordered[ordered.length - 1]
  }
}

export type Measurement = ReturnType<typeof summarize> & Display & {
  width: number
  height: number
  calls: number
  triangles: number
  textures: number
}

export function Result({ value }: { value: Measurement }) {
  return <dl className="readings" data-p95={value.p95} data-duration={value.ms}>
    <dt>{lightNames[value.light]} · {qualityNames[value.quality]} · 绘制缓冲区</dt><dd>{value.width} × {value.height}</dd>
    <dt>平均帧率</dt><dd>{value.fps.toFixed(1)} fps</dd>
    <dt>帧间隔 P95</dt><dd>{value.p95.toFixed(2)} ms</dd>
    <dt>最长帧</dt><dd>{value.max.toFixed(2)} ms</dd>
    <dt>样本数</dt><dd>{value.samples.toLocaleString()}</dd>
    <dt>绘制调用 / 纹理数</dt><dd>{value.calls} / {value.textures}</dd>
    <dt>三角面数</dt><dd>{value.triangles.toLocaleString()}</dd>
  </dl>
}

type Props = { done: (report: Measurement | string) => void }

export function Probe({ done }: Props) {
  const {light,quality} = useCockpitDisplay()
  const renderer = useThree(s => s.gl)
  const canvas = renderer.domElement
  // 反射包含第二次场景绘制，按画面帧统计所有通道。
  useEffect(() => {
    renderer.info.autoReset = false
    return () => {
      renderer.info.autoReset = true
      renderer.info.reset()
    }
  },[renderer])
  const run = useRef({
    last: 0, wall: 0, start: 0, stopped: false, frames: [] as number[],
    width: canvas.width, height: canvas.height, light, quality
  })

  useEffect(() => {
    function cancel() {
      if (run.current.stopped) return
      run.current.stopped = true
      done('页面被隐藏或图形上下文丢失，本轮已取消。')
    }
    function checkVisibility() { if (document.hidden) cancel() }
    checkVisibility()
    document.addEventListener('visibilitychange', checkVisibility)
    canvas.addEventListener('webglcontextlost', cancel)
    return () => {
      document.removeEventListener('visibilitychange', checkVisibility)
      canvas.removeEventListener('webglcontextlost', cancel)
    }
  }, [canvas, done])

  useFrame(({ gl }) => {
    const s = run.current
    if (s.stopped) return
    const { calls, triangles } = gl.info.render
    gl.info.reset()
    const now = performance.now()
    if (s.width !== canvas.width || s.height !== canvas.height || light !== s.light || quality !== s.quality) {
      s.stopped = true
      done(quality !== s.quality ? '画质已改变，请重新测量。' : '分辨率或光照已改变，请重新测量。')
      return
    }
    const wall = Date.now()
    if (!s.start) {
      s.start = s.last = now
      s.wall = wall
      return
    }
    if (interrupted(now - s.last, wall - s.wall)) {
      s.stopped = true
      done('测量中断超过两秒，请保持设备唤醒并重新测量。')
      return
    }
    s.wall = wall
    s.frames.push(now - s.last)
    s.last = now
    if (now - s.start < 60_000) return
    s.stopped = true
    done({
      ...summarize(s.frames), width: s.width, height: s.height, light, quality,
      calls, triangles, textures: gl.info.memory.textures
    })
  })
  return null
}
