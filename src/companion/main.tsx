import { Component, lazy, Suspense, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import Companion from './Companion'
import ManualTitle from './ManualTitle'
import { changeSession } from './session'
import { currentSession, updateSession } from './currentSession'
import { consumeSegmentLink } from './sharing'
import './companion.css'
import { openPack } from './offlineClient'
import { packLabels } from './offlinePack'
import Workshop from './Workshop'
import Flights from './flight/Flights'

const Carry=lazy(()=>import('./Carry'))
const AirManual=lazy(()=>import('./AirManual'))
const CompareManual=lazy(()=>import('./CompareManual'))
const MaxManual=lazy(()=>import('./MaxManual'))
const root=createRoot(document.getElementById('root')!)
let inStartup=false

class ManualBoundary extends Component<{aircraft:string;children:ReactNode}> {
  state={failed:false}
  static getDerivedStateFromError() { return {failed:true} }
  render() {
    const {aircraft,children}=this.props
    if (!this.state.failed) return <Suspense fallback={<p role="status">
      <ManualTitle title={aircraft+' 速查'}/>正在打开 {aircraft} 速查…
    </p>}>
      {children}
    </Suspense>
    return <div className="companion"><main className="wrap">
      <ManualTitle title={aircraft+' 速查加载失败'}/>
      <div className="recap">
        <h1><span role="alert">{aircraft} 速查加载失败</span></h1>
        <p>请联网后重新加载当前条目。</p>
        <div className="actions">
          <a className="outlined" href="#">返回 C172 伴学</a>
          <button className="primary" onClick={()=>location.reload()}>重新加载</button>
        </div>
      </div>
    </main></div>
  }
}

function openPage() {
  if (new URLSearchParams(location.search).get('offline')==='choose') {
    root.render(<div className="companion"><main className="wrap"><div className="recap">
      <ManualTitle title="选择离线机型"/><h1>选择离线机型</h1>
      <p>下载所选机型的图解，之后可在伴学工具中补充其他机型。</p>
      <div className="actions offline-choices">{(['c172','a320','737','all'] as const).map(pack=>
        <button key={pack} className="outlined" onClick={()=>openPack(pack)}>{packLabels[pack]}</button>)}</div>
    </div></main></div>)
    return
  }
  const carry=location.hash.slice('#carry/'.length)
  if(location.hash.startsWith('#carry/') && (carry==='c172'||carry==='a320'||carry==='737')) {
    inStartup=false
    root.render(<ManualBoundary key={'carry/'+carry} aircraft={packLabels[carry]}>
      <Carry aircraft={carry}/>
    </ManualBoundary>)
    return
  }
  const compare=/^#compare(?:\/(power|plan|nav|disconnect))?$/.exec(location.hash)
  if(compare) {
    inStartup=false
    root.render(<ManualBoundary key="compare" aircraft="空客与波音对照">
      <CompareManual topic={compare[1]??'power'}/>
    </ManualBoundary>)
    return
  }
  const manual=/^#(a320|737)(?:\/(.*))?$/.exec(location.hash)
  if (manual) {
    inStartup=false
    const [,model,id]=manual
    const airbus=model==='a320'
    root.render(<ManualBoundary key={model} aircraft={airbus?'A320neo':'737 MAX 8'}>
      {airbus?<AirManual id={id}/>:<MaxManual id={id}/>}
    </ManualBoundary>)
    return
  }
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
  const linked=consumeSegmentLink()
  if (linked) {
    const base=initial.session
    initial.session=changeSession({...base,screen:'guide'},{type:'jump',index:linked.index})
    initial.warning=updateSession(initial.session,base,initial.warning) || initial.warning
  }
  root.render(<Companion initial={initial} linked={linked}/>)
}

openPage()
window.addEventListener('hashchange',openPage)
