import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { forces } from './principles'

function VectorArrow({name,color,angle,length}:{name:string;color:string;angle:number;length:number}) {
  const rad=angle*Math.PI/180
  return <g fill={color}>
    <g transform={'rotate('+angle+' 360 202)'}>
      <path d={'M360 202 h'+(length-11)} stroke={color} strokeWidth="5"/>
      <path transform={'translate('+(360+length)+' 202)'} d="M0 0l-15 9v-18z"/>
    </g>
    <text textAnchor="middle" style={{paintOrder:'stroke',stroke:'#162538',strokeWidth:6}} x={360+(length+35)*Math.cos(rad)} y={208+(length+19)*Math.sin(rad)}>{name}</text>
  </g>
}

export function Aerodynamics() {
  const [angle,tilt]=useState(5)
  const [speed,flow]=useState(80)
  const {lift,weight,thrust,drag,stalled}=forces(angle,speed)
  const rad=angle*Math.PI/180
  const nose=202-142*Math.sin(rad),tail=202+142*Math.sin(rad)
  const readout=stalled?'机翼失速':angle===5 && speed===80?'四力平衡':lift===weight?'竖直方向平衡':lift>weight?'升力大于重力':'升力小于重力'
  // 相同方向上的箭头使用同一比例。压缩长度差以保留标签和小值。
  const vertical=(n:number)=>25+104*Math.tanh(.65*n)
  const horizontal=(n:number)=>148+112*Math.tanh(2.1*n)
  return <div className="force-lab">
    <svg viewBox="0 0 720 404" className="lab-picture" aria-label="相对气流从左向右，翼弦随迎角变化" role="img">
      <defs>
        <linearGradient id="foil" x2="0" y2="1">
          <stop stopColor="#f9fcff"/><stop offset=".55" stopColor="#acbfd6"/><stop offset="1" stopColor="#687e97"/>
        </linearGradient>
      </defs>
      <text x="34" y="40" fill="#9bbcd9">相对气流 →</text>
      <g fill="none" opacity=".76" className="lab-flow" style={{animationDuration:(86/speed)+'s'}}>
        {[-3,-2,-1,1,2,3].map(i=>{
          const y=202+i*36
          const top=i<0
          const start=nose+i*27+(top?-12:14)
          const end=tail+i*27+(top?-5:13)
          return <path key={i} stroke={top&&stalled?'#ffad7e':'#7fbfe9'} strokeWidth="1.7"
            d={top&&stalled ?
              `M10 ${y} C154 ${y} 174 ${start-10} 255 ${start-16} S407 ${start-17} 451 ${start+12} S495 ${end-50} 566 ${start+16} S627 ${start-22} 710 ${y}`:
              `M10 ${y} C152 ${y} 162 ${start} 223 ${start} C323 ${start+(top?-48:8)} 419 ${end-4} 516 ${end} S638 ${y+20} 710 ${y+20}`}/>
        })}
      </g>
      <g transform={'rotate('+angle+' 360 202)'}>
        <path d="M218 202C218 166 341 166 502 202Q218 216 218 202" fill="url(#foil)" stroke="#fbfdff" strokeWidth="1.5"/>
        <path d="M207 202H514" stroke="#a16819" strokeDasharray="8 4" strokeWidth="2"/>
      </g>
      <path d="M152 202H568" stroke="#ffffff80" strokeDasharray="4 6"/>
      <VectorArrow name="升力" angle={-90} color="#6de3c0" length={vertical(lift)}/>
      <VectorArrow name="重力" angle={90} color="#ffbc72" length={vertical(weight)}/>
      <VectorArrow name="推力" angle={180} color="#80caff" length={horizontal(thrust)}/>
      <VectorArrow name="阻力" angle={0} color="#ff9589" length={horizontal(drag)}/>
      <circle cx="360" cy="202" r="6.5" fill="#1d2731" stroke="#fff" strokeWidth="2"/>
      <g transform="translate(48 324)">
        <path d="M0 0H127" stroke="#879bb1" strokeDasharray="5 4"/>
        <path d="M0 0H122" transform={'rotate('+angle+')'} stroke="#ffc16b" strokeWidth="3"/>
        <text x="0" y="64" fill="#ffc16b">翼弦与气流夹角 {angle}°</text>
      </g>
      <text x="680" y="369" textAnchor="end" fill={stalled?'#ffad7e':'#e7f2fb'}>{stalled?'上表面气流分离':'机翼剖面'}</text>
    </svg>
    <div className="part-info">
      <div className="row"><h2 role="status">{readout}</h2>
        <button className="lab-ghost" onClick={()=>{tilt(5);flow(80)}}><RotateCcw/>恢复平飞</button></div>
      <p>{stalled?'越过临界迎角后，即便速度较高，气流也会大范围分离。试着减小迎角。':
        angle===5 && speed===80?'先保持速度，增大迎角到出现气流分离。再改变速度，观察失速状态。':
        '比较上下两支箭头，再看水平方向的推力与阻力。保持迎角改变速度，看看两种气动力怎样一起变化。'}</p>
      <label className="lab-slider">迎角<input aria-label="迎角" type="range" min="0" max="22" value={angle}
        onChange={e=>tilt(e.currentTarget.valueAsNumber)}/><b>{angle}°</b></label>
      <label className="lab-slider">来流速度<input aria-label="来流速度" type="range" min="40" max="120" value={speed}
        onChange={e=>flow(e.currentTarget.valueAsNumber)}/><b>{speed} kt</b></label>
      <p className="lab-note">教学示意 · 本图用 15° 举例说明临界迎角，箭头只比较同一轴上的力。实际临界值随翼型和构型变化。</p>
    </div>
  </div>
}
