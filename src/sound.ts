import { useEffect, useState } from 'react'
import { items } from './catalog'
import { readings, type Control, type Panel } from './panel'

type Positions = Panel['controls']

export function contact(before: Positions, after: Positions) {
  const changed = (Object.keys(after) as Control[]).filter(id => before[id] !== after[id])
  if (changed.length === 2 && changed.includes('Bat') && changed.includes('Alt')) return 'switch'
  if (changed.length !== 1) return
  const { scale } = items[changed[0]]
  if (!scale) return 'switch'
  if (scale[2] >= 1) return 'knob'
}

function synth(ctx: AudioContext) {
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)

  // 只在开启声音时合成。噪声经低通后在循环两端收至零，避免接缝。
  function sample(seconds: number, wave: (t: number, noise: number) => number) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate*seconds), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let noise = 0
    for (let i=0; i<data.length; i++) {
      const t = i/ctx.sampleRate
      noise += .16 * (Math.random()*2-1-noise)
      data[i] = wave(t,noise * Math.min(1,t*500,(seconds-t)*500))
    }
    return buffer
  }
  function loop(wave: (t: number, noise: number) => number) {
    const source = ctx.createBufferSource()
    source.buffer = sample(2,wave)
    source.loop = true
    const level = ctx.createGain()
    level.gain.value = 0
    source.connect(level).connect(master)
    source.start()
    return (gain: number, speed = 1) => {
      source.playbackRate.setTargetAtTime(speed,ctx.currentTime,.04)
      level.gain.setTargetAtTime(gain,ctx.currentTime,gain ? .025 : .005)
    }
  }

  const tau = 2*Math.PI
  const { sin } = Math
  // 以 900 RPM 为合成基准，每转两次脉冲，微小的周期扰动减弱纯音感。
  const engine = loop((t,n) => {
    const a = tau*30*t + .06*sin(tau*3.5*t)
    return .092*sin(a) + .062*sin(2*a) + .039*sin(3*a) + .018*sin(4.5*a) + (.15+.08*sin(a))*n
  })
  const starter = loop((t,n) => {
    const a = tau*7*t
    return (.7+.3*sin(a)) * (.07*sin(18*a+1.6*sin(a)) + .026*sin(35*a) + .15*n)
  })
  const pump = loop((t,n) => .018*sin(tau*286*t+.35*sin(tau*9*t)) + .034*n)
  const disconnect = loop(t => .12*sin(tau*880*t))
  const click = sample(.032,(t,n) =>
    (.16*sin(tau*750*t) + .07*sin(tau*2120*t) + .19*n) * Math.exp(-t*215))
  let previous: Positions | undefined
  let last = -1

  function mute() {
    previous = undefined
    master.gain.setTargetAtTime(0,ctx.currentTime,.004)
  }
  function update(p: Panel, paused: boolean) {
    if (paused || document.hidden) return mute()
    const c = p.controls
    if (!previous) master.gain.setTargetAtTime(1,ctx.currentTime,.01)
    const sound = previous && previous !== c && contact(previous,c)
    previous = c
    if (sound && ctx.currentTime-last >= .032) {
      last = ctx.currentTime
      const tap = ctx.createBufferSource()
      const level = ctx.createGain()
      tap.buffer = click
      tap.playbackRate.value = sound === 'knob' ? 1.7 : 1
      level.gain.value = sound === 'knob' ? .32 : .8
      tap.connect(level).connect(master)
      tap.start()
    }
    disconnect(readings(p).disconnectTone ? 1 : 0)
    pump(c.Bat && c.FuelPump && c.FuelShutoff)
    starter(p.engine === 'cranking' ? 1 : 0, Math.min(1,p.rpm/210))
    const firing = p.engine === 'running' || p.engine === 'firing'
    engine(firing ? .54+p.rpm/5400 : p.rpm ? .19 : 0, p.rpm/900)
  }
  function hide() {
    if (document.hidden) mute()
  }
  function close() {
    mute()
    window.setTimeout(() => ctx.close(),45)
  }
  return { update, hide, close }
}

export function useSound(p: Panel, paused: boolean, enabled=false) {
  const [sound,setSound] = useState<ReturnType<typeof synth>>()
  const [available,setAvailable] = useState(typeof AudioContext !== 'undefined')
  useEffect(() => {
    if (!sound) return
    document.addEventListener('visibilitychange',sound.hide)
    return () => {
      document.removeEventListener('visibilitychange',sound.hide)
      sound.close()
    }
  },[sound])
  useEffect(() => sound?.update(p,paused || !enabled),[sound,p,paused,enabled])

  function enable() {
    let ctx: AudioContext | undefined
    try {
      ctx = new AudioContext()
      const next = synth(ctx)
      void ctx.resume().catch(() => {
        setSound(undefined)
        setAvailable(false)
      })
      setSound(next)
    } catch {
      void ctx?.close()
      setAvailable(false)
    }
  }
  useEffect(()=>{
    if (!enabled || !available) return setSound(undefined)
    if (sound) return
    // 重载后等到本人首次操作再启用已保存的声音偏好。
    if (navigator.userActivation?.isActive) return enable()
    window.addEventListener('pointerdown',enable,{once:true})
    window.addEventListener('keydown',enable,{once:true})
    return ()=>{
      window.removeEventListener('pointerdown',enable)
      window.removeEventListener('keydown',enable)
    }
  },[enabled,available,sound])
  return { enabled:enabled && available, available }
}
