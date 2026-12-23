import { useLayoutEffect, useRef, useState } from 'react'
import { fuelPath } from '../fuelPath'
import { readings, type Panel } from '../panelState'
import { PowerDiagram } from '../PowerDiagram'
import { experiments, prediction } from './systems'
import './systems.css'

const screenState={on:'自检完成',off:'无电',boot:'自检中'}

function Unit({x,y,name,value,on}:{x:number;y:number;name:string;value:string;on:boolean}) {
  return <g transform={`translate(${x} ${y})`} className={on?'live':''}>
    <rect width="184" height="70" x="-92" y="-35" rx="9"/>
    <text y="-5">{name}</text><text y="23">{value}</text>
  </g>
}

function Screens({panel}:{panel:Panel}) {
  const {controls:c}=panel
  const {pfd,mfd,essentialVolts}=readings(panel)
  const main=!!c.Bat,backup=!main && !!c.Standby
  const standby=backup?'供电':c.Standby?'待命':'断开'
  const bus=c.Bus2?'接通':'断开'
  return <svg viewBox="0 0 430 324" role="img"
    aria-label={`备用电池${standby}，主电池${main?'供电':'断开'}。必要母线到主屏 PFD，${screenState[pfd]}。航电 BUS 2 开关${bus}，副屏 MFD ${screenState[mfd]}。`}>
    <g className="wires">
      <path className={main?'live':''} d="M324 80V103H106V126"/>
      <path className={main?'live':''} d="M324 80V126"/>
      <path className={backup?'live':''} d="M60 80V126"/>
      <path className={pfd!=='off'?'live':''} d="M106 196V224"/>
      <path className={mfd!=='off'?'live':''} d="M324 196V224"/>
    </g>
    <Unit x={106} y={45} name="STBY BATT" value={c.Standby?'ARM · '+standby:'OFF · 断开'} on={backup}/>
    <Unit x={324} y={45} name="主电池 BAT" value={main?'接通':'断开'} on={main}/>
    <Unit x={106} y={161} name="必要母线" value={essentialVolts===null?'无电':'有电'} on={essentialVolts!==null}/>
    <Unit x={324} y={161} name="航电 BUS 2" value={'开关'+bus} on={mfd!=='off'}/>
    {[pfd,mfd].map((state,i)=><g key={i} transform={`translate(${14+218*i} 224)`} className="screen">
      <rect width="184" height="88" rx="9"/>
      {state==='on' && (i ? <>
        <path fill="#28563d" d="M7 7H177V81H7Z"/>
        <path stroke="#5289b7" strokeWidth="11" d="M147 7L138 45L153 81" fill="none"/>
      </> : <>
        <path fill="#25588b" d="M7 7H177V44H7Z"/>
        <path fill="#784829" d="M7 44H177V81H7Z"/>
        <path stroke="#fff" d="M7 44H177"/>
      </>)}
      {state==='boot' && <path stroke="var(--mint)" strokeWidth="4" strokeDasharray="19 5" d="M34 44H150"/>}
      <text x="92" y="33">{i?'副屏 MFD':'主屏 PFD'}</text>
      <text x="92" y="70">{screenState[state]}</text>
    </g>)}
  </svg>
}

function Engine({panel}:{panel:Panel}) {
  const fuel=fuelPath(panel)
  const {rpm}=readings(panel)
  const start=panel.controls.Key===4 && !!panel.controls.Bat
  const key=start?'START':panel.controls.Key===3?'BOTH':'OFF'
  const state={stopped:'静止',cranking:'带转',firing:'短暂燃烧',running:'持续运转',coasting:'惯性转动'}[panel.engine]
  const flow=fuel.flow?.toFixed(1)
  return <svg viewBox="0 0 430 324" role="img"
    aria-label={`主电池接通，钥匙 ${key}，起动机${start?'带转':'未带转'}。发动机${state}，靠转动驱动磁电机。混合比${fuel.feed?'允许供油':'切断'}，转速 ${rpm} RPM，燃油流量 ${flow} GPH。`}>
    <g className="wires">
      {[start,!!rpm,fuel.feed].map((active,i)=><g key={i} transform={`translate(198 ${44+i*78})`}>
        <path className={active?'live':''} d="M0 0H30"/>
        <path className={active?'live':''} strokeDasharray="none" d="M20 -9L30 0L20 9"/>
      </g>)}
    </g>
    <Unit x={106} y={44} name="BAT 接通" value={'钥匙 '+key} on={start}/>
    <Unit x={324} y={44} name="起动机" value={start?'带转':key==='BOTH'?'退出':'静止'} on={start}/>
    <Unit x={106} y={122} name="发动机" value={state} on={!!rpm}/>
    <Unit x={324} y={122} name="磁电机" value={rpm?'受发动机驱动':'静止'} on={!!rpm}/>
    <Unit x={106} y={200} name={'油箱 '+fuel.tank} value={fuel.open?'切断阀打开':'切断阀关闭'} on={fuel.open}/>
    <Unit x={324} y={200} name="混合比红杆" value={fuel.feed?'允许供油':'切断'} on={fuel.feed}/>
    <g className="screen">
      <rect x="14" y="243" width="402" height="72" rx="9"/>
      <text x="106" y="269">转速 RPM</text><text x="106" y="302">{rpm}</text>
      <text x="309" y="269">燃油流量 FFLOW</text><text x="309" y="302">{flow} GPH</text>
    </g>
  </svg>
}

export default function SystemLab({initial='power'}:{initial?:keyof typeof experiments}) {
  const [topic,setTopic]=useState(initial)
  const [index,setIndex]=useState(0)
  const [answers,setAnswers]=useState<string[]>([])
  const [compare,setCompare]=useState(false)
  const [detail,setDetail]=useState(false)
  const area=useRef<HTMLDivElement>(null)
  const task=useRef<HTMLDivElement>(null)
  const circuit=useRef<HTMLDivElement>(null)
  const trial=experiments[topic][index]
  const {before,after,question,options,reason,evidence}=trial
  const [guess,why,check]=answers
  const panel=guess && !compare?after:before
  const {pfd,mfd,rpm,flow}=readings(panel)
  const result=prediction(trial)
  const step=why?evidence:reason
  const choices=!guess?options:(index+answers.length)%2?[step.other,step.answer]:[step.answer,step.other]

  useLayoutEffect(()=>{
    if (answers.length) task.current?.scrollIntoView({block:'nearest'})
  },[answers])
  useLayoutEffect(()=>{
    if (detail) circuit.current?.scrollIntoView({block:'nearest'})
  },[detail])

  function reset(i:number) {
    setIndex(i)
    setAnswers([])
    setCompare(false)
    setDetail(false)
    area.current?.focus({preventScroll:true})
    area.current?.scrollIntoView({block:'nearest'})
  }

  return <div className="system-lab">
    <div className="sys-tabs" role="group" aria-label="系统实验">
      {(['power','engine'] as const).map(id=><button key={id} aria-pressed={topic===id}
        onClick={()=>{if (id!==topic) { setTopic(id);reset(0) }}}>{id==='power'?'双屏供电':'供油与点火'}</button>)}
    </div>
    <div className="sys-layout" ref={area} tabIndex={-1}>
      <div className="sys-figure">
        {topic==='power'?<Screens panel={panel}/>:<Engine panel={panel}/>}
        <p>{topic==='power'?'STBY BATT 是备用电池。图中只画电池供电，省略 BUS 1、风扇等支路。':
          '模拟冷机，双油箱有油，电泵关闭。FFLOW 显示当前流量，不包含此前预注的燃油。'}</p>
      </div>
      <div className="sys-task" ref={task}>
        <div className="kicker">教学简图　{index+1} / {experiments[topic].length}　{check?'回看':guess?'变化后':'先预测'}</div>
        <h2>{question}</h2>
        <div role="status">
          {guess && <p><b className={guess===result?'right':''}>{guess===result?'预测相符':'你选了「'+guess+'」'}</b>观察结果是{result}。</p>}
          {why && <p><b className={why===reason.answer?'right':''}>{why===reason.answer?'解释相符':'再看路径'}</b>{reason.feedback}</p>}
          {check && <p><b className={check===evidence.answer?'right':''}>{check===evidence.answer?'证据选对了':'还缺证据'}</b>{evidence.feedback}</p>}
        </div>
        {!check && <>
          {guess && <h3>{why?'还要核对什么？':'哪条解释说得通？'}</h3>}
          <div className="sys-options">
            {choices.map((choice,i)=><button key={i} onClick={()=>setAnswers([...answers,choice])}>{choice}</button>)}
          </div>
        </>}
        <div className="sys-actions">
          {guess && <button onClick={()=>reset(index)}>再试一次</button>}
          <button onClick={()=>reset((index+1)%experiments[topic].length)}>换一题</button>
        </div>
        {check && <div className="sys-review" role="group" aria-label="对比实验">
          {[true,false].map(previous=><button key={String(previous)} aria-pressed={compare===previous}
            onClick={()=>setCompare(previous)}>{previous?'变化前':'变化后'}</button>)}
          {topic==='power' && <button aria-expanded={detail} onClick={()=>setDetail(!detail)}>
            {detail?'收起':'查看'}供电路径图
          </button>}
          <p aria-live="polite">{topic==='power' ? `主屏${screenState[pfd]} · 副屏${screenState[mfd]}` :
            `${rpm} RPM · FFLOW ${flow?.toFixed(1)} GPH`}</p>
        </div>}
      </div>
    </div>
    {detail && <div className="sys-circuit" ref={circuit}>
      <p>{compare?'变化前':'变化后'}　实线表示供电，虚线表示这条路径未供电。<span>左右滑动查看完整电路。</span></p>
      <div tabIndex={0} role="region" aria-label="供电路径图"><PowerDiagram panel={panel}/></div>
    </div>}
  </div>
}
