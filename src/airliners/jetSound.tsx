import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useThree } from '@react-three/fiber'
import { type Object3D, Vector3 } from 'three'
import { Volume2, VolumeX } from 'lucide-react'
import { useCockpitDisplay } from '../CockpitDisplay'

type Mix={apu:number;bleed?:boolean;packs?:boolean[];left?:number;right?:number}
type Contact=(node:string)=>'key'|'knob'|'guard'|'down'|'back'|'spring'
type Seat={camera:Object3D;meshes:Record<string,Object3D>;contact:Contact}
export type Play=(node:string,action?:'down'|'back'|'spring'|'knob')=>void

// 取按下瞬间从眼点到控件的真实方向，不用屏幕横坐标或预设视角。
export function contactPan(camera:Object3D,part:Object3D) {
  return .42*camera.worldToLocal(part.getWorldPosition(new Vector3())).normalize().x
}

function synth(ctx:AudioContext) {
  const {sin,exp}=Math,tau=2*Math.PI
  function sample(seconds:number,wave:(t:number,n:number)=>number) {
    const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate)
    const data=buffer.getChannelData(0)
    let noise=0
    for(let j=0;j<data.length;j++) {
      const t=j/ctx.sampleRate
      noise+=.22*(Math.random()*2-1-noise)
      data[j]=wave(t,noise*Math.min(1,t*800,(seconds-t)*800))
    }
    return buffer
  }
  const key=sample(.062,(t,n)=>(.19*sin(t*4050)+.27*n)*(exp(-t*244)+.42*exp(-Math.abs(t-.029)*354)))
  const knob=sample(.014,(t,n)=>(.19*sin(tau*1850*t)+.27*n)*exp(-t*420))
  const guard=sample(.15,(t,n)=>(.12*sin(t*1680)+.21*n)*(exp(-t*55)+.76*exp(-Math.abs(t-.084)*122)))
  const down=sample(.078,(t,n)=>(.19*sin(t*3270)+.34*n)*exp(-t*152))
  const back=sample(.048,(t,n)=>(.12*sin(t*7190)+.23*n)*exp(-t*195))
  const apu=sample(1,(t,n)=>.009*sin(tau*256*t+.27*sin(tau*8*t))+.038*n)
  const hiss=sample(1,(_,n)=>.043*n)
  const fan=sample(1,(t,n)=>.005*sin(tau*144*t)+.027*n)
  const engine=sample(1,(t,n)=>.019*sin(tau*87*t)+.008*sin(tau*345*t)+.049*n)
  const loops=new Map<string,{node:AudioBufferSourceNode;level:GainNode;speed:number}>()
  const taps=new Set<AudioBufferSourceNode>()
  let seat:Seat|undefined

  function source(buffer:AudioBuffer,balance:number,output:AudioNode=ctx.destination) {
    const node=ctx.createBufferSource()
    node.buffer=buffer
    if(ctx.createStereoPanner && ctx.destination.maxChannelCount!==1) {
      const stereo=ctx.createStereoPanner()
      stereo.pan.value=balance
      node.connect(stereo).connect(output)
    } else node.connect(output)
    return node
  }
  function listen(view:Seat) {
    seat=view
    return ()=>{
      seat=undefined
      for(const {node} of loops.values()) node.stop()
      for(const node of taps) node.stop()
      loops.clear()
      taps.clear()
    }
  }
  let last='',time=-1
  const play:Play=(id,action)=>{
    if(!seat||ctx.state!=='running'||document.hidden||!document.hasFocus()) return
    const sound=action??seat.contact(id)
    // 拖旋钮时一个指针事件可跨很多格，合到同一个触点声，避免同相叠加。
    const contact=sound+':'+id
    if((sound==='key'||sound==='knob') && last===contact && ctx.currentTime===time) return
    // 瞬拨在同一音频帧内松手也要听到回中，长按超过回程时间则立即响。
    const delay=action==='back' && last==='down:'+id?Math.max(0,time+.16-ctx.currentTime):0
    last=contact
    time=ctx.currentTime
    const part=seat.meshes[id]
    const position=part?contactPan(seat.camera,part):0
    function tap(buffer:AudioBuffer,delay=0) {
      const node=source(buffer,position)
      taps.add(node)
      node.onended=()=>taps.delete(node)
      node.start(ctx.currentTime+delay)
    }
    if(sound==='spring') {tap(down);tap(back,.16)}
    else tap({key,knob,down,guard,back}[sound],delay)
  }
  function loop(id:string,buffer:AudioBuffer,speed=0,balance=0) {
    const current=loops.get(id)
    if(current) {
      if(current.speed===speed) return
      if(speed) {
        current.speed=speed
        current.node.playbackRate.setTargetAtTime(speed,ctx.currentTime,.095)
      } else {
        current.level.gain.setTargetAtTime(0,ctx.currentTime,.006)
        current.node.stop(ctx.currentTime+.036)
        loops.delete(id)
      }
    } else if(speed) {
      const level=ctx.createGain()
      level.gain.value=0
      level.gain.setTargetAtTime(1,ctx.currentTime,.025)
      level.connect(ctx.destination)
      const node=source(buffer,balance,level)
      node.loop=true
      node.playbackRate.value=speed
      node.start()
      loops.set(id,{node,level,speed})
    }
  }
  function sync(mix:Mix) {
    loop('apu',apu,mix.apu)
    loop('bleed',hiss,Number(!!mix.bleed))
    loop('pack1',fan,mix.packs?.[0]?1:0,-.15)
    loop('pack2',fan,mix.packs?.[1]?.97:0,.15)
    loop('left',engine,mix.left,-.3)
    loop('right',engine,mix.right && mix.right*1.014,.3)
  }
  return {ctx,play,listen,sync}
}

function useDevice() {
  const {interrupted}=useCockpitDisplay()
  const [available,setAvailable]=useState(typeof AudioContext!=='undefined')
  const [sound,setSound]=useState<ReturnType<typeof synth>>()
  const [foreground,setForeground]=useState(true)
  const output=useRef<AudioContext>(undefined)
  function close() {
    void output.current?.close()
    output.current=undefined
  }
  useLayoutEffect(()=>close,[])
  useLayoutEffect(()=>{
    if(!sound) return
    const blur=()=>setForeground(false)
    const focus=()=>setForeground(!document.hidden && document.hasFocus() && sound.ctx.state==='running')
    focus()
    window.addEventListener('blur',blur)
    window.addEventListener('focus',focus)
    document.addEventListener('visibilitychange',focus)
    sound.ctx.addEventListener('statechange',focus)
    return ()=>{
      window.removeEventListener('blur',blur)
      window.removeEventListener('focus',focus)
      document.removeEventListener('visibilitychange',focus)
      sound.ctx.removeEventListener('statechange',focus)
    }
  },[sound])
  async function toggle() {
    if(output.current) {
      close()
      setSound(undefined)
      return
    }
    let ctx:AudioContext|undefined
    try {
      output.current=ctx=new AudioContext()
      await ctx.resume()
      if(output.current===ctx) setSound(synth(ctx))
    } catch {
      if(output.current!==ctx) return
      close()
      setAvailable(false)
    }
  }
  const device=foreground&&!interrupted?sound:undefined
  const play:Play=(node,action)=>device?.play(node,action)
  const button=<button className="tool" aria-label="声音" aria-pressed={!!sound} disabled={!available}
    title={!available?'声音不可用，可继续看灯窗和仪表':sound?'静音 · 教学示意':'开启声音 · 教学示意'} onClick={toggle}>
    {sound?<Volume2/>:<VolumeX/>}
  </button>
  return {device,button,play,radio:device?.ctx}
}

const Channel=createContext<ReturnType<typeof useDevice>|undefined>(undefined)

export function JetSound({children}:{children:ReactNode}) {
  const controls=useDevice()
  return <Channel value={controls}>{children}</Channel>
}

export const useJetSound=()=>useContext(Channel)!

// 和机构共用当前画面是否可操作的标记。查卡、回放和暂停时拆下声源，恢复只读本帧。
export function useJetMix(step:number|undefined,meshes:Seat['meshes'],contact:Contact,mix:Mix) {
  const {camera}=useThree()
  const channel=useContext(Channel)
  const device=step===undefined?undefined:channel?.device
  useLayoutEffect(()=>device?.listen({camera,meshes,contact}),[device,camera,meshes,contact])
  useLayoutEffect(()=>device?.sync(mix),[device,mix])
}
