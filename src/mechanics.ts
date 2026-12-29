type Track={
  value:number; target:number; apply:(value:number)=>void
  from:number; to:number; elapsed:number; duration:number; peak?:number
}
export type Move=(key:string,target:number,apply:Track['apply'],duration?:number,peak?:number,period?:number)=>void
export const immediate:Move=(_key,target,apply)=>apply(target)

const ease=(t:number)=>t*t*(3-2*t)

// 每个自由度只保留一段行程。目标来自机型快照，重定向从最后绘制的位置开始。
export function mechanics(wake?:()=>void) {
  const tracks=new Map<string,Track>()
  const moving=new Set<Track>()
  let snap=true,initial=true,previous:number|undefined,walk=false
  function frame(ms:number,reduced=false) {
    for(const track of moving) {
      const {from,to,peak,duration}=track
      const t=reduced?1:Math.min(1,(track.elapsed+=ms)/duration)
      // 瞬时按钮先触底，短暂停留再弹至锁止深度。
      track.value=t===1?to:peak===undefined?from+(to-from)*ease(t):
        t<.35?from+(peak-from)*ease(t/.35):t<.45?peak:peak+(to-peak)*ease((t-.45)/.55)
      track.apply(track.value)
      if(t===1) moving.delete(track)
    }
    return moving.size>0
  }
  // 暂停和回放不传步号，重置传 0。撤销或离开回放时直接采用新快照。
  function begin(step?:number,reduced=false,demonstration=false) {
    snap=reduced||walk!==demonstration||step===undefined||previous===undefined||step<previous
    initial=step===0
    walk=demonstration
    previous=step
    if(snap) frame(0,true)
  }
  const move:Move=(key,target,apply,duration=115,peak,period)=>{
    let track=tracks.get(key)
    // 尚未录入有效操作时，仍允许未受电的实体按键回弹。
    const direct=snap||initial&&peak===undefined
    if(!track) {
      track={value:0,target:0,apply,from:0,to:0,elapsed:0,duration}
      tracks.set(key,track)
    } else if(!direct && track.target===target && peak===undefined) return
    // 环形刻度跨零时只走相邻刻度。连续多次输入依据上次目标累计。
    const turns=period&&!direct?Math.round((track.to-target)/period):0
    track.target=target
    track.to=target+turns*(period??0)
    if(direct || track.to===track.value && peak===undefined) {
      moving.delete(track)
      track.value=track.to
      apply(track.value)
      return
    }
    track.from=track.value
    track.apply=apply
    track.elapsed=0
    track.duration=duration
    track.peak=peak
    moving.add(track)
    wake?.()
  }
  return {move,begin,frame,active:()=>moving.size>0}
}
