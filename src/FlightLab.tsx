import { useRef, useState } from 'react'
import { RotateCcw, ScanLine } from 'lucide-react'
import { components } from './airframeParts'
import { Aircraft } from './LazyPlane'
import type { Inputs } from './principles'

export function Structure() {
  const [part,pick]=useState(components[0])
  const [xray,setXray]=useState(false)
  return <>
    <Aircraft part={part} pick={pick} xray={xray}/>
    <div className="part-info">
      <div className="row"><h2>{part.name} <small>{part.mark}</small></h2>
        <button className="lab-ghost" aria-pressed={xray} onClick={()=>setXray(!xray)}><ScanLine/>传动透视</button></div>
      {xray && <div className="cable-key"><span>操纵索走向示意</span><b>副翼</b><b>升降舵</b><b>方向舵</b></div>}
      <p aria-live="polite">{part.use}</p>
      <div className="part-buttons" role="group" aria-label="机身部件">
        {components.map(item=><button key={item.name} aria-pressed={part===item} onClick={()=>pick(item)}>{item.name}</button>)}
      </div>
    </div>
  </>
}

const neutral:Inputs={Roll:0,Pitch:0,Rudder:0,flapAngle:0}
export function Deflections({value}:{value:Inputs}) {
  const {Roll,Pitch,Rudder,flapAngle,TrimWheel=0}=value
  return <div className="deflections" role="status">
    {Roll!==0 && <span>{Roll>0?'左副翼下偏 · 右副翼上偏':'左副翼上偏 · 右副翼下偏'}</span>}
    {Pitch!==0 && <span>{Pitch>0?'升降舵上偏':'升降舵下偏'}</span>}
    {Rudder!==0 && <span>{Rudder>0?'方向舵右偏':'方向舵左偏'}</span>}
    {flapAngle>0 && <span>襟翼 {flapAngle}°</span>}
    {TrimWheel!==0 && <span>配平片相对升降舵{TrimWheel>0?'下偏':'上偏'}</span>}
    {!Roll && !Pitch && !Rudder && !TrimWheel && !flapAngle && <span>舵面居中 · 襟翼收起</span>}
  </div>
}

function Yoke({value,change}:{value:Inputs;change:(v:Inputs)=>void}) {
  const drag=useRef<{x:number;y:number;roll:number;pitch:number}|null>(null)
  return <div className="lab-yoke" role="group" aria-label="拖动驾驶盘"
    onPointerDown={e=>{
      if (e.button!==0 || !e.isPrimary) return
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current={x:e.clientX,y:e.clientY,roll:value.Roll,pitch:value.Pitch}
    }}
    onPointerMove={e=>{
      const start=drag.current
      if (!start || !e.currentTarget.hasPointerCapture(e.pointerId)) return
      const r=e.currentTarget.getBoundingClientRect()
      const step=(v:number)=>Math.round(20*Math.max(-1,Math.min(1,v)))/20
      change({...value,Roll:step(start.roll+2.35*(e.clientX-start.x)/r.width),
        Pitch:step(start.pitch+2.35*(e.clientY-start.y)/r.height)})
    }}>
    <svg viewBox="0 0 200 136" aria-hidden="true">
      <defs>
        <linearGradient id="grip" x2="0" y2="1">
          <stop stopColor="#747f8b"/><stop offset=".15" stopColor="#455261"/>
          <stop offset=".5" stopColor="#253141"/><stop offset="1" stopColor="#0a1018"/>
        </linearGradient>
      </defs>
      <circle cx="100" cy="68" r="56" stroke="#677888" strokeDasharray="1 8.26" strokeWidth="6" fill="none"/>
      <path d="M95 7h10l-5 7Z" fill="#ffc16b"/>
      <g transform={`translate(100 ${68+value.Pitch*17}) rotate(${value.Roll*73})`}>
        <path fill="url(#grip)" stroke="#98a3b3" strokeWidth="1.1"
          d="M-72 -34 Q-75 -40 -64 -40 H-52 Q-46 -40 -47 -30 L-41 12 Q-40 19 -30 15 L-19 6 L0 1 L19 6 L30 15 Q40 19 41 12 L47 -30 Q46 -40 52 -40 H64 Q75 -40 72 -34 L65 21 Q63 43 42 42 Q26 42 13 27 H-13 Q-26 42 -42 42 Q-63 43 -65 21Z"/>
        <rect x="-68" y="-43" width="10" height="6" rx="2" fill="#d14f40"/>
        <rect x="-23" y="-16" width="46" height="41" rx="12" fill="url(#grip)" stroke="#7a8696"/>
        <path d="M-15 1H-4L0 -5L4 1H15L10 6H-10Z" fill="#dac398"/>
      </g>
    </svg>
    <span>左右转盘 · 上推下拉</span>
  </div>
}

export function Handling() {
  const [value,change]=useState(neutral)
  const [motion,animate]=useState(false)
  const [xray,see]=useState(false)
  return <>
    <div className="lab-view-mode">
      <div className="lab-options"><button aria-pressed={!motion} onClick={()=>animate(false)}>地面联动</button>
        <button aria-pressed={motion} onClick={()=>animate(true)}>空中趋势</button></div>
      <button className="lab-ghost" aria-pressed={xray} onClick={()=>see(!xray)}><ScanLine/>传动透视</button>
    </div>
    <Aircraft inputs={value} xray={xray} motion={motion} initial="尾部"/>
    <div className="part-info">
      <Deflections value={value}/>
      <div className="control-lesson">
        <Yoke value={value} change={change}/>
        <div>
          {([['Roll','左右转盘','左','右'],['Pitch','推拉驾驶盘','推','拉'],['Rudder','方向舵脚蹬','左','右']] as const)
            .map(([id,label,min,max])=><label className="lab-range" key={id}>{label}
              <span>{min}</span><input type="range" min={-100} max={100} step={5} aria-label={label}
                value={value[id]*100} onChange={e=>change({...value,[id]:e.target.valueAsNumber/100})}/>
              <span>{max}</span></label>)}
          <div className="lab-options"><span>襟翼</span>{[0,10,20,30].map(n=><button key={n}
            aria-pressed={n===value.flapAngle} onClick={()=>change({...value,flapAngle:n})}>{n}°</button>)}</div>
        </div>
      </div>
      <div className="lab-bottom">
        <p>{motion?'姿态表示短时响应方向，未计算真实航迹。':xray?'金色接副翼，蓝色接升降舵，红色接方向舵。':'从机尾看，向右转盘，观察两边的金色副翼。'}</p>
        <button className="lab-ghost" onClick={()=>change(neutral)}><RotateCcw/>操纵回中</button>
      </div>
    </div>
  </>
}
