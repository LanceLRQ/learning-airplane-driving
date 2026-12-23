import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen } from 'lucide-react'
import ControlAtlas from './ControlAtlas'
import './handbook.css'

function currentTopic() {
  return location.hash==='#atlas' ? '控件图鉴' : undefined
}

// 保持下层伴学页挂载，查图前的展开状态和阅读位置由浏览器保留。
export default function Handbook() {
  const [topic,setTopic]=useState(currentTopic)
  const panel=useRef<HTMLDialogElement>(null)
  const fromGuide=useRef(false)
  useLayoutEffect(()=>{
    function change() {
      fromGuide.current=true
      setTopic(currentTopic())
    }
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  useLayoutEffect(()=>{
    const title=document.title
    const book=panel.current!
    if (!topic) {
      book.close()
      return
    }
    document.title=topic+' · 左座课堂'
    book.showModal()
    book.querySelector('strong')?.focus({preventScroll:true})
    return ()=>{document.title=title}
  },[topic])

  function close() {
    if (fromGuide.current) return history.back()
    history.replaceState(null,'',location.pathname)
    setTopic(undefined)
  }

  return <dialog ref={panel} className="handbook" aria-label={topic} onCancel={e=>{e.preventDefault();close()}}>
    {topic && <>
      <div className="book-bar">
        <div>
          <button onClick={close}><ArrowLeft/>回到伴学</button>
          <strong tabIndex={-1}>{topic}</strong>
          <a href="/#/courses"><BookOpen/>课程中心</a>
        </div>
      </div>
      <ControlAtlas/>
    </>}
  </dialog>
}
