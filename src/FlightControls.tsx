import { hpa, turnHpa } from './altimeter'
import { controlValue } from './guide'
import { items } from './catalog'
import { type Command, type Panel, readings } from './panel'

type Props={p:Panel; send:(command:Command)=>void; hide?:boolean; id:'Course'|'Heading'|'Baro'|'Altitude'|'StandbyBaro'}
export function FlightControls({p,send,id,hide}:Props) {
  const {name,mark,scale}=items[id]
  const raw=p.controls[id]
  const baro=id==='Baro'
  const metric=baro && p.altimeter.unit==='HPA'
  const enabled=id==='StandbyBaro' || readings(p).pfd==='on' && (id!=='Course' || !!p.navSource)
  const visible=!hide && !p.altimeter.sample && (id!=='Course' || enabled && !p.nearest.list)
  const shown=controlValue(id,p)
  const [low,high,step]=scale!
  const value=metric?hpa(raw):Math.round(raw)
  const set=(number:number)=>send({type:'SET',id,value:metric?turnHpa(raw,number-value):raw+number-value})
  const button=(title:string,n:number)=> <button aria-label={title+(n>0?'加':'减')} onClick={()=>set(value+n)}>
    {title.replace('ALT ','')} {n>0?'+':'−'}
  </button>
  const dial=id==='Course'?'CRS':baro?'BARO':id==='Heading'?'HDG':'备用表气压'
  return <fieldset className="adjust" disabled={!enabled}>
    <div className="row">
      <span className="control-label">{name}<small>{mark}</small></span>
      {visible && <output>{shown}</output>}
    </div>
    {visible && <input type="range" aria-label={name} min={metric?hpa(low):low} max={metric?hpa(high):high}
      step={step} value={value} aria-valuetext={shown} onChange={e=>set(e.currentTarget.valueAsNumber)}
      style={{backgroundSize:(raw-low)/(high-low)*100+'% 100%'}}/>}
    <div className="segments">
      {id==='Altitude'?<>
        {button('ALT 外圈',-1000)}{button('ALT 外圈',1000)}
        {button('ALT 内圈',-100)}{button('ALT 内圈',100)}
      </>:<>
        {button(dial,-1)}{button(dial,1)}
        {id==='Course' && <button onClick={()=>send({type:'CRS'})}>CRS 归中</button>}
        {id==='Heading' && <button onClick={()=>send({type:'HDG'})}>HDG 同步</button>}
      </>}
    </div>
  </fieldset>
}
