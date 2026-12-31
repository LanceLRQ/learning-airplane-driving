import { groundPath, groundPoint } from './groundPrinciple'
import { operateSystems, initialSystems, systemLabels, type Step, type Systems } from './systems'
import { systemReading } from './systemsLesson'

export const sourcePoints=['source-1','transfer-1','source-2','transfer-2','apu-off-bus','pfd'] as const
export const sourceLevers=['apu-gen-1','apu-gen-2','gen-1','gen-2','grd-pwr'] as const
type Point=typeof sourcePoints[number]|'ground-available'
type Reading=Partial<Record<Point,string>>
export type SourceRound={state:Systems;before:Reading;after:Reading;history:string[]}

export function sourceLever(id:string):id is typeof sourceLevers[number] {
  return sourceLevers.some(key=>key===id)
}

export function initialSource():SourceRound {
  return {state:operateSystems(initialSystems('generator'),'apu-gen-2'),before:{},after:{},history:[]}
}

export function sourceTouch(round:SourceRound,id:Point|typeof sourceLevers[number]|'advance',step:Step='forward'):SourceRound {
  const {state:prev,history}=round
  let {before,after}=round
  const state=operateSystems(prev,id,step)
  const [left,right]=state.apuGen
  const path=groundPath(state,'power')
  let text=systemLabels[id]+' · '
  if(id==='advance') text+='显示自检结束'
  else if(sourceLever(id)) {
    text+=(step==='forward'?'ON':'OFF')+' · 松手回中'
    if(id==='gen-1'||id==='gen-2') text+='。双发停机，发动机发电机未接入。'
    else if(state.externalInUse) text+='。外电已接入，两侧 SOURCE OFF 都灭，APU GEN OFF BUS 亮。'
    else if(!path.source) text+='。两路失去交流供电。'
    else if(id==='apu-gen-2'&&prev.apuGen[1]&&right&&!left) text+='。右侧已选，左 SOURCE OFF 仍亮。'
    else text+='。交流来源为 '+path.source+'。'
  } else {
    const value=groundPoint(path,id)&&systemReading(state,id)
    text+=value??(state.selfTest?'显示自检中':'未受电')
    if(value&&right&&!state.selfTest) {
      if(left) after={...after,[id]:value}
      else before={...before,[id]:value}
    }
  }
  // APU GEN 总来源不变也可能换了侧别。仅从右侧单选到双选能保留本次初查。
  if(prev.apuGen[0]!==left||prev.apuGen[1]!==right||prev.externalInUse!==state.externalInUse) {
    if(id!=='apu-gen-1'||!left||!right) before={}
    after={}
  }
  return {state,before,after,history:[...history,text]}
}

export function sourceNeed({state,before,after}:SourceRound) {
  const [left,right]=state.apuGen
  if(state.selfTest) return {id:'advance',hint:'推进模拟，待机长 PFD 结束自检。'}
  if(!right) return {id:'apu-gen-2',hint:'向 ON 瞬拨右侧 APU GEN，恢复起点的右侧选择。'}
  const first=sourcePoints.find(id=>!before[id])
  if(left&&first) return {id:'apu-gen-1',hint:'还缺初查读数。向 OFF 瞬拨左侧 APU GEN，恢复起点后重新点读。'}
  const point=left?sourcePoints.find(id=>!after[id]):first
  if(point) return {id:point,hint:(left?'复读':'点读')+systemLabels[point]+(point==='pfd'?' 的姿态与高度带。':' 灯窗，暗窗也能点读。')}
  if(!left) return {id:'apu-gen-1',hint:'顶板内侧两杆共用一台 APU 发电机。向 ON 瞬拨左侧 APU GEN，回中后复读。'}
}
