import { ArrowLeft, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { DisplaySettings, useCockpitDisplay } from '../CockpitDisplay'
import { useJetSound } from './jetSound'

type Props={
  aircraft:'a320'|'737'
  title:string
  retry:()=>void
  swap?:()=>void
  panel:ReactNode
  children:ReactNode
}

export default function PanelPractice({aircraft,title,retry,swap,panel,children}:Props) {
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
          {swap&&<div className="row"><button onClick={swap}>换个起点</button></div>}
        </div>
      </aside>
    </main>
  </div>
}
