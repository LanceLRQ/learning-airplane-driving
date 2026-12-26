import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen } from 'lucide-react'
import ControlAtlas from './ControlAtlas'
import ReadG1000 from './ReadG1000'
import SystemLab from './SystemLab'
import TaxiLesson from './TaxiLesson'
import { navigationTopics, topics } from './topics'
import './handbook.css'

// 保持下层伴学页挂载，查图前的展开状态和阅读位置由浏览器保留。
export default function Handbook() {
  const [hash,setHash]=useState(location.hash)
  const engine=hash==='#systems/engine'
  const red=hash==='#atlas/red'
  const [section,key]=hash.split('/')
  const navigation=Object.entries(navigationTopics).find(([id])=>id===key)?.[1]
  const topic=topics.find(item=>item.hash===(engine?'#systems':red?'#atlas':navigation?section:hash))
  const panel=useRef<HTMLDialogElement>(null)
  const fromGuide=useRef(false)
  useLayoutEffect(()=>{
    function change() {
      if (!topic) fromGuide.current=true
      setHash(location.hash)
    }
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[topic])
  useLayoutEffect(()=>{
    const title=document.title
    const book=panel.current!
    if (!topic) {
      book.close()
      return
    }
    document.title=topic.title+' · 左座课堂'
    if (!book.open) book.showModal()
    book.querySelector('nav')?.focus({preventScroll:true})
    return ()=>{document.title=title}
  },[topic])

  function close() {
    if (fromGuide.current) return history.back()
    history.replaceState(null,'',location.pathname)
    setHash('')
  }

  return <dialog ref={panel} className="handbook" aria-label={topic?.title} onCancel={e=>{e.preventDefault();close()}}>
    {topic && <>
      <div className="book-bar">
        <div>
          <button onClick={close}><ArrowLeft/>回到伴学</button>
          <nav aria-label="实用专题" tabIndex={-1}>
            {topics.map(item=><a key={item.hash} href={item.hash} aria-current={topic===item?'page':undefined}
              onClick={e=>{
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                e.preventDefault()
                // 专题间切换只占用一个历史位置，后退仍可直接回到原步骤。
                history.replaceState(null,'',item.hash)
                setHash(item.hash)
              }}><item.icon/>{item.title}</a>)}
          </nav>
          <a href="/#/courses"><BookOpen/>课程中心</a>
        </div>
      </div>
      {topic.hash==='#atlas' ? <ControlAtlas key={hash} initialQuery={red?'红色那个':navigation?.atlas}/> : <div key={hash} className="topic-page">
        {topic.hash==='#g1000' && <ReadG1000 initial={navigation?.lesson}/>}
        {topic.hash==='#systems' && <SystemLab initial={engine?'engine':'power'}/>}
        {topic.hash==='#taxi' && <TaxiLesson/>}
      </div>}
    </>}
  </dialog>
}
