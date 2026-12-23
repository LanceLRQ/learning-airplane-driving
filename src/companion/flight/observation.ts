export type FlightObservation=Readonly<{
  aircraft:'c172-g1000'
  simulator:'msfs2024'
  build:string
  capturedAtMs:number
  airspeedKt:number|null
  altitudeFt:number|null
  headingDeg:number|null
  verticalSpeedFpm:number|null
  onGround:boolean|null
}>

export type FlightSource={
  subscribe(listener:(sample:FlightObservation|null)=>void):()=>void
}

function reading(value:unknown):value is number|null {
  return value===null || (typeof value==='number' && Number.isFinite(value))
}

export function parseObservation(value:unknown):FlightObservation|null {
  if (!value || typeof value!=='object' || Array.isArray(value)) return null
  const {aircraft,simulator,build,capturedAtMs,airspeedKt=null,altitudeFt=null,
    headingDeg=null,verticalSpeedFpm=null,onGround=null}=value as Record<string,unknown>
  if (aircraft!=='c172-g1000' || simulator!=='msfs2024' || typeof build!=='string' || !build.trim() ||
    typeof capturedAtMs!=='number' || !Number.isInteger(capturedAtMs) || capturedAtMs<=0 ||
    Number.isNaN(new Date(capturedAtMs).getTime())) return null
  if (!reading(airspeedKt) || (airspeedKt!==null && airspeedKt<0) ||
    !reading(headingDeg) || (headingDeg!==null && (headingDeg<0 || headingDeg>=360)) ||
    !reading(altitudeFt) || !reading(verticalSpeedFpm) ||
    (onGround!==null && typeof onGround!=='boolean')) return null
  return {aircraft,simulator,build,capturedAtMs,airspeedKt,altitudeFt,headingDeg,verticalSpeedFpm,onGround}
}

export const independentSource:FlightSource={
  subscribe(listener) {
    listener(null)
    return ()=>{}
  }
}
