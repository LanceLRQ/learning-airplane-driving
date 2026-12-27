import { createRoot } from 'react-dom/client'
import Companion from './Companion'
import { changeSession } from './session'
import { currentSession, updateSession } from './currentSession'
import { consumeSegmentLink } from './sharing'
import './companion.css'
import Workshop from './Workshop'
import Flights from './flight/Flights'

const root=createRoot(document.getElementById('root')!)
let inStartup=false

function openPage() {
  if (/^#workshop(?:\/|$)/.test(location.hash)) {
    inStartup=false
    root.render(<Workshop path={location.hash.slice(1)}/>)
    return
  }
  const match=/^#flight(?:\/(.*))?$/.exec(location.hash)
  if (match) {
    inStartup=false
    root.render(<Flights task={match[1]}/>)
    return
  }
  // 冷舱内的换段和专题由原页面处理，保留展开位置。
  if (inStartup) return
  inStartup=true
  const initial=currentSession()
  const index=consumeSegmentLink()
  if (index!==undefined) {
    const base=initial.session
    initial.session=changeSession({...base,screen:'guide'},{type:'jump',index})
    initial.warning=updateSession(initial.session,base,initial.warning) || initial.warning
  }
  root.render(<Companion initial={initial} linked={index!==undefined}/>)
}

openPage()
window.addEventListener('hashchange',openPage)
