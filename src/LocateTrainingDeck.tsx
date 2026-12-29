import SendGuide from './SendGuide'
import { openCockpit } from './openCockpit'
import { lazy, Suspense, useState } from 'react'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { CockpitDisplay, DisplaySettings } from './CockpitDisplay'
import { useFavorites } from './FavoriteControls'
import { locatePool, sampleTargets } from './locateRound'
import { readLocateHistory, locateAircraft, locateHash, locateLevels, extraTargets, allLocateTargets, locateTargets, recordLocate, type LocateAircraft, type LocateLevel } from './locateTraining'
import { locateActions, type LocateAction, type LocateHit } from './locateInputs'
import './locateTraining.css'

const scenes={
  c172:lazy(()=>openCockpit('c172',import('./LocateC172'))),
  a320:lazy(()=>openCockpit('a320',import('./LocateAirliner').then(m=>({default:m.LocateAirbus})))),
  '737':lazy(()=>openCockpit('737',import('./LocateAirliner').then(m=>({default:m.LocateBoeing}))))
}
export type LocateSceneProps={target:string;question:number;action:LocateAction;accept:(hit:LocateHit)=>void;locked:boolean}

const ranges={basic:'基础四题',all:'全部重点',favorites:'收藏可练',missed:'未解决项'}
type Range=keyof typeof ranges|'single'

export default function LocateTraining({aircraft,target,independent,single}:{single?:boolean;aircraft:LocateAircraft;target?:string;independent?:boolean}) {
  const [level,setLevel]=useState<LocateLevel>(independent?'independent':'beginner')
  const [action,setAction]=useState<LocateAction>('press')
  const [step,setStep]=useState(0),[round,setRound]=useState(0)
  const [passed,setPassed]=useState(false),[message,report]=useState(''),[unsaved,warn]=useState(false)
  const [night,setNight]=useState(false)
  const solo=(single?allLocateTargets(aircraft):extraTargets[aircraft]).find(t=>t.id===target)
  const stars=useFavorites(aircraft)
  const pool=locatePool(aircraft,stars,[...readLocateHistory(aircraft),...readLocateHistory(aircraft,undefined,true)])
  const [range,setRange]=useState<Range>(solo?'single':'basic')
  const [list,setList]=useState(()=>solo?[solo]:locateTargets[aircraft])
  const [firstPass,setFirstPass]=useState(0)
  const start=range==='basic'?Math.max(0,list.findIndex(t=>t.id===target)):0
  const finished=step===list.length
  const current=list[(start+Math.min(step,list.length-1))%list.length]
  const setup=current.setup??(aircraft==='c172'?'发动机停转，主电池与双屏已接通':
    aircraft==='737'?'固定仪表样例，电瓶护盖已合上':'固定仪表样例，一号电瓶显示 OFF')
  const labels=aircraft==='c172' && current.setup?{...locateActions,press:'点按 / 按住',right:'右转 / 推入'}:
    current.id==='grd-pwr'?{...locateActions,left:'向 OFF 拨',right:'向 ON 拨'}:locateActions
  const Scene=scenes[aircraft]
  function reset(next:LocateLevel,scope=range) {
    if(scope!=='single' && !pool[scope].length) scope='all'
    if(scope==='single' && solo) setList([solo])
    else if(scope==='basic') setList(pool.basic)
    else if(scope!=='single') setList(sampleTargets(pool[scope]))
    setRange(scope)
    setFirstPass(0)
    setLevel(next);setRound(n=>n+1);setStep(0);setPassed(false);setAction('press');report('')
  }
  function accept(hit:LocateHit) {
    if(passed || finished) return
    const correct=hit.id===current.id && hit.success
    const first=message===''
    if(correct && first) setFirstPass(n=>n+1)
    if(!recordLocate({aircraft,target:current.id,level,correct,first,at:Date.now()})) warn(true)
    setPassed(correct)
    report(hit.feedback+'。'+(correct?'已核对。':'请核对实物和操作方向，再试一次。'))
  }
  return <CockpitDisplay aircraft={aircraft} night={night}>
    <div className="app air-deck locate-deck">
      <header><a className="brand" href="#/courses"><ArrowLeft/>课程中心</a>
        <nav aria-label="定位训练机型">{(Object.keys(locateAircraft) as LocateAircraft[]).map(id=>
          <a key={id} aria-current={id===aircraft?'page':undefined} href={locateHash(id)}>{locateAircraft[id]}</a>)}</nav>
        <div className="tools"><DisplaySettings saveNight={aircraft==='c172'?setNight:undefined}/></div>
      </header>
      <main>
        <Suspense fallback={<div className="viewport placeholder" role="status">正在加载三维座舱</div>}>
          <Scene target={current.id} question={round*4+Math.min(step,list.length-1)} action={action} accept={accept} locked={passed||finished}/>
        </Suspense>
        <aside><div className="air-rail locate-rail">
          <h1>控件定位训练</h1>
          <label>练习范围<select value={range} onChange={e=>reset(level,e.target.value as Range)}>
            {solo && <option value="single">单项练习</option>}
            {(Object.keys(ranges) as (keyof typeof ranges)[]).map(key=>
              <option key={key} value={key} disabled={!pool[key].length}>{ranges[key]}{key!=='basic'?' · '+pool[key].length:''}</option>)}
          </select></label>
          <label>提示等级<select value={level} onChange={e=>reset(e.target.value as LocateLevel)}>
            {Object.entries(locateLevels).map(([id,name])=><option key={id} value={id}>{name}</option>)}
          </select></label>
          {finished?<><h2>本轮已完成</h2><p>已在{locateAircraft[aircraft]}座舱核对 {list.length} 个目标。</p>
            <p>首次找对 {firstPass} · 纠正后通过 {list.length-firstPass}</p>
            <SendGuide aircraft={aircraft} control={list.length===1?current.card:undefined}/>
            {range!=='single' && !pool[range].length?<button className="primary" onClick={()=>reset(level,'all')}>改练全部重点</button>:
              <button className="primary" onClick={()=>reset(level)}>再练一轮</button>}</>:<>
            <div className="locate-question">
              <small>目标 {step+1} / {list.length}</small>
              <h2>{level==='independent'?'根据现象找控件':level==='beginner'?current.name+' · '+current.mark:current.mark}</h2>
              {setup && <small>初态　{setup}</small>}
              <p>{level==='independent'?current.symptom:current.goal}</p>
              {level==='beginner' && <p className="locate-region">区域　{current.region}</p>}
            </div>
            <div role="group" aria-label="实物操作" className="air-motion">{(Object.keys(locateActions) as LocateAction[]).map(id=>
              <button key={id} aria-pressed={action===id} disabled={passed} onClick={()=>setAction(id)}>{labels[id]}</button>)}</div>
            <p role="status" className={passed?'air-met':'air-result'}>{message}</p>
            {passed && <button className="primary" onClick={()=>{
              setStep(n=>n+1);setPassed(false);setAction('press');report('')
            }}>{step+1===list.length?'完成本轮':'下一个目标'}<ChevronRight/></button>}
          </>}
          {unsaved && <small role="alert">本机存储不可用，本次操作仅在当前页面显示。</small>}
          <small>扩展独立通过 {pool.passed} / {extraTargets[aircraft].length} · 基础成绩单独保留</small>
          {level!=='independent' && <details><summary>选择单项练习</summary>
            <div className="locate-list"><a href={locateHash(aircraft)} onClick={e=>{
                if(e.currentTarget.hash===location.hash) reset(level,'basic')
              }}>基础四题</a>
              {allLocateTargets(aircraft).map(t=><a key={t.id} href={locateHash(aircraft,t.id)+'/single'} onClick={e=>{
                if(e.currentTarget.hash===location.hash) reset(level,'single')
              }}>{t.name} · {t.mark}</a>)}
            </div></details>}
          <details><summary>座舱操作</summary><p>先选操作，再点实物。Tab 聚焦视区后，方向键移动准星，Shift 微调，Enter 确认。Home 回正。{aircraft==='c172'?'右键拖动转头。':'拖动转头，方括号依次瞄准不同控件。'}滚轮靠近或拉远。</p></details>
        </div></aside>
      </main>
    </div>
  </CockpitDisplay>
}
