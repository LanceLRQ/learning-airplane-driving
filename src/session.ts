import { useMachine } from '@xstate/react'
import { useEffect, useMemo, useState } from 'react'
import type { ActorRefFrom } from 'xstate'
import { constrain, panel, type Command, type Panel, type Start } from './panel'

type Input = Extract<Command,{type:'SET'|'RELEASE'}>

// 只记录玩家输入和它在模拟时钟上的位置。回放复用同一状态机，不记录屏幕或摄像机。
export function recorder(actor: ActorRefFrom<typeof panel>) {
  const state = () => actor.getSnapshot().context
  let start: Start = 'powered'
  const tape: {at:number; input:Input}[] = []
  let clock = 0, end = 0, next = 0
  let saved: {state:Panel; time:number} | undefined
  let idle = true

  function reset(input:Start) {
    start = input
    saved = undefined
    tape.length = 0
    end = clock = 0
    idle = true
    actor.send({type:'RESET',input})
  }

  function apply(input:Input) {
    idle = false
    actor.send(input)
  }
  function send(input:Command) {
    if (saved) return
    const c = state().controls
    if (input.type === 'SET') {
      if (constrain(input.id,input.value) === c[input.id]) return
    } else if (input.type === 'RELEASE') {
      if (c.Key !== 4 && c.Standby !== -1 && !c.Roll && !c.Pitch && !c.Rudder && !c.BrakeL && !c.BrakeR) return
    } else return
    tape.push({at:clock,input})
    end = clock
    apply(input)
  }

  function playInputs() {
    while (next < tape.length && tape[next].at <= clock) apply(tape[next++].input)
  }
  function replay() {
    if (!tape.length || saved) return
    release()
    saved = {state:state(),time:clock}
    clock = next = 0
    actor.send({type:'RESET',input:start})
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
    if (!tape.length) return
    for (let i=0; i<ticks; i++) {
      clock++
      if (!idle) {
        const before = state()
        actor.send({type:'TICK',ticks:1})
        const after = state()
        idle = Object.keys(before).every(k => before[k as keyof Panel] === after[k as keyof Panel])
        if (!saved) end = clock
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
  const release = () => send({type:'RELEASE'})
  return { reset,send,step,replay,stop,release,playing:()=>!!saved,recorded:()=>tape.length>0,duration:()=>end }
}

export function useAircraft() {
  const [state, , actor] = useMachine(panel,{input:'powered'})
  const session = useMemo(() => recorder(actor),[actor])
  const [paused,setPaused] = useState(false)
  const [playing,setPlaying] = useState(false)
  const [start,setStart] = useState<Start>('powered')
  useEffect(() => {
    function pause() {
      if (!document.hidden) return
      session.stop()
      session.release()
      setPlaying(false)
      if (session.recorded()) setPaused(true)
    }
    document.addEventListener('visibilitychange',pause)
    window.addEventListener('blur',session.release)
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
      document.removeEventListener('visibilitychange',pause)
      window.removeEventListener('blur',session.release)
    }
  },[paused,session])
  return {
    p:state.context,start,playing,paused,send:session.send,
    recorded: session.recorded(),
    resume: () => setPaused(false),
    replay() {
      if (playing) session.stop()
      else session.replay()
      setPlaying(session.playing())
    },
    reset(input:Start) {
      session.reset(input)
      setStart(input)
      setPaused(false)
      setPlaying(false)
    }
  }
}
