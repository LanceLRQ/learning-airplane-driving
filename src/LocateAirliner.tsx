import { useMemo, useState } from 'react'
import Cockpit, { type View } from './airliners/Cockpit'
import { useCockpitDisplay } from './CockpitDisplay'
import { Model as Airbus } from './airliners/a320/Model'
import { Model as Boeing } from './airliners/737/Model'
import { closeViews as airbusClose, panelViews, resolvePart, walkViews } from './airliners/a320/cockpit'
import { aimAt, closeViews, pickPart } from './airliners/737/cockpit'
import { airbusLocateHit, airbusSample } from './airbusLocate'
import { airbusTargets } from './airbusTargets'
import { isModes } from './airliners/a320/modes'
import { boeingPracticeHit, boeingSample } from './boeingInputs'
import { boeingTargets } from './boeingTargets'
import { systemPower as airbusPower } from './airliners/a320/systems'
import { systemPower as boeingPower } from './airliners/737/systems'
import { modeMotion, modeViews } from './airliners/737/modePanel'
import { airbusHit } from './locateInputs'
import type { LocateSceneProps } from './LocateTrainingDeck'

const airbusViews={回正:walkViews.回正,顶板:panelViews.电源近看,遮光板:walkViews.FCU,脚舱:walkViews.脚舱,
  引气与灯光:{...airbusClose.引气与灯光,fov:60},中央仪表:airbusClose.中央仪表,
  中央台:airbusClose.启动面板,机长主屏:panelViews.PFD,副驾:walkViews.副驾}
const airbusAims=['bat-1','bat-2','ext-pwr','hdg','speed','voltage-1','voltage-2','pedals'].map(name=>{
  if(name.startsWith('voltage')) return {...panelViews.电源近看,node:name}
  return resolvePart(name)!.view
})
const boeingViews={回正:closeViews.回正,顶板:closeViews.电源近看,遮光板:closeViews.遮光板,机长侧台:closeViews.机长侧台}
const boeingAims=['bat-guard','grd-pwr','heading','speed','meters','tiller'].map(aimAt)

const extraAirbusAims:View[]=[...airbusAims,
  ...['external-read','ewd','apu-master','apu-start','apu-gen','apu-bleed','eng-1','eng-mode','eng-2','fcu','right-pfd']
    .map(name=>resolvePart(name)!.view),
  {...panelViews.SD,node:'sd',offset:[-.046,-.036,0]},
  {...panelViews.PFD,node:'pfd',offset:[.011,.081,0]}
]

export function LocateAirbus({target,question,action,accept,locked}:LocateSceneProps) {
  const extra=airbusTargets.some(t=>t.id===target)
  const [state,setState]=useState(()=>airbusSample(target))
  const [previous,setPrevious]=useState(question)
  const power=useMemo(()=>airbusPower(state),[state])
  const [stroke,setStroke]=useState(0)
  const [press,animate]=useState<{id:string}>()
  const night=useCockpitDisplay().light==='night'
  if(previous!==question) {
    setPrevious(question)
    setState(airbusSample(target))
    setStroke(0)
    animate(undefined)
  }
  return <Cockpit label="A320neo 三维座舱" lookup={false} views={airbusViews} night={night}
    targets={extra?extraAirbusAims:airbusAims} hit={(name,uv)=>{
    if(locked) return
    const result=!extra && isModes(state)?airbusHit(state,name,action,target):airbusLocateHit(state,target,name,action,uv)
    if(result.id==='bat-1' || result.id?.startsWith('apu-')) animate({id:result.id})
    if(result.state!==state) setStroke(s=>s+1)
    setState(result.state)
    accept(result)
  }}><Airbus night={night} state={power} systems={state} press={press} step={stroke}/></Cockpit>
}

const practiceViews={...boeingViews,配电:aimAt('apu-off-bus'),气源:aimAt('isolation'),启动选择器:closeViews.启动选择器,
  启动手柄:closeViews.启动手柄,机长内屏:aimAt('nd'),PFD:modeViews.PFD}
const practiceAims:View[]=[...boeingAims,...['bat','ground-available','apu-gen-1','apu-gen-2','apu','duct-press','air-temp',
  'eng-start-1','eng-start-2','start-1','start-2'].map(aimAt),
  {...modeViews.PFD,node:'pfd',offset:[.0375,.108,0]},aimAt('headingWindow'),{...aimAt('right-pfd'),offset:[-.0395,.108,0]}]

export function LocateBoeing({target,question,action,accept,locked}:LocateSceneProps) {
  const [state,setState]=useState(()=>boeingSample(target))
  const [stroke,setStroke]=useState(0)
  const [previous,setPrevious]=useState(question)
  const [ground,setGround]=useState(0)
  const extra=boeingTargets.some(t=>t.id===target)
  const flight=!extra||target==='fma'
  const power=useMemo(()=>boeingPower(state.systems),[state.systems])
  const motion=useMemo(()=>({...modeMotion(state),'grd-pwr':ground}),[state,ground])
  const night=useCockpitDisplay().light==='night'
  if(previous!==question) {
    setPrevious(question)
    setState(boeingSample(target))
    setStroke(0)
    setGround(0)
  }
  function hit(name:string,uv?:{x:number;y:number},released=false) {
    if(locked) return
    const result=boeingPracticeHit(target,state,name,action,uv,released)
    if(result.state!==state) setStroke(s=>s+1)
    setState(result.state)
    accept(result)
  }
  return <Cockpit label="737 MAX 8 三维座舱" lookup={false} views={extra?practiceViews:boeingViews}
    night={night} targets={extra?practiceAims:boeingAims} hit={hit} hold={target==='grd-pwr'?name=>{
      if(locked||action==='press'||pickPart(name).node!=='grd-pwr') return
      setGround(action==='right'?1:-1)
      setStroke(s=>s+1)
      return released=>{
        setGround(0)
        if(released) hit(name,undefined,true)
      }
    }:undefined}><Boeing key={flight?'modes':'ground'} night={night} state={power} systems={state.systems}
      motion={motion} modes={flight?state:undefined} step={stroke}/></Cockpit>
}
