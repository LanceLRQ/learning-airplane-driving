import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ReactNode, type RefCallback } from 'react'
import { Moon, SlidersHorizontal, Sun, Sunset } from 'lucide-react'

export const lightNames={day:'日间',dusk:'黄昏',night:'夜间'}
export const qualityNames={performance:'性能',standard:'标准',high:'高画质'}
export const renderScale={
  performance:{dpr:.875,shadow:1024},
  standard:{dpr:1,shadow:2048},
  high:{dpr:1.5,shadow:3072}
}
type Light=keyof typeof lightNames
type Quality=keyof typeof qualityNames
export type Display={light:Light;quality:Quality}
type Settings=Display & {turn:'auto'|'off'}
const defaults:Settings={light:'day',quality:'standard',turn:'auto'}
const DisplayContext=createContext<Settings & {change:(next:Partial<Settings>)=>void;clear:()=>void;unsaved:boolean;interrupted:boolean;watchViewport:RefCallback<HTMLElement>}>({
  ...defaults,change:()=>{},clear:()=>{},unsaved:false,interrupted:false,watchViewport:()=>{}
})
export const useCockpitDisplay=()=>useContext(DisplayContext)

type Props={aircraft:'c172'|'a320'|'737';night?:boolean;children:ReactNode}
export function CockpitDisplay({aircraft,night,children}:Props) {
  const key='learning-airplane-driving:display:'+aircraft+':'
  const [settings,set]=useState<Settings>(()=>{
    try {
      const light=localStorage.getItem(key+'light')
      const quality=localStorage.getItem(key+'quality')
      return {
        light:light==='dusk' || light==='night' && aircraft!=='c172'?light:'day',
        turn:localStorage.getItem(key+'turn')==='off'?'off':'auto',
        quality:quality==='high' || quality==='performance'?quality:'standard'
      }
    } catch {return defaults}
  })
  const [unsaved,warn]=useState(false)
  const [graphics,setGraphics]=useState<'active'|'lost'|'restored'>('active')
  const interrupted=graphics!=='active'
  const dialog=useRef<HTMLDialogElement>(null)
  // 丢失和恢复事件不冒泡。在座舱视区捕获，可覆盖画布刚创建、模型仍在加载的时段。
  const watchViewport=useCallback((node:HTMLElement|null)=>{
    if(!node) return
    const lost=(event:Event)=>{event.preventDefault();setGraphics('lost')}
    const restored=()=>setGraphics('restored')
    node.addEventListener('webglcontextlost',lost,true)
    node.addEventListener('webglcontextrestored',restored,true)
    return ()=>{
      node.removeEventListener('webglcontextlost',lost,true)
      node.removeEventListener('webglcontextrestored',restored,true)
      setGraphics('active')
    }
  },[])
  useLayoutEffect(()=>{
    if(!interrupted) return
    const node=dialog.current!
    node.showModal()
    node.focus()
    return ()=>node.close()
  },[interrupted])
  // C172 的夜间开关沿用原进度档，清除偏好后不能从另一份记录恢复夜间。
  const light=night?'night':settings.light
  function change(updates:Partial<Settings>) {
    const next={...settings,...updates}
    if(aircraft==='c172' && next.light==='night') next.light='day'
    set(next)
    try {
      if(next.light!==settings.light) localStorage.setItem(key+'light',next.light)
      if(next.quality!==settings.quality) localStorage.setItem(key+'quality',next.quality)
      if(next.turn!==settings.turn) localStorage.setItem(key+'turn',next.turn)
    } catch {warn(true)}
  }
  function clear() {
    try {
      localStorage.removeItem(key+'light')
      localStorage.removeItem(key+'quality')
      localStorage.removeItem(key+'turn')
      set(defaults)
      warn(false)
    } catch {warn(true)}
  }
  return <DisplayContext value={{...settings,light,change,clear,unsaved,interrupted,watchViewport}}>
    {children}
    {interrupted && <dialog ref={dialog} tabIndex={-1} aria-label="三维画面中断" onCancel={e=>e.preventDefault()}>
      <h2>座舱已暂停</h2>
      <p role="alert">{graphics==='lost'?'三维画面中断，已暂停。正在等待浏览器恢复图形设备。':'三维画面已恢复，可以从原处继续。'}</p>
      <p><a href="#/">返回学习首页</a></p>
      <button className="primary" disabled={graphics==='lost'} onClick={()=>setGraphics('active')}>继续练习</button>
    </dialog>}
  </DisplayContext>
}

export function DisplaySettings({saveNight}:{saveNight?:(night:boolean)=>void}) {
  const {light,quality,turn,change,unsaved}=useCockpitDisplay()
  const night=light==='night'
  function select(next:Light) {
    change({light:next})
    if(night!==(next==='night')) saveNight?.(next==='night')
  }
  const toggle=night?'切换日间':'切换夜间'
  return <>
    <button className={saveNight?'text':'tool'} aria-label={saveNight?'夜间':night?'日间':'夜间'}
      aria-pressed={saveNight?night:undefined} title={toggle} onClick={()=>select(night?'day':'night')}>
      {night?<Sun/>:<Moon/>}{saveNight && toggle}
    </button>
    <div onKeyDown={e=>{
      if(e.key==='Escape' && e.currentTarget.querySelector(':popover-open')) e.stopPropagation()
    }}>
      <button className="tool display-toggle" aria-label="画面设置" popoverTarget="display-settings"
        title={'画面设置 · '+lightNames[light]+' · '+qualityNames[quality]}><SlidersHorizontal/><span>画面</span></button>
      <div popover="auto" id="display-settings">
        <div role="radiogroup" aria-labelledby="display-light">
          <span id="display-light">光照</span>
          <div>{(['day','dusk','night'] as const).map(id=>{
            const Icon={day:Sun,dusk:Sunset,night:Moon}[id]
            return <label key={id}>
              <input type="radio" name="light" checked={light===id} onChange={()=>select(id)}/>
              <Icon/>{lightNames[id]}
            </label>
          })}</div>
        </div>
        <div role="radiogroup" aria-labelledby="display-quality">
          <span id="display-quality">画质</span>
          <div>{(['performance','standard','high'] as const).map(id=>
            <label key={id}>
              <input type="radio" name="quality" checked={quality===id} onChange={()=>change({quality:id})}/>
              {qualityNames[id]}
            </label>
          )}</div>
        </div>
        <div role="radiogroup" aria-labelledby="display-turn">
          <span id="display-turn">转头过渡</span>
          <div>{(['auto','off'] as const).map(id=>
            <label key={id}>
              <input type="radio" name="turn" checked={turn===id} onChange={()=>change({turn:id})}/>
              {id==='auto'?'跟随系统':'关闭过渡'}
            </label>
          )}</div>
        </div>
        {unsaved && <small role="status">本机保存失败，画面设置仅本次有效。</small>}
      </div>
    </div>
  </>
}
