import { useId } from 'react'
import { contact, type Frame } from './landingModel'

export function RunwayView({frame,index}:{frame:Frame;index:number}) {
  const sky=useId()
  const horizon=34+frame.tilt*2.5
  const approach=index===1
  const offset=(frame.offset??0)/(96-horizon)
  const spread=2.1+(31-frame.gap)*.12
  return <svg viewBox="0 0 360 114" role="img" fill="#fffef2"
    aria-label={'36 前窗，第 '+index+' 帧，'+contact(frame)+'。'+frame.note}>
    <defs>
      <linearGradient id={sky} x2="0" y2="1">
        <stop stopColor="#4987b8"/><stop offset="1" stopColor="#dbe7e2"/>
      </linearGradient>
    </defs>
    <rect width="360" height={horizon} fill={'url(#'+sky+')'}/>
    <g transform={'translate(0 '+horizon+')'}>
      <path d="M27 -19Q34 -26 48 -24Q61 -32 72 -24Q83 -25 92 -19ZM243 -25Q256 -35 266 -31Q292 -42 307 -25Z" opacity=".48"/>
      <path d="M0 2V-9L21 -14L69 -7L105 -13L130 -9L147 -10L185 -4L221 -7L254 -13L282 -10L317 -16L360 -8V2" fill="#7a9494"/>
      <path d="M0 -3L57 -6L106 -1L165 -4L205 0L268 -7L304 -3L332 -6L360 -5V4H0Z" fill="#536f6d"/>
      <path d="M0 0H360V94H0Z" fill="#8d9d72"/>
      <path d="M0 6L119 4L0 25ZM360 10L248 5L360 30ZM0 42L80 26L0 61ZM360 54L307 32L360 38Z" fill="#b8b778"/>
      <path d="M16 4V-8L28 -13H55L64 -8V4M72 4V-5H95V4M119 2V-4H133V2" fill="#dee3d8"/>
      <path d="M20 3V-7H43V3M46 3V-7H59V3M77 4V-3H91V4M122 2V-2H129V2" fill="#60717b"/>
      <path d="M102 2V-11L100 -15H111L109 -11V2" fill="#d6dacf"/>
      <path d="M99 -19H112L110 -14H101Z" fill="#344956"/>
      <path d="M7 12L69 6H123L75 12ZM15 42L133 7H143L28 42Z" fill="#c4c3ac"/>
      <g transform={`matrix(1 0 ${offset} 1 180 0)`}>
        <path d={`M-6 2H6L${spread*90} 90H${-spread*90}Z`} fill="#46535f" stroke="#fffdee" strokeWidth="2"/>
        {approach?<g>
          <path d="M0 4V7M0 9V14M0 17V23" stroke="#fffdee" strokeWidth="2"/>
          <path d="M-29 16L-43 24H-30L-21 16ZM29 16L43 24H30L21 16Z"/>
          <text textAnchor="middle" y="45" fontSize="22" fontWeight="700" letterSpacing="4">36</text>
          {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
            {[14,34,54,74].map(x=><path key={x} d={`M${x} 50h12l${(x+12)*.36} 18h-16Z`}/>)}
          </g>)}
        </g>:<>
          <path d="M0 3V6M0 8V13" stroke="#fffdee" strokeWidth="2"/>
          <path d="M-1.6 17H1.6L3 27H-3ZM-4 35H4L8 59H-8ZM-10 75H10L14 90H-14Z"/>
        </>}
      </g>
    </g>
    <path d="M68 108Q88 91 124 88Q180 82 236 88Q272 91 292 108Z" fill="#dce3de"/>
    <path d="M0 0H12L6 102Q180 86 354 102L348 0H360V114H0Z" fill="#192b3b"/>
    <path d="M13 0L7 102Q180 86 353 102L347 0" stroke="#627482" fill="none" strokeWidth="2"/>
    <path d="M180 85V106" stroke="#202835" strokeWidth="8"/>
    <path d="M180 85V106" stroke="#ffc461" strokeWidth="4"/>
    {frame.speed && <g transform="translate(14 77)">
      <rect width="88" height="28" rx="6" fill="#122333"/>
      <text x="10" y="20" fontSize="16">空速 {frame.speed}</text>
    </g>}
  </svg>
}

export function WheelView({frame:{gap,tilt}}:{frame:Frame}) {
  return <svg viewBox="0 0 100 78" fill="#e3ebf0" aria-hidden="true">
    <path d="M0 69H100V78H0Z" fill="#435564"/>
    <path d="M0 69H100" stroke="#a7b4bf"/>
    <ellipse cx="59" cy="71" rx={34-gap*.4} ry="2" fill="#101b24" opacity={1-gap/48}/>
    {gap>0 && <path d={`M54 69v-${gap}`} stroke="#89dcca" strokeDasharray="2 2"/>}
    <g transform={`translate(54 ${69-gap}) rotate(${-tilt} 0 -4)`}>
      <path d="M-3 -16L0 -4M21 -14L24 -3" stroke="#d4e0e5" strokeWidth="2.4"/>
      <path d="M-44 -17L-46 -31H-41L-33 -20L-15 -22L-8 -28H12L22 -20L32 -18Q36 -16 34 -12L29 -10H-6Z"/>
      <path d="M-39 -18L-3 -16H32V-14H-7Z" fill="#238b84"/>
      <path d="M-45 -29H-40L-38 -26H-45Z" fill="#ffb963"/>
      <path d="M-13 -20L-7 -26H-1V-20ZM1 -20V-26H10L11 -20ZM13 -20V-26L20 -20Z" fill="#243b51"/>
      <path d="M-11 -28H16M-48 -18H-34" stroke="#f2f7f7" strokeWidth="3" strokeLinecap="round"/>
      <path d="M-5 -11L9 -28M36 -25V-6" stroke="#b5c5ce" strokeWidth="1.6"/>
      <path d="M34 -17L40 -15L34 -13Z" fill="#ffba60"/>
      <circle cy="-4" r="4" fill="#0b151e"/><circle cy="-4" r="1.8"/>
      <circle cx="24" cy="-3" r="3" fill="#0b151e"/><circle cx="24" cy="-3" r="1.3"/>
    </g>
  </svg>
}
