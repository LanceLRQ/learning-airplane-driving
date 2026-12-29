import { useEffect, useLayoutEffect, useState } from 'react'

type Segment={id:string}

export function useGuide(model:'a320'|'737'|'compare',chapters:Segment[],position:string,chapter?:Segment) {
  const preferences='learning-airplane-driving:companion:'+model+':reading'
  const checks='learning-airplane-driving:'+model+':companion:'
  function read() {
    const done:string[]=[]
    let warning=''
    let saved=''
    let last=''
    try {
      saved=localStorage.getItem(preferences)??''
      last=localStorage.getItem(checks+'last')??''
      for(const step of chapters) {
        const value=localStorage.getItem(checks+step.id)
        if(value==='1') done.push(step.id)
        else if(value!==null) warning='部分自查记录损坏，已跳过。'
      }
    } catch {warning='本机存储不可用，自查进度无法保存。'}
    return {saved,done,warning,last}
  }

  const [progress,setProgress]=useState(read)
  const night=progress.saved.includes('night'),large=progress.saved.includes('large')
  const [warning,warn]=useState('')
  function changePreference(field:'night'|'large',enabled:boolean) {
    function update(saved:string) {
      return ((field==='night'?enabled:saved.includes('night'))?'night':'')+
        ((field==='large'?enabled:saved.includes('large'))?'large':'')
    }
    let saved=update(progress.saved)
    try {
      saved=update(localStorage.getItem(preferences)??'')
      localStorage.setItem(preferences,saved)
    } catch {warn('阅读设置未保存，请检查浏览器存储权限。')}
    setProgress(p=>({...p,saved}))
  }
  useEffect(()=>{
    if(!position) return
    try {
      localStorage.setItem(checks+'last',position)
      setProgress(p=>({...p,last:position}))
    } catch {warn('本机存储不可用，阅读位置无法保存。')}
  },[position])
  useLayoutEffect(()=>{
    const reload=(e:StorageEvent)=>{
      if(!e.key||e.key===preferences||e.key.startsWith(checks)) setProgress(read())
    }
    window.addEventListener('storage',reload)
    setProgress(read())
    return ()=>window.removeEventListener('storage',reload)
  },[checks,preferences])
  const checked=chapter && progress.done.includes(chapter.id)
  function toggle() {
    if(!chapter) return
    try {
      if(checked) localStorage.removeItem(checks+chapter.id)
      else localStorage.setItem(checks+chapter.id,'1')
      setProgress(read())
      warn('')
    } catch {
      const done=checked?progress.done.filter(k=>k!==chapter.id):[...progress.done,chapter.id]
      setProgress({...progress,done})
      warn('本段自查未保存，请检查浏览器存储权限。')
    }
  }
  return {progress,night,setNight:(value:boolean)=>changePreference('night',value),
    large,setLarge:(value:boolean)=>changePreference('large',value),warning,checked,toggle}
}
