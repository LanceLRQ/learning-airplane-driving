import { useLayoutEffect } from 'react'

export default function ManualTitle({title}:{title:string}) {
  useLayoutEffect(()=>{
    const before=document.title
    document.title=title+' · 左座课堂'
    return ()=>{document.title=before}
  },[title])
  return null
}
