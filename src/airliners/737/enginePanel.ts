import { pickPart } from './cockpit'
import { systemAction, systemMotion, systemNodes } from './systemPanel'
import { engineReading } from './engineLesson'
import type { Step } from './systems'
import { engineLabels, engineLamps, type EngineAction, type Engines } from './engines'
import type { Motion } from './motion'

const controls=['eng-start-1','eng-start-2','start-1','start-2','nd','mfd-eng','right-nd','parking-brake','park-light','beacon',...Object.keys(engineLamps) as EngineAction[]] satisfies EngineAction[]
export const engineNodes=[...new Set<EngineAction>([...controls,...systemNodes])]

export function engineAction(name:string):EngineAction|undefined {
  const {node}=pickPart(name)
  return controls.find(id=>id===node)??systemAction(name)
}

export function engineMotion(s:Engines):Motion {
  return {...systemMotion(s),'eng-start-1':s.left.grd?-1:0,'eng-start-2':s.right.grd?-1:0,
    'start-1':Number(s.left.idle),'start-2':Number(s.right.idle),'parking-brake':Number(s.brake),beacon:Number(s.beacon)}
}

// 操作仅报档位和请求，发动机参数通过显示面点读。旧系统的动作沿用原反馈。
export function engineFeedback(s:Engines,id:EngineAction,step?:Step) {
  const label=engineLabels[id]+' · '
  const read=engineReading(s,id)
  if(read) return label+read
  if(id in engineLamps) return label+'无指示电源'
  switch(id) {
    case 'eng-start-1':case 'eng-start-2':return label+(s[id==='eng-start-1'?'left':'right'].grd?'GRD':'OFF')
    case 'start-1':case 'start-2':return label+(s[id==='start-1'?'left':'right'].idle?'IDLE':'CUTOFF')
    case 'gen-1':case 'gen-2':return label+(step==='back'?'OFF 请求':'ON 请求'+(s[id==='gen-1'?'left':'right'].gen?'':' · 未接入'))
    case 'parking-brake':return label+(s.brake?'拉起':'放下')
    case 'beacon':return label+(s.beacon?'ON':'OFF')
    case 'park-light':return label+'无指示电源'
    case 'mfd-eng':return label+(s.eng?'已选页':'未显示')
    case 'nd':case 'right-nd':return label+(s.selfTest?'自检中':id==='right-nd'&&engineReading(s,'pfd')?'未选 ENG 或 SYS':'无显示')
  }
}
