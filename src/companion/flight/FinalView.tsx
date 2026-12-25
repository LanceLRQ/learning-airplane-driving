import { useId } from 'react'
import { lamps, type Sweep } from './finalModel'

export function FinalView({frame,near}:{frame:Sweep;near:boolean}) {
  const sky=useId()
  const {offset,speed,whites}=frame
  const time=near?'第二次':'第一次'
  const position=offset?'黄线'+(offset<0?'左侧':'右侧'):'正中'
  const lights=lamps(whites)
  return <svg role="img" viewBox="0 0 304 208" fill="#f3f8fd" textAnchor="middle"
    aria-label={time+'扫视，驾驶位前窗，36 入口在'+position+'，左侧 PAPI '+lights+'，指示空速 '+speed+' KIAS。'}>
    <defs>
      <linearGradient id={sky} x2="0" y2="1">
        <stop stopColor="#508bbb"/><stop offset="1" stopColor="#d9e7e0"/>
      </linearGradient>
    </defs>
    <rect width="304" height="57" fill={'url(#'+sky+')'}/>
    <path d="M0 50L27 44L85 50L120 46L165 51L213 47L230 50L264 43L304 48V66H0Z" fill="#778f8e"/>
    <path d="M0 54L108 56L214 53L304 55V155H0Z" fill="#879b7a"/>
    <path d="M0 74L90 62L52 77L0 86ZM304 78L187 65L239 102L304 99ZM182 117L304 108V155H251Z" fill="#a4ad79"/>
    <path d="M191 60L291 81L269 90L304 96M0 114L126 148M242 155L214 114L304 107" fill="none" stroke="#607f65" strokeWidth="4"/>
    <path d="M43 63H95L111 73H48ZM59 68L106 90L92 92L31 68Z" fill="#c2c8bc"/>
    <path d="M48 61H75V68H48ZM80 62H96V69H80ZM35 66H40V73H35Z" fill="#747f83"/>
    <path d="M44 63L49 59H74L78 63ZM78 64L81 60H96L100 64ZM32 66V62H43V66Z" fill="#ebebd9"/>
    <g transform={`matrix(${near?1.23:1} 0 ${offset/77} ${near?1.12:1} 152 50)`}>
      <path d="M-16 12L-74 77M-16 12H-5M-36 34H-15M-74 77H-32" fill="none" stroke="#c7c7b3" strokeWidth="4"/>
      <path d="M-7 12H7L34 77H-34Z" fill="#42525d" stroke="#f0f4ec" strokeWidth="1.6"/>
      <path d="M0 13V16M0 18V22M0 25V30M0 34V41M0 46V51" stroke="#f7f9f1" strokeWidth="2.4"/>
      <path d="M-14 37L-17 46H-12L-10 37ZM14 37L17 46H12L10 37Z"/>
      <text y="66" fontSize="18" fontWeight="700">36</text>
      <path d="M-27 72H-6M6 72H27" stroke="#fafdf7" strokeWidth="6" strokeDasharray="3 3"/>
    </g>
    <g transform={`translate(${57+offset*.3} ${near?100:94})`}>
      <rect x="-37" y="-12" width="74" height="45" rx="6" fill="#102335" fillOpacity=".93"/>
      {[0,1,2,3].map(i=><circle key={i} cx={i*17-25.5} r="6.6" fill={whites===null?'#99a5a8':i<whites?'#fffef3':'#ff5652'}/>)}
      <text y="25" fontSize="15">{lights}</text>
    </g>
    <path d="M63 159Q152 124 241 159Z" fill="#e5e9e6"/>
    <path d="M0 208V0H22L6 152Q152 138 298 152L282 0H304V208Z" fill="#192b3b"/>
    <path d="M21 0L5 151M283 0L299 151M7 155Q152 141 297 155" fill="none" stroke="#607486" strokeWidth="3"/>
    <path d="M152 141V154" stroke="#372d20" strokeWidth="7"/>
    <path d="M152 141V154" stroke="#ffbe52" strokeWidth="4"/>
    <rect x="12" y="8" width="72" height="26" rx="6" fill="#152b3d"/>
    <text x="48" y="27" fontSize="16" fontWeight="600">{time}</text>
    <g transform="translate(19 158)">
      <rect width="266" height="67" rx="6" fill="#0a131e" stroke="#41586a"/>
      <path d="M10 6H256V50H10Z" fill="#437eab"/>
      <path d="M10 35H256V50H10Z" fill="#966748"/>
      <path d="M10 35H256M145 16H175M152 25H168" stroke="#e8edf5"/>
      <path d="M116 26H139V31M181 31V26H204M157 26H163" fill="none" stroke="#ffd67a" strokeWidth="3"/>
      <rect x="10" y="6" width="59" height="44" fill="#172d41" fillOpacity=".85"/>
      {[60,65,70,75,80].map(value=>{
        const y=28+(speed-value)*3.6
        return y>=6 && y<=50 && <path key={value} d={'M69 '+y+'h'+(value%10?-8:-14)} stroke="white"/>
      })}
      <path d="M5 13H48L60 28L48 43H5Z" fill="#08121c" stroke="white" strokeWidth="1.5"/>
      <text x="28" y="36" fontSize="24" fontWeight="650">{speed}</text>
      <text x="93" y="33" fontSize="15" fontWeight="600">KIAS</text>
    </g>
  </svg>
}
