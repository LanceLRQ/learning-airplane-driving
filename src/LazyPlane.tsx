import { Component, lazy, Suspense, type ReactNode } from 'react'
import type { Demonstration } from './Airframe'
import type { View } from './Showroom'

const Viewer=lazy(()=>import('./Showroom').then(m=>({default:m.AircraftView})))

class PlaneBoundary extends Component<{children:ReactNode}> {
  state={ failed:false }
  static getDerivedStateFromError() { return {failed:true} }
  render() {
    if (!this.state.failed) return this.props.children
    return <p className="plane-note" role="alert">外观暂不可用。请检查图形加速和网络，保存练习后重载。</p>
  }
}
export function Aircraft(props:Demonstration & {initial?:View;compact?:boolean}) {
  return <PlaneBoundary>
    <Suspense fallback={<p className="plane-note" role="status">正在打开三维视图</p>}>
      <Viewer {...props}/>
    </Suspense>
  </PlaneBoundary>
}
