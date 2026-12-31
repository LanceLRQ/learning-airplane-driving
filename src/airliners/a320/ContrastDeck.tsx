import { useJetSound } from '../jetSound'
import { useMemo, useState } from 'react'
import { useCockpitDisplay } from '../../CockpitDisplay'
import Cockpit from '../Cockpit'
import { ContrastRound, StartContrast, useContrastPanel, type Check, type ContrastProps, type ScenarioProps } from '../StartContrast'
import { Model } from './Model'
import { engineViews, engineFeedback } from './SystemsDeck'
import { energyPath, energyView } from './energyPath'
import { engineReadings, operateEngines } from './engines'
import { systemPower } from './systems'
import { airbusPoint, airbusStart } from './startContrast'

const views={回正:engineViews.回正,'E/WD':engineViews['E/WD'],SD:engineViews.SD,启动面板:engineViews.启动面板,气源区:engineViews.气源区}
const targets=['memo','sd','right','eng-2','apu-bleed'].map(energyView)
const practiceTargets=[...targets,energyView('eng-1')]

export default function ContrastDeck(props:ContrastProps) {
  return <ContrastRound {...props} deck={Scenario}/>
}

function Scenario({group,restart}:ScenarioProps) {
  const {play}=useJetSound()
  const panel=useContrastPanel(!!restart)
  const night=useCockpitDisplay().light==='night'
  const start=useMemo(()=>airbusStart(group),[group])
  const [current,update]=useState({state:start,step:0})
  const state=panel.review?start:current.state
  const power=useMemo(()=>systemPower(state),[state])
  const right=engineReadings(state)!.right
  const n2=right.n2.toFixed(1)+'% · FF '+right.ff+' KG/H'
  const restored=state.right.phase==='motoring'
  const action=!state.bleed?'apu-bleed':'eng-2'
  const nodes=energyPath(state,'start').nodes
  const detail=(id:string)=>nodes.find(node=>node.id===id)!.detail
  const readings:Check[]=[
    ['memo','E/WD · 备忘',detail('memo'),targets[0]],['BLEED','SD · BLEED',detail('BLEED'),targets[1]],
    ['right','E/WD · 右发 N2',n2,targets[2]],['eng-2','ENG 2 MASTER',detail('eng-2'),targets[3]],
    ['apu-bleed','APU BLEED',detail('apu-bleed'),targets[4]],['eng-1','ENG 1 MASTER',state.left.master?'ON':'OFF',practiceTargets[5]]
  ]
  return <StartContrast aircraft="a320" group={group} restart={restart} title="APU 可用，右发没转" panel={panel}
    checks={restored?readings.slice(1,3):readings.slice(0,4)}
    choices={['缺少 APU 引气','右发尚未请求']}
    correction={action==='apu-bleed'?{label:'APU BLEED',view:targets[4],hint:'点顶板 APU BLEED 键帽，接通引气。'}:
      {label:'ENG 2 MASTER',view:targets[3],hint:state.right.master?'供气恢复，原请求仍未带转。本题先关回右发主开关。':'将右发主开关拨至 ON，发出启动请求。'}}
    restored={restored} reset={()=>update({state:start,step:0})}>
    <Cockpit label="A320neo 三维座舱" views={views} aim={panel.aim} lookup={false} night={night} targets={restart?practiceTargets:targets}
      onTarget={restart&&!panel.locked?i=>panel.preview(readings[i]):undefined} hit={(name,uv)=>{
      if(panel.locked) return
      const id=airbusPoint(state,name,uv)
      if(!panel.correcting||restored) return panel.read(id,restart?readings:readings.slice(0,4))
      if(id!==action) {
        if(!restart) return panel.say('请在实物上操作 '+(action==='apu-bleed'?'APU BLEED':'ENG 2 MASTER')+'。')
        if(id==='right'||id==='memo'||id==='BLEED') return panel.read(id,readings)
        return panel.note((id==='eng-1'?'ENG 1 MASTER · ':'')+'当前没有相应变化。')
      }
      play(id)
      const next=operateEngines(state,id)
      update({state:next,step:current.step+1})
      panel.action(engineFeedback(id,next))
    }}>
      <Model night={night} state={power} systems={state} step={panel.locked?undefined:current.step}/>
    </Cockpit>
  </StartContrast>
}
