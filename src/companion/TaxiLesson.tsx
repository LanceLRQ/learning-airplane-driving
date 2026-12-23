import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Skyhawk } from '../Skyhawk'
import { fields, practice, signs, transfer } from './taxi'
import './taxi.css'

type Sign=keyof typeof signs

function Field({second,focus}:{second:boolean;focus?:Sign}) {
  const id=useId()
  const field=fields[second?1:0]
  const x=second?298:216
  const fork=second?'M298 260Q298 232 278 212L238 172Q222 156 198 156H-10':''
  const right=second?'M298 262Q298 220 340 220H490':'M216 242Q216 196 262 196H490'
  const pavement=`M${x} 60V370 ${right} ${fork}`
  const description=second?'左前方和右侧各有一条支路。路口牌从左到右为黄底左前方箭头 D、黑底 C、黄底 E 右箭头。':
    '飞机在停机位，前方路口右侧有支路。路口牌从左到右为黑底 A、黄底 B 右箭头。'
  return <svg className="taxi-map" viewBox="0 0 480 366" role="img"
    aria-label={`${field.name}，机头向上朝${field.heading}。${description}直行到红底 ${field.runway.join('–')} 牌，先见两条黄实线，再见两条黄虚线。`}>
    <defs>
      <pattern id={id+'grass'} width="42" height="42" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <rect width="21" height="42" fill="#9abb86" opacity=".06"/>
      </pattern>
      <pattern id={id+'slabs'} width="36" height="36" patternUnits="userSpaceOnUse">
        <path d="M36 0H0V36" fill="none" stroke="#384551" opacity=".5"/>
      </pattern>
    </defs>
    <rect width="480" height="366" fill="#334f45"/>
    <rect width="480" height="366" fill={`url(#${id}grass)`}/>
    <g fill="none">
      <path d={pavement} stroke="#273538" strokeWidth="72"/>
      <path d={pavement} stroke="#515d63" strokeWidth="66"/>
      <path d={`M${x-58} 61Q${x-33} 61 ${x-33} 86H${x+33}Q${x+33} 61 ${x+58} 61Z`} fill="#515d63"/>
    </g>
    {!second && <>
      <rect y="292" width="480" height="74" fill="#748086"/>
      <rect y="292" width="480" height="74" fill={`url(#${id}slabs)`}/>
      <path d="M76 292V339M61 339H91M356 292V339M341 339H371M201 339H231" stroke="#ffd149" strokeWidth="3"/>
    </>}
    <g fill="none" stroke="#ffd149" strokeWidth="3.5">
      <path d={`M${x} 62V77 M${x} 116V${second?368:339} ${right} ${fork}`}/>
      <path d={second?'M298 178Q298 220 340 220':'M216 150Q216 196 262 196'}/>
    </g>
    <g transform={`translate(${x} 0)`}>
      <path d="M-33 83H33 M-33 92H33" stroke="#ffda46" strokeWidth="5" strokeDasharray="12 6"/>
      <path d="M-33 101H33 M-33 110H33" stroke="#ffda46" strokeWidth="5"/>
      <g transform="translate(-192 76)" className="taxi-board">
        <rect width="42" height="42" fill="#101419" stroke="#ffcf36" strokeWidth="2"/>
        <text x="21" y="32" fill="#ffcf36">{field.here}</text>
        <rect x="44" width="102" height="42" fill="#c52b2d" stroke="#fff" strokeWidth="1.5"/>
        <text x="95" y="32" fill="#fff">{field.runway.join('–')}</text>
      </g>
      <g transform={`translate(${second?-166:-164} ${second?248:238})`} className="taxi-board" fill="#101419">
        {second && <>
          <rect x="-77" width="76" height="44" fill="#ffcf36"/>
          <path d="M-47 32L-67 12H-50M-67 12V29" stroke="#101419" fill="none" strokeWidth="4.5"/>
          <text x="-23" y="33">{field.exit}</text>
        </>}
        <rect x="1" y="1" width="42" height="42" stroke="#ffcf36" strokeWidth="2"/>
        <text x="22" y="33" fill="#ffcf36">{field.here}</text>
        <rect x="45" width="74" height="44" fill="#ffcf36"/>
        <text x="64" y="33">{second?'E':field.exit}</text>
        <path d="M81 22H109M97 10L109 22 97 34" stroke="#101419" fill="none" strokeWidth="4.5"/>
      </g>
      <g transform="translate(0 326) scale(.68)" color="white" className="taxi-plane"><Skyhawk/></g>
    </g>
    <rect width="480" height="62" fill="#272f37"/>
    <path d="M0 5H480 M0 57H480" stroke="#eff5ef" strokeWidth="2"/>
    <path d="M108 31H372" stroke="white" strokeWidth="3" strokeDasharray="24 16"/>
    {field.runway.map((number,i)=><g key={number} transform={i?'rotate(180 240 31)':''} fill="white">
      <path d="M12 11H51 M12 18H51 M12 25H51 M12 37H51 M12 44H51 M12 51H51" stroke="white" strokeWidth="3.5"/>
      <text transform="translate(71 31) rotate(90)" y="10" fontSize="27">{number}</text>
    </g>)}
    <g transform="translate(414 117)" fill="white">
      <g transform={`rotate(${field.north})`}>
        <path d="M0 -20L-12 17 0 10 12 17Z"/><path d="M0 -12V8L8 13Z" fill="#254139"/>
      </g>
      <text x={second?-34:0} y={second?8:-25} fontSize="22">N</text>
    </g>
    <g stroke="#fff" strokeWidth="3" fill="none" className="taxi-focus">
      {focus==='位置牌' && <rect x="47" y="233" width="54" height="54" rx="5"/>}
      {focus==='方向牌' && <rect x="92" y="233" width="84" height="54" rx="5"/>}
      {focus==='等待线' && <rect x="177" y="75" width="78" height="43" rx="5"/>}
    </g>
  </svg>
}

type Stage='brief'|'turn'|'hold'|'ready'|'observe'|'route'|'reason'|'review'

export default function TaxiLesson() {
  const [stage,setStage]=useState<Stage>('brief')
  const [focus,setFocus]=useState<Sign>('位置牌')
  const [retry,setRetry]=useState(false)
  const [route,setRoute]=useState('')
  const [reason,setReason]=useState('')
  const area=useRef<HTMLDivElement>(null)
  const task=useRef<HTMLDivElement>(null)
  const second=stage==='route' || stage==='reason' || stage==='review'
  const field=fields[second?1:0]
  const quiz={turn:practice[0],hold:practice[1],route:transfer[0],reason:transfer[1]}
  const step=stage==='turn'||stage==='hold'||stage==='route'||stage==='reason'?quiz[stage]:null

  useLayoutEffect(()=>{
    if (stage!=='brief') task.current?.focus({preventScroll:true})
    area.current?.scrollIntoView({block:'start'})
    task.current?.scrollIntoView({block:'nearest'})
  },[stage,retry])

  function answer(choice:string) {
    if (stage==='route') {
      setRoute(choice)
      setStage('reason')
    } else if (stage==='reason') {
      setReason(choice)
      setStage('review')
    } else if (choice===step?.answer) {
      setRetry(false)
      setStage(stage==='turn'?'hold':'ready')
    } else setRetry(true)
  }

  return <div className="taxi-lesson" ref={area}>
    {stage!=='observe' && <div className="taxi-figure">
      <Field second={second} focus={stage==='brief'?focus:stage==='ready'?'等待线':undefined}/>
    </div>}
    <div className="taxi-task" tabIndex={-1} ref={task}>
      <div className="kicker">{stage==='observe'?'MSFS 2024 · 游戏观察':
        `${field.name} · 机头朝${field.heading}　${stage==='brief'?'课前辨认':second?'停稳后回看':'停机位练习'}`}</div>
      {stage==='brief' && <>
        <h2>从停机位看懂滑行标识</h2>
        <div className="taxi-tabs" role="group" aria-label="课前辨认">
          {(Object.keys(signs) as Sign[]).map(name=><button key={name} aria-pressed={focus===name} onClick={()=>setFocus(name)}>{name}</button>)}
        </div>
        <p role="status">{signs[focus]}</p>
        <button className="primary" onClick={()=>setStage('turn')}>停机位练习</button>
      </>}
      {step && <>
        {stage==='hold' && <p><b>方向正确</b>右转是 B。现在换个假设。</p>}
        {stage==='reason' && <p>你选了「{route}」</p>}
        <h2>{step.question}</h2>
        <div className="taxi-choices">
          {step.choices.map(choice=><button key={choice} onClick={()=>answer(choice)}>{choice}</button>)}
        </div>
        {retry && <p role="status"><strong>再看一眼</strong>{step.hint}</p>}
      </>}
      {stage==='ready' && <>
        <h2>等待位置正确</h2>
        <p>图上方是跑道。从机头往前看，整架飞机要留在第一条黄实线之前。</p>
        <button className="primary" onClick={()=>setStage('observe')}>去游戏观察</button>
      </>}
      {stage==='observe' && <>
        <h2>滑行时只看游戏，无需触屏</h2>
        <p>还在停机位时，先记住两个问题。路口的牌上，哪个字母表示当前位置？哪支箭头指向岔路？</p>
        <p>按游戏里的路线观察。若遇到跑道等待线，留意靠近机头的是实线还是虚线。停稳后再回来。</p>
        <button className="primary" onClick={()=>setStage('route')}>已停稳，换图练习</button>
      </>}
      {stage==='review' && <>
        <h2>对照路口和牌面</h2>
        <p>{route===transfer[0].answer?<b>判断正确</b>:<strong>再看方向</strong>}{transfer[0].hint}</p>
        <p>{reason===transfer[1].answer?<b>依据正确</b>:<strong>再看标牌</strong>}{transfer[1].hint}</p>
        <div className="taxi-actions">
          <button onClick={()=>setStage('route')}>重练图二</button>
          <button onClick={()=>{setFocus('位置牌');setStage('brief');task.current?.focus()}}>从头再来</button>
        </div>
      </>}
      <p className="taxi-scope">仅供模拟识图。虚构机场采用美国标识，勿照图滑行。标牌不代表通行许可。</p>
    </div>
  </div>
}
