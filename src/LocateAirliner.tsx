import { useMemo, useState } from 'react'
import Cockpit from './airliners/Cockpit'
import { useCockpitDisplay } from './CockpitDisplay'
import { Model as Airbus } from './airliners/a320/Model'
import { Model as Boeing } from './airliners/737/Model'
import { panelViews, resolvePart, walkViews } from './airliners/a320/cockpit'
import { aimAt, closeViews } from './airliners/737/cockpit'
import { initialModes as airbusStart } from './airliners/a320/modes'
import { initialModes as boeingStart } from './airliners/737/modes'
import { systemPower as airbusPower } from './airliners/a320/systems'
import { systemPower as boeingPower } from './airliners/737/systems'
import { modeMotion } from './airliners/737/modePanel'
import { airbusHit, boeingHit } from './locateInputs'
import type { LocateSceneProps } from './LocateTrainingDeck'

const airbusViews={回正:walkViews.回正,顶板:panelViews.电源近看,遮光板:walkViews.FCU,脚舱:walkViews.脚舱}
const airbusAims=['bat-1','bat-2','ext-pwr','hdg','speed','voltage-1','voltage-2','pedals'].map(name=>{
  if(name.startsWith('voltage')) return {...panelViews.电源近看,node:name}
  return resolvePart(name)!.view
})
const boeingViews={回正:closeViews.回正,顶板:closeViews.电源近看,遮光板:closeViews.遮光板,机长侧台:closeViews.机长侧台}
const boeingAims=['bat-guard','grd-pwr','heading','speed','meters','tiller'].map(aimAt)

const airbusSample=()=>({...airbusStart('heading'),bat1:false})

export function LocateAirbus({question,action,accept,locked}:LocateSceneProps) {
  const [state,setState]=useState(airbusSample)
  const [previous,setPrevious]=useState(question)
  const power=useMemo(()=>airbusPower(state),[state])
  const [stroke,setStroke]=useState(0)
  const [press,animate]=useState<{id:string}>()
  const night=useCockpitDisplay().light==='night'
  if(previous!==question) {
    setPrevious(question)
    setState(airbusSample())
    setStroke(0)
    animate(undefined)
  }
  return <Cockpit label="A320neo 三维座舱" lookup={false} views={airbusViews} night={night} targets={airbusAims} hit={name=>{
    if(locked) return
    const result=airbusHit(state,name,action)
    if(result.id==='bat-1') animate({id:result.id})
    if(result.state!==state) setStroke(s=>s+1)
    setState(result.state)
    accept(result)
  }}><Airbus night={night} state={power} systems={state} press={press} step={stroke}/></Cockpit>
}

export function LocateBoeing({question,action,accept,locked}:LocateSceneProps) {
  const [state,setState]=useState(()=>boeingStart('manual'))
  const [stroke,setStroke]=useState(0)
  const [previous,setPrevious]=useState(question)
  const power=useMemo(()=>boeingPower(state.systems),[state.systems])
  const motion=useMemo(()=>modeMotion(state),[state])
  const night=useCockpitDisplay().light==='night'
  if(previous!==question) {
    setPrevious(question)
    setState(boeingStart('manual'))
    setStroke(0)
  }
  return <Cockpit label="737 MAX 8 三维座舱" lookup={false} views={boeingViews} night={night} targets={boeingAims} hit={name=>{
    if(locked) return
    const result=boeingHit(state,name,action)
    if(result.state!==state) setStroke(s=>s+1)
    setState(result.state)
    accept(result)
  }}><Boeing night={night} state={power} systems={state.systems}
    motion={motion} modes={state} step={stroke}/></Cockpit>
}
