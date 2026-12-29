import { JetSound, useJetSound } from '../jetSound'
import { useMemo, useState } from 'react'
import { useCockpitDisplay } from '../../CockpitDisplay'
import Cockpit from '../Cockpit'
import { StartContrast, useContrastPanel, type ContrastProps } from '../StartContrast'
import { Model } from './Model'
import { engineViews, engineFeedback } from './SystemsDeck'
import { energyPath, energyView } from './energyPath'
import { engineReadings, operateEngines } from './engines'
import { systemPower } from './systems'
import { airbusPoint, airbusStart } from './startContrast'

const views={回正:engineViews.回正,'E/WD':engineViews['E/WD'],SD:engineViews.SD,启动面板:engineViews.启动面板,气源区:engineViews.气源区}
const targets=['memo','sd','right','eng-2','apu-bleed'].map(energyView)

export default function ContrastDeck(props:ContrastProps) {
  return <JetSound><Scenario {...props}/></JetSound>
}

function Scenario({group}:ContrastProps) {
  const {play}=useJetSound()
  const panel=useContrastPanel()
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
  return <StartContrast aircraft="a320" group={group} title="APU 可用，右发没转" panel={panel}
    checks={restored?[['BLEED','SD · BLEED',detail('BLEED'),targets[1]],['right','E/WD · 右发 N2',n2,targets[2]]]:[
      ['memo','E/WD · 备忘',detail('memo'),targets[0]],['BLEED','SD · BLEED',detail('BLEED'),targets[1]],
      ['right','E/WD · 右发 N2',n2,targets[2]],['eng-2','ENG 2 MASTER',detail('eng-2'),targets[3]]
    ]}
    choices={['缺少 APU 引气','右发尚未请求']}
    correction={action==='apu-bleed'?{label:'APU BLEED',view:targets[4],hint:'点顶板 APU BLEED 键帽，接通引气。'}:
      {label:'ENG 2 MASTER',view:targets[3],hint:state.right.master?'供气恢复，原请求仍未带转。本题先关回右发主开关。':'将右发主开关拨至 ON，发出启动请求。'}}
    restored={restored} reset={()=>update({state:start,step:0})}>
    <Cockpit label="A320neo 三维座舱" views={views} aim={panel.aim} lookup={false} night={night} targets={targets} hit={(name,uv)=>{
      const id=airbusPoint(state,name,uv)
      if(!panel.correcting||restored||panel.review) return panel.read(id==='apu-bleed'?undefined:id)
      if(id!==action) return panel.say('请在实物上操作 '+(action==='apu-bleed'?'APU BLEED':'ENG 2 MASTER')+'。')
      play(id)
      const next=operateEngines(state,id)
      update({state:next,step:current.step+1})
      panel.say(engineFeedback(id,next))
    }}>
      <Model night={night} state={power} systems={state} step={panel.review?undefined:current.step}/>
    </Cockpit>
  </StartContrast>
}
