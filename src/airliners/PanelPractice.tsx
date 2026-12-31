import SendGuide from '../SendGuide'
import { panelExercises } from '../panelExercises'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { DisplaySettings, useCockpitDisplay } from '../CockpitDisplay'
import { useJetSound } from './jetSound'

type Props={
  aircraft:'a320'|'737'
  retry:()=>void
  swap?:()=>void
  panel:ReactNode
  children:ReactNode
}

export default function PanelPractice({aircraft,retry,swap,panel,children}:Props) {
  const {title}=panelExercises[aircraft]
  const night=useCockpitDisplay().light==='night'
  const {button}=useJetSound()
  return <div className={'app air-deck'+(night?' night':'')}>
    <header>
      <a href="#/courses/integrated" className="brand"><ArrowLeft/>综合练习</a>
      <nav>{aircraft==='737'?'737 MAX 8':'A320neo'} · {title}</nav>
      <div className="tools"><DisplaySettings/>{button}</div>
    </header>
    <main>
      {children}
      <aside aria-label={title}>
        <div className="air-rail air-practice">
          <div className="row">
            <span>固定练习 · 不计分</span>
            <button onClick={retry}><RotateCcw/>本段再来</button>
          </div>
          {panel}
          <div className="row">
            {swap&&<button onClick={swap}>换个起点</button>}
            <SendGuide aircraft={aircraft} shortPractice/>
          </div>
        </div>
      </aside>
    </main>
  </div>
}
