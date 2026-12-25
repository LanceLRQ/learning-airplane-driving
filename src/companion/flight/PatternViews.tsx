import { useId } from 'react'
import type { legs } from './patternModel'

type Props={leg:typeof legs[number];left:boolean}
const course:Record<string,number>={北:0,东:90,南:180,西:270}

export function PatternMap({leg,left}:Props) {
  const {x,y,heading,runway,side}=leg
  const angle=course[heading]
  const look=left?angle-90+(side==='左前方'?36:side==='左后方'?-36:0):angle
  return <svg role="img" viewBox="0 0 352 308" fill="#f6fbff" textAnchor="middle" fontSize="16"
    aria-label={`KHQZ 北朝上，18 在北端，36 在南端，平行滑行道和南北停机坪在西侧。跑道 ${runway} 左航线，${leg.position}，机头朝${heading}，跑道在${side}。视线朝${left?'左窗':'前窗'}。`}>
    <rect width="352" height="308" fill="#132b32"/>
    <path d="M-5 5L127 43L106 112L-8 83ZM352 184L249 162L218 305H362Z" fill="#19363b"/>
    <path d="M-8 66L69 90L102 -6M-2 240L84 264L106 236H226L251 207L278 99L357 118M240 -6L218 67V311"
      fill="none" stroke="#2c4850" strokeWidth="4"/>
    <path d="M-5 185L25 178L32 164L73 150L75 98L89 70L80 47L100 -9M352 268L262 241L252 272L201 313"
      fill="none" stroke="#24474a" strokeWidth="8"/>
    <g transform="translate(259 69)">
      <path d="M0 -21L-10 7L0 2L10 7Z"/><path d="M0 -21V2L10 7Z" fill="#8eaab3"/>
      <text y="27">北</text>
    </g>
    <text x="251" y="227" fontWeight="600" letterSpacing="1">KHQZ</text>
    <text x="251" y="247" fill="#bed1df" fontSize="14">位置示意</text>
    <g fill="none" stroke="#77d8bf" strokeWidth="2.6" strokeLinejoin="round" transform={runway==='18'?'rotate(180 176 154)':undefined}>
      <path d="M176 92V52Q176 28 152 28H68Q44 28 44 52V256Q44 280 68 280H152Q176 280 176 256V216"/>
      <path d="M169 70L176 61L183 70M84 21L75 28L84 35M37 188L44 197L51 188M72 273L81 280L72 287M169 246L176 237L183 246"/>
    </g>
    <path d="M161 96H141V212H161M141 126H124M141 182H124" fill="none" stroke="#8e9eaa" strokeWidth="7"/>
    <path d="M161 96H141V212H161M141 126H124M141 182H124" fill="none" stroke="#f4c77b" strokeWidth="1.3"/>
    <g fill="#718896" stroke="#9cb0be" strokeWidth="1">
      <path d="M91 107H130V140H91ZM91 168H130V201H91Z"/>
      <path d="M87 109V119H96V109ZM87 126V136H96V126ZM87 170V186H96V170ZM103 197V205H117V197Z" fill="#d4dde6"/>
    </g>
    <rect x="159" y="88" width="34" height="132" fill="#344753" stroke="#e7edf0"/>
    <path d="M176 122V189" stroke="white" strokeDasharray="8 5"/>
    {[0,180].map(angle=><path key={angle} transform={`rotate(${angle} 176 154)`} d="M164 91V98M169 91V98M174 91V98M178 91V98M183 91V98M188 91V98" stroke="white" strokeWidth="2.5"/>)}
    <text x="176" y="116" fontWeight="650">18</text>
    <text x="176" y="206" fontWeight="650">36</text>
    <text x="106" y="99" fontSize="14">北停机坪</text><text x="106" y="223" fontSize="14">南停机坪</text>
    <g transform={`translate(${x} ${y})`}>
      <g transform={`rotate(${look})`}>
        <path d="M0 0L-23 -105Q0 -112 23 -105Z" fill="#ffc16b" fillOpacity=".18"/>
        <path d="M0 0V-130" stroke="#ffcb74" strokeDasharray="5 4" strokeWidth="2.3"/>
      </g>
      <path transform={`rotate(${angle})`} stroke="#121f2b" strokeWidth="1.5" fill="#ffd089"
        d="M0 -19Q3 -18 3 -7L18 -3V2L3 1L2 11L8 14V17L0 16L-8 17V14L-2 11L-3 1L-18 2V-3L-3 -7Q-3 -18 0 -19Z"/>
    </g>
  </svg>
}

export function CockpitView({leg,left}:Props) {
  const sky=useId()
  const reverse=leg.runway==='18'
  const window=left?'左窗':'前窗'
  const scene=left?leg.left:leg.front
  const straight=leg.name==='最后进近' && !left
  const across=leg.name==='下风边' && left
  const oblique=(leg.name==='侧风边'||leg.name==='基线') && left
  return <div className="fl-pattern-window">
    <svg role="img" viewBox="0 0 320 182" fill="#f2f8ff" fontSize="15"
      aria-label={`驾驶位，跑道 ${leg.runway}，机头朝${leg.heading}，${window}。${scene}`}>
      <defs>
        <linearGradient id={sky} x2="0" y2="1">
          <stop stopColor="#4b88b6"/><stop offset="1" stopColor="#d8e3df"/>
        </linearGradient>
      </defs>
      <rect width="320" height="75" fill={`url(#${sky})`}/>
      <path d="M0 68L44 62L93 67L142 63L189 66L246 60L320 67V180H0Z" fill="#6b8685"/>
      <path d="M0 70L82 72L210 68L320 71V182H0Z" fill="#829573"/>
      <path d="M0 74L77 79L0 100ZM65 97L139 79L271 92L196 122ZM320 102L230 107L278 182H320ZM0 152L109 113L129 182H0Z" fill="#909e70"/>
      <path d="M0 88L136 77L188 81L320 75M0 119L92 107L320 125M39 170L141 103L222 81" fill="none" stroke="#cacfaa" strokeWidth="1.6"/>
      <path d="M0 103L109 83L188 91L320 80M0 124L81 137L172 129L238 158L320 147" fill="none" stroke="#506f60" strokeWidth="3"/>
      {across && <g>
        <g transform={reverse?'rotate(180 160 104)':undefined}>
          <path d="M35 117H285M69 106V129M238 106V129" fill="none" stroke="#c0c7ba" strokeWidth="4"/>
          <path d="M62 121H109V133H62ZM210 121H259V133H210Z" fill="#c6c8be"/>
          <path d="M65 124H88V131H65ZM217 124H232V131H217ZM238 124H250V131H238Z" fill="#edeadd" stroke="#67737b"/>
        </g>
        <path d="M36 97H284L294 111H26Z" fill="#3f515d" stroke="#ecf0ed"/>
        <path d="M42 104H278" stroke="#f7f6e7" strokeDasharray="10 6"/>
        <text x="48" y="91" stroke="#32464b" strokeWidth="3" paintOrder="stroke">{reverse?'36':'18'}</text>
        <text x="244" y="91" stroke="#32464b" strokeWidth="3" paintOrder="stroke">{reverse?'18':'36'}</text>
      </g>}
      {oblique && <g transform={leg.name==='基线'?'translate(320 0) scale(-1 1)':undefined}>
        <path d="M38 134L164 80L177 80L84 134Z" fill="#42535d" stroke="#f1f5f2"/>
        <path d="M61 134L171 80" fill="none" stroke="#f7f6e7" strokeDasharray="8 5"/>
      </g>}
      {straight && <>
        <path d="M135 143L154 77H166L185 143Z" fill="#42525e" stroke="white"/>
        <path d="M160 78V116" stroke="white" strokeDasharray="5 4"/>
        <text x="160" y="132" textAnchor="middle" fontWeight="650">36</text>
        <path d="M140 138H154M166 138H180" stroke="white" strokeWidth="4" strokeDasharray="2 2"/>
      </>}
      {left?<g>
        <path d="M0 0H320V22L260 32L37 25L0 35Z" fill="#364759"/>
        <path d="M19 27L263 34L320 24" fill="none" stroke="#afc1ca" strokeWidth="4"/>
        <path d="M0 18L20 24L9 158Q121 166 301 159L312 22H320V182H0Z" fill="#122331"/>
        <path d="M315 163L235 34H245L320 144Z" fill="#c1cbd0" stroke="#596974"/>
      </g>:<g>
        <path d="M69 163Q160 126 251 163Z" fill="#e0e4dd"/>
        <path d="M0 182V0H34L7 157Q160 144 313 157L286 0H320V182Z" fill="#162737"/>
        <path d="M32 0L5 157M288 0L315 157M16 160Q160 147 304 160" fill="none" stroke="#506273" strokeWidth="3"/>
        <path d="M36 182V168H143V182M177 182V168H284V182" fill="#0c1922" stroke="#374b5c"/>
      </g>}
      <rect x="12" y="10" width="63" height="26" rx="5" fill="#0d2133"/>
      <text x="43" y="28" textAnchor="middle">{window}</text>
    </svg>
    <p>{scene}</p>
  </div>
}
