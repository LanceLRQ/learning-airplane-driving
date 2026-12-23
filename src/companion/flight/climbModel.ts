type Scenario='起初前推'|'起初后拉'
type TrimState={scenario:Scenario;wheel:number;released:boolean;feedback:string}
type Input=Scenario|'向前转'|'向后转'|'模拟松手'|'重新稳住'|'复位'

export const initialTrim:TrimState={
  scenario:'起初前推',wheel:0,released:false,
  feedback:'已用驾驶盘和油门稳住平飞。先模拟松手看趋势，再稳住试转配平轮，怎样能让手更省力？'
}

// 正数表示向前转轮或向前推盘。格数只用于图解，不对应游戏的行程或按键次数。
export const wheelLimit=3

export function trimView({scenario,wheel,released}:TrimState) {
  const required=(scenario==='起初前推'?2:-2)-wheel
  const effort=released?0:required
  const drift=released?required:0
  const force=released?'已松手':!effort?'无需用力':
    (Math.abs(effort)===1?'轻轻':Math.abs(effort)===2?'持续':'用力')+(effort>0?'前推':'后拉')
  return {
    effort,force,drift,required,
    trim:wheel>0?'偏前':wheel<0?'偏后':'在起点',
    pitch:drift>0?'上仰':drift<0?'下俯':'稳定',
    speed:drift>0?'下降':drift<0?'增加':'稳定',
    height:drift>0?'上升':drift<0?'下降':'稳定',
    vsi:drift>0?'为正':drift<0?'为负':'近零'
  }
}

export function trimInput(state:TrimState,input:Input):TrimState {
  if (input==='复位') return initialTrim
  if (input==='起初前推'||input==='起初后拉') return {...initialTrim,scenario:input}
  const {required}=trimView(state)
  if (input==='模拟松手') {
    const released={...state,released:true}
    const trend=trimView(released)
    return {...released,feedback:required?
      `松手后机头${trend.pitch}，随后空速${trend.speed}、高度${trend.height}。先用驾驶盘重新稳住，再调配平。`:
      '这次松手后姿态暂时稳定。配平不能锁住高度，动力或空速改变后还要再检查。'}
  }
  if (input==='重新稳住') return {...state,released:false,feedback:required?
    `已重新稳住。还要${required>0?'前推':'后拉'}驾驶盘，试着小量转轮，看看手上的力怎么变。`:
    '已重新握盘，无需持续用力。换个起始条件再试试。'}
  const step=input==='向前转'?1:-1
  const wheel=state.wheel+step
  if (state.released||Math.abs(wheel)>wheelLimit) return state
  const force=required>0?'向前推':'向后拉'
  const feedback=!required?'转过头了。现在反而要朝另一边用力，往回转一点。':
    required===step?'无需持续用力。模拟松手，看看机头和空速能否保持稳定。':
    required*step<0?`更费力了。继续${force}驾驶盘稳住姿态，试着反向转配平轮。`:
    `${force}的力减轻了。稳住姿态，再沿这个方向转一点。`
  return {...state,wheel,feedback}
}
