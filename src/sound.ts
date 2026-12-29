import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { items } from './catalog'
import { hpa } from './altimeter'
import { comPair, navPair, readings, type Command, type Control, type Panel } from './panel'

type Positions = Panel['controls']

export function contact(before: Positions, after: Positions) {
  const changed = (Object.keys(after) as Control[]).filter(id => before[id] !== after[id])
  if (changed.length === 2 && changed.includes('Bat') && changed.includes('Alt')) return 'switch'
  if (changed.length !== 1) return
  const id = changed[0]
  if (id==='Key' && before.Key===4 && after.Key===3 ||
      id==='Standby' && before.Standby===-1 && after.Standby===0 ||
      (id==='PttL' || id==='PttR') && !after[id]) return 'spring'
  const { scale } = items[id]
  if (!scale) return 'switch'
  if (scale[2] >= 1) return 'knob'
}

// 只听已生效的输入。换频、按压同步和自动装入频率都不等于转动旋钮。
type Hit = {kind:'knob'|'switch'|'spring';count:number}
export function mechanical(before:Panel,after:Panel,input:Command):Hit|undefined {
  if (input.type==='COM' || input.type==='NAV' || input.type==='FMS') {
    const state=input.type==='COM'?'com':input.type==='NAV'?'nav':input.screen==='mfd'?'mfdPage':'nearest'
    if (before[state]===after[state]) return
    if (input.action==='outer' || input.action==='inner')
      return {kind:'knob',count:Math.abs(input.steps)}
    if (input.type!=='FMS') return {kind:'switch',count:1}
    return
  }
  if (input.type!=='SET' && (input.type!=='RELEASE' || input.cause)) return
  if (input.type==='SET' && (input.id==='COM' || input.id==='NAV')) {
    const pair=input.id==='COM'?comPair:navPair
    if (pair(before)[1]!==pair(after)[1]) return {kind:'knob',count:1}
    return
  }
  const kind=contact(before.controls,after.controls)
  if (!kind) return
  if (kind!=='knob' || input.type!=='SET') return {kind,count:1}
  const id=input.id, a=before.controls[id], b=after.controls[id]
  const delta=Math.abs(b-a)
  const count=id==='Heading' || id==='Course'?Math.min(delta,360-delta):
    id==='Baro' && after.altimeter.unit==='HPA'?Math.abs(hpa(a)-hpa(b)):
    id==='Altitude' && delta%1000===0?delta/1000:Math.round(delta/items[id].scale![2])
  return {kind,count}
}

export function soundState(p:Panel) {
  const {power,disconnectTone}=readings(p)
  // 电泵负载与 FFLOW 分开。钥匙松开立即断开起动机，转速由机型在下一拍更新。
  const pump=power.main && !!p.controls.FuelPump
  const starter=power.main && p.controls.Key===4
  const engine=p.engine==='running' ? .54+p.rpm/5400 : p.engine==='firing' ? .46 :
    p.engine==='coasting' && p.rpm ? .3 : 0
  return {frontFans:power.frontFans,mfdFan:power.mfdFan,pump,starter,engine,disconnectTone}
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
    let lastGain=0, lastSpeed=1
    return (gain: number, speed = 1) => {
      if (gain===lastGain && speed===lastSpeed) return
      lastGain=gain
      lastSpeed=speed
      source.playbackRate.setTargetAtTime(speed,ctx.currentTime,.04)
      level.gain.setTargetAtTime(gain,ctx.currentTime,gain ? .025 : .005)
    }
  }

  const tau = 2*Math.PI
  const { sin } = Math
  // 以 900 RPM 为合成基准，每转两次脉冲，微小的周期扰动减弱纯音感。
  const engine = loop((t,n) => {
    const a = tau*30*t + .06*sin(tau*3.5*t)
    return .092*sin(a) + .062*sin(2*a) + .039*sin(3*a) + .022*sin(5*a) + .015*sin(8*a) + (.15+.08*sin(a))*n
  })
  const starter = loop((t,n) => {
    const a = tau*7*t
    return (.7+.3*sin(a)) * (.07*sin(18*a+1.6*sin(a)) + .026*sin(35*a) + .15*n)
  })
  const pump = loop((t,n) => .018*sin(tau*286*t+.35*sin(tau*9*t)) + .034*n)
  const disconnect = loop(t => .12*sin(tau*880*t))
  const frontFans = loop((t,n) => .04*n + .005*sin(tau*144*t))
  const mfdFan = loop((t,n) => .033*n + .004*sin(tau*190*t))
  const sounds = {
    switch:sample(.032,(t,n) => (.15*sin(tau*750*t) + .07*sin(tau*2120*t) + .17*n)*Math.exp(-t*215)),
    knob:sample(.014,(t,n) => (.077*sin(tau*1850*t) + .16*n)*Math.exp(-t*420)),
    spring:sample(.068,(t,n) => (.1*sin(tau*(1470-8100*t)*t) + .13*n)*Math.exp(-t*92) +
      (t<.023?0:.095*sin(tau*620*(t-.023))*Math.exp(-240*(t-.023))))
  }
  const pending=new Set<AudioBufferSourceNode>()
  let nextTick=0
  let active=false
  let gain=0
  function mix() {
    if (!active) return
    const quiet=window.speechSynthesis?.speaking || [...document.querySelectorAll('audio')].some(a=>!a.paused)
    const volume=quiet ? .22 : 1
    if (volume===gain) return
    gain=volume
    master.gain.setTargetAtTime(gain,ctx.currentTime,.012)
  }
  function tap(kind:keyof typeof sounds,count=1) {
    if (!active || ctx.state!=='running') return
    // 快拖时只排入近处的刻度，松手后不积压一串迟来的声音。
    const now=ctx.currentTime
    for (let i=0; i<count; i++) {
      const at=kind==='knob'?Math.max(now,nextTick):now
      if (at>now+.1) break
      if (kind==='knob') nextTick=at+.018
      const source=ctx.createBufferSource()
      source.buffer=sounds[kind]
      source.connect(master)
      pending.add(source)
      source.onended=()=>pending.delete(source)
      source.start(at)
    }
  }
  function strike(before:Panel,after:Panel,input:Command) {
    const hit=mechanical(before,after,input)
    if (hit) tap(hit.kind,hit.count)
  }
  function mute() {
    if (!active) return
    active=false
    gain=nextTick=0
    for (const source of pending) source.stop()
    pending.clear()
    master.gain.setTargetAtTime(0,ctx.currentTime,.004)
    disconnect(0)
    pump(0)
    frontFans(0)
    mfdFan(0)
    starter(0)
    engine(0)
  }
  function update(p:Panel,paused:boolean) {
    if (paused || document.hidden) return mute()
    if (!active) {
      active=true
      mix()
    }
    // 回放只重现持续声。相邻帧的数值变化也可能来自同步或换频。
    const state=soundState(p)
    disconnect(Number(state.disconnectTone))
    pump(Number(state.pump))
    frontFans(Number(state.frontFans))
    mfdFan(Number(state.mfdFan))
    starter(Number(state.starter),Math.min(1,Math.max(.45,p.rpm/210)))
    engine(state.engine,state.engine?p.rpm/900:1)
  }
  function close() {
    mute()
    window.setTimeout(()=>ctx.close(),45)
  }
  return {update,mix,strike,close}
}

export function useSound(p:Panel,paused:boolean,enabled=false) {
  const sound=useRef<ReturnType<typeof synth>>(undefined)
  const foreground=useRef(false)
  const [available,setAvailable]=useState(typeof AudioContext!=='undefined')
  const strike=useCallback((before:Panel,after:Panel,input:Command)=>{
    sound.current?.strike(before,after,input)
  },[])
  const refresh=useEffectEvent(()=>sound.current?.update(p,paused || !foreground.current))
  useEffect(()=>refresh(),[p,paused])
  useEffect(()=>{
    if (!enabled || !available) return
    let cancelled=false, timer:number|undefined
    function blur() {
      foreground.current=false
      refresh()
    }
    function focus() {
      foreground.current=document.hasFocus()
      refresh()
    }
    function remove() {
      window.removeEventListener('pointerdown',enable)
      window.removeEventListener('keydown',enable)
    }
    function enable() {
      remove()
      let ctx: AudioContext | undefined
      try {
        ctx=new AudioContext()
        void ctx.resume().catch(()=>{if (!cancelled) setAvailable(false)})
        sound.current=synth(ctx)
      } catch {
        void ctx?.close()
        return setAvailable(false)
      }
      focus()
      window.addEventListener('blur',blur)
      window.addEventListener('focus',focus)
      document.addEventListener('visibilitychange',refresh)
      timer=window.setInterval(sound.current.mix,120)
    }
    // 重载后等到本人首次操作再启用已保存的声音偏好。
    if (navigator.userActivation?.isActive) enable()
    else {
      window.addEventListener('pointerdown',enable)
      window.addEventListener('keydown',enable)
    }
    return ()=>{
      cancelled=true
      remove()
      window.clearInterval(timer)
      window.removeEventListener('blur',blur)
      window.removeEventListener('focus',focus)
      document.removeEventListener('visibilitychange',refresh)
      sound.current?.close()
      sound.current=undefined
    }
  },[enabled,available])
  return {enabled:enabled && available,available,strike}
}
