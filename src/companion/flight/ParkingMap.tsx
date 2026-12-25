import { Skyhawk } from '../../Skyhawk'
import { bars, frames, orders, reach, scale } from './parkingModel'

export const exits=['靠南出口','靠北出口']

export function ParkingMap({exit,frame,destination}:{exit:number;frame:typeof frames[number];destination:string}) {
  const y=exit?80:180
  const {x,note}=frame
  const arrow=Math.max(x+reach+7,bars[3]+10)
  const north=destination==='北停机坪'
  const turn=north?'右转':'左转'
  const route=destination?'整机脱离后'+turn+'去'+destination+'。':''
  return <svg viewBox="0 0 360 260" role="img" textAnchor="middle" fontSize="15" fill="#eff7fc"
    aria-label={'KHQZ 示意，36 向北，平行滑行道和南北停机坪在跑道西侧。'+exits[exit]+'，机头朝西，先遇双虚线，再遇双实线。'+note+route}>
    <rect width="360" height="260" fill="#17373e"/>
    <path d="M100 0L135 46H245L284 0M108 259L151 215H261L278 260" fill="#1b4245"/>
    <path d="M0 96L41 81M0 165L48 178M115 0L154 45H240L277 0M106 260L143 217H243L278 260"
      fill="none" stroke="#315355" strokeWidth="3"/>
    <path d="M43 32H78V228H43" stroke="#566b79" strokeWidth="26" fill="none"/>
    <path d="M43 32H78V228H43" stroke="#ffce77" strokeWidth="2" fill="none"/>
    {[80,180].map(row=><g key={row} opacity={row===y?1:.5}>
      <path d={`M78 ${row}H310`} stroke="#465a68" strokeWidth="50"/>
      <path d={`M78 ${row}H166M199 ${row}H301`} stroke="#ffce77" strokeWidth="2"/>
      {bars.map((bar,i)=><path key={bar} d={`M${bar} ${row-25}v50`} stroke="#ffcf69"
        strokeWidth="4" strokeDasharray={i<2?undefined:'8 6'}/>)}
    </g>)}
    <path d="M78 32V228" stroke="#ffce77" strokeWidth="2"/>
    {orders.slice(1).map(({destination:label},i)=><g key={label} transform={`translate(9 ${i?206:10})`}>
      <rect width="50" height="44" fill="#607687" stroke={destination===label?'#83efd3':'#8fa6b1'} strokeWidth="2"/>
      <path d="M0 3H14V19H0ZM0 23H14V40H0Z" fill="#b0c1cb"/>
      <path d="M23 11H36V33H23M36 22H49" stroke="#deca97" strokeWidth="1.5" fill="none"/>
      <text x="26" y={i?-10:63} fill={destination===label?'#83efd3':'#eff7fc'}>{label}</text>
    </g>)}
    <text x="32" y="125">平行</text><text x="32" y="144">滑行道</text>
    <path d="M295 8H343V252H295Z" fill="#334653" stroke="#d4e0e8" strokeWidth="2"/>
    <path d="M319 48V212" stroke="#e4edf4" strokeDasharray="10 8" strokeWidth="2.8"/>
    <path d="M300 16H340M300 244H340" stroke="#edf5fc" strokeWidth="9" strokeDasharray="3 3"/>
    <g fontSize="18" fontWeight="650"><text x="319" y="40">18</text><text x="319" y="235">36</text></g>
    <path d="M266 8L257 29L266 25L275 29Z"/><text x="266" y="47">北</text>
    <text x="182" y={exit?26:244} fill="#ffda88">等待位置线</text>
    <path d={exit?'M182 32V50':'M182 226V210'} stroke="#ffda88"/>
    <g fill="none" stroke="#83efd3" strokeWidth="3.5" strokeLinejoin="round">
      <path d={`M319 212V${y+18}q0 -18 -18 -18H${arrow}`} strokeDasharray="6 4"/>
      <path d={`M${arrow+7} ${y-6}l-7 6 7 6`}/>
      {destination && <>
        <path d={`M98 ${y}H78V${north?32:228}H41`}/>
        <path d={`M49 ${north?26:222}l-8 6 8 6`}/>
      </>}
    </g>
    <g transform={`translate(${x} ${y}) rotate(-90) scale(${scale})`} color="#fff">
      <Skyhawk/>
    </g>
    {['机头','机尾'].map((label,i)=><g key={label} transform={`translate(${x+(i?reach:-reach)} ${y})`}>
      <path d={exit?'M0 0V37':'M0 0V-37'} stroke="#e4eff3" strokeWidth="1.5"/>
      <circle r="3" fill="#83efd3" stroke="#17373e"/>
      <text y={135-y} fontWeight="600">{label}</text>
    </g>)}
  </svg>
}
