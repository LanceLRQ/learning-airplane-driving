import { useJetSound } from '../jetSound'
import { useMemo, useState } from 'react'
import { useCockpitDisplay } from '../../CockpitDisplay'
import Cockpit, { type View } from '../Cockpit'
import { ContrastRound, StartContrast, useContrastPanel, type Check, type ContrastProps, type ScenarioProps } from '../StartContrast'
import { Model } from './Model'
import { aimAt, closeViews } from './cockpit'
import { engineDisplay, operateEngines } from './engines'
import { engineReading } from './engineLesson'
import { engineMotion } from './enginePanel'
import { dragSwitch } from './direct'
import { feedback } from './SystemsDeck'
import { airSettings, systemPower } from './systems'
import { boeingPoint, boeingStart } from './startContrast'

const views={回正:closeViews.回正,气源:aimAt('isolation'),启动选择器:closeViews.启动选择器,机长内屏:aimAt('nd')}
// 307 × 230 mm 内屏，准星落在 2 号 N2 的数字窗。
const targets:View[]=[aimAt('duct-press'),aimAt('eng-start-1'),aimAt('eng-start-2'),{...aimAt('nd'),offset:[.100,-.004,0]},aimAt('isolation')]

export default function ContrastDeck(props:ContrastProps) {
  return <ContrastRound {...props} deck={Scenario}/>
}

function Scenario({group,restart}:ScenarioProps) {
  const {play}=useJetSound()
  const panel=useContrastPanel(!!restart)
  const night=useCockpitDisplay().light==='night'
  const start=useMemo(()=>boeingStart(group),[group])
  const [current,update]=useState(start)
  const state=panel.review?start:current
  const power=useMemo(()=>systemPower(state),[state])
  const motion=useMemo(()=>engineMotion(state),[state])
  const engine=engineDisplay(state)!.primary[1]
  const restored=engine.motoring&&engine.valve
  const action=state.right.grd?'isolation':'eng-start-2'
  const pressure=engineReading(state,'duct-press')!
  const n2=engine.n2.toFixed(1)+(engine.valve?' · START VALVE OPEN':' · 无启动活门提示')+(engine.motoring?' · MOTORING':'')
  const readings:Check[]=[
    ['duct-press','DUCT PRESS',pressure,targets[0]],['eng-start-1','ENGINE START 1',state.left.grd?'GRD':'OFF',targets[1]],
    ['eng-start-2','ENGINE START 2',state.right.grd?'GRD':'OFF',targets[2]],['nd','2 号 N2',n2,targets[3]],
    ['isolation','ISOLATION VALVE',airSettings.isolation[state.air.isolation],targets[4]]
  ]
  function hit(name:string,uv?:{x:number;y:number}) {
    if(panel.locked) return
    const id=boeingPoint(state,name,uv)
    if(!panel.correcting||restored) return panel.read(id,restart?readings:readings.slice(0,4))
    if(id!==action) {
      if(!restart) return panel.say('请核对本侧的选择器和隔离阀。')
      if(id==='duct-press'||id==='nd') return panel.read(id,readings)
      return panel.note((id==='eng-start-1'?'ENGINE START 1 · ':'')+'当前没有相应变化。')
    }
    play(id)
    const next=operateEngines(state,id)
    update(next)
    panel.action(feedback({id,state:next}))
  }
  return <StartContrast aircraft="737" group={group} restart={restart} title="2 号发动机没有带转" panel={panel}
    checks={restored?[readings[0],readings[3]]:readings.slice(0,4)}
    choices={['右管无压','2 号未选 GRD']}
    correction={action==='isolation'?{label:'ISOLATION VALVE',view:targets[4],hint:'左管有压。本题两侧 PACK 关闭，点隔离阀拨至 AUTO，让两侧连通。'}:
      {label:'ENGINE START 2',view:targets[2],hint:'右管有压。点按或下拖 2 号启动选择器至 GRD，请求预转。'}}
    restored={restored} reset={()=>update(start)}>
    <Cockpit label="737 MAX 8 三维座舱" views={views} aim={panel.aim} lookup={false} night={night} targets={targets} hit={hit}
      onTarget={restart&&!panel.locked?i=>panel.preview(readings[i]):undefined}
      drag={panel.correcting&&!restored&&!panel.locked&&(restart||action==='eng-start-2')?name=>
        dragSwitch(name,state,()=>{},(id,step)=>{if(step==='back') hit(id)}):undefined}>
      <Model night={night} state={power} systems={state} motion={motion} step={panel.locked?undefined:Number(restored)}/>
    </Cockpit>
  </StartContrast>
}
