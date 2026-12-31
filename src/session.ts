import { useMachine } from '@xstate/react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import type { ActorRefFrom } from 'xstate'
import { constrain, panel, type Command, type Panel, type Start } from './panel'

export type Input = Exclude<Command,{type:'RESET'|'TICK'|'RESTORE'}>
type Observer = (at:number, before:Panel, after:Panel, input?:Input)=>void

// 按模拟时钟记录输入和中断回位。回放复用同一状态机，不记录屏幕或摄像机。
export function recorder(actor: ActorRefFrom<typeof panel>) {
  const state = () => actor.getSnapshot().context
  let origin = state()
  let observer: Observer | undefined
  let frozen = false
  const tape: {at:number; input:Input}[] = []
  let clock = 0, end = 0, next = 0
  let saved: {state:Panel; time:number} | undefined
  let idle = true
  let autonomous = false

  function reset(input:Start,checkpoint?:Panel) {
    observer = undefined
    frozen = false
    saved = undefined
    tape.length = 0
    end = clock = 0
    // 个人存档可能仍有活动机构。固定练习也可能从自检中途开始。
    autonomous = input === 'mfd-boot'
    idle = !checkpoint && !autonomous
    if (checkpoint) actor.send({type:'RESTORE',state:checkpoint})
    else actor.send({type:'RESET',input})
    origin = state()
  }

  function apply(input:Input) {
    idle = false
    actor.send(input)
  }
  function send(input:Command) {
    if (saved || frozen) return
    const before = state()
    const c = before.controls
    if (input.type === 'SET') {
      if (!['COM','COMVolume','NAV','NAVVolume'].includes(input.id) && constrain(input.id,input.value) === c[input.id]) return
    } else if (input.type === 'RELEASE') {
      if (input.id && !c[input.id]) return
      if (!c.PttL && !c.PttR && c.Key !== 4 && c.Standby !== -1 && !c.Roll && !c.Pitch && !c.Rudder && !c.BrakeL && !c.BrakeR) return
    } else if (input.type==='RESET' || input.type==='RESTORE' || input.type==='TICK') return
    actor.send(input)
    if (before.afcs===state().afcs && before.proc===state().proc && before.plan===state().plan && before.direct===state().direct && before.eis===state().eis && before.navSource===state().navSource && before.altimeter===state().altimeter && before.controls===state().controls && before.com===state().com && before.nav===state().nav && before.xpdr===state().xpdr && before.nearest===state().nearest && before.mfdPage===state().mfdPage) return
    idle=false
    tape.push({at:clock,input})
    end = clock
    observer?.(clock,before,state(),input)
  }

  function playInputs() {
    while (next < tape.length && tape[next].at <= clock) apply(tape[next++].input)
  }
  function replay() {
    if (!recorded() || saved) return
    release()
    saved = {state:state(),time:clock}
    clock = next = 0
    idle = false
    actor.send({type:'RESTORE',state:origin})
    playInputs()
    if (!end) finish()
  }
  function finish() {
    clock = saved!.time
    saved = undefined
  }
  function stop() {
    if (!saved) return
    const previous = saved.state
    finish()
    idle = false
    actor.send({type:'RESTORE',state:previous})
  }
  function step(ticks:number) {
    if (frozen && !saved) return
    if (!tape.length && idle && !saved) {
      if (observer) clock += ticks
      return
    }
    for (let i=0; i<ticks; i++) {
      clock++
      if (!idle) {
        const before = state()
        actor.send({type:'TICK',ticks:1})
        const after = state()
        idle = Object.keys(before).every(k => before[k as keyof Panel] === after[k as keyof Panel])
        if (!saved) {
          end = clock
          if (!idle) observer?.(clock,before,after)
        }
      }
      if (saved) {
        playInputs()
        if (clock >= end) {
          finish()
          break
        }
      }
    }
  }
  const recorded = () => tape.length>0 || autonomous && end>0
  const release = () => send({type:'RELEASE'})
  return {
    state,reset,send,step,replay,stop,release,playing:()=>!!saved,recorded,duration:()=>end,
    listen(fn:Observer) { observer=fn },
    active:()=>!!saved || !frozen && (!!observer || !idle || recorded()),
    // 切到其他窗口时保留训练时机，自由观察只在按住点火或测试档时暂停。
    pauseOnBlur:()=>!frozen && (!!observer || !saved && (state().controls.Key===4 || state().controls.Standby===-1)),
    freeze() { release(); frozen=true },
    frozen:()=>frozen, elapsed:()=>clock
  }
}

export function useAircraft(interrupted:boolean) {
  const [state, , actor] = useMachine(panel,{input:'powered'})
  const session = useMemo(() => recorder(actor),[actor])
  const [userPaused,setPaused] = useState(false)
  const paused=userPaused || interrupted
  const [playing,setPlaying] = useState(false)
  const [start,setStart] = useState<Start>('powered')
  const stopPlayback = useCallback(()=>{
    session.stop()
    session.send({type:'RELEASE',cause:'interruption'})
    setPlaying(false)
  },[session])
  useLayoutEffect(()=>{if(interrupted) stopPlayback()},[interrupted,stopPlayback])
  const pause = useCallback(()=>{
    stopPlayback()
    setPaused(true)
  },[stopPlayback])
  useEffect(() => {
    function blur(event:FocusEvent) {
      // 切窗时控件可能先失焦，须在它自动回位前读取档位。页内 Tab 只取消操纵。
      if (event.target!==window && document.hasFocus()) return
      if (session.pauseOnBlur()) pause()
      else stopPlayback()
    }
    function visibility() {
      last = performance.now()
      if (document.hidden && session.active()) pause()
    }
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('blur',blur,true)
    let last = performance.now()
    const timer = window.setInterval(() => {
      if (paused || document.hidden) return
      const ticks = Math.floor((performance.now()-last)/100)
      last += ticks*100
      session.step(ticks)
      if (!session.playing()) setPlaying(false)
    },50)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('blur',blur,true)
    }
  },[pause,paused,session,stopPlayback])
  return {
    p:state.context,start,playing,paused,pause,send:session.send,session,
    recorded: session.recorded(),
    resume: () => setPaused(false),
    replay() {
      if (playing) session.stop()
      else session.replay()
      setPlaying(session.playing())
    },
    reset(input:Start,checkpoint?:Panel) {
      session.reset(input,checkpoint)
      setStart(input)
      setPaused(false)
      setPlaying(false)
    }
  }
}
