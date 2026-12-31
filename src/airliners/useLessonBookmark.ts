import { createContext, useContext, useEffect } from 'react'
import { airlinerTaskRoute, lessonDestination, lessonNames, saveTaskBookmark, type Airliner, type LessonGroup } from '../taskBookmark'

const stageNames:Record<string,string>={dual:'双发启动',after:'启动后检查',parking:'转入短停',post:'启动后检查',turn:'停稳与短停',secure:'离机断电'}

export const AirlinerTaskContext=createContext<ReturnType<typeof airlinerTaskRoute>>(undefined)
export function useAirlinerTask() {return useContext(AirlinerTaskContext)}

export function useLessonBookmark(model:Airliner,group:LessonGroup,id:string,complete:boolean,
  titles:Record<string,string|{title:string}>,stage?:string,active=true) {
  useEffect(()=>{
    if(!active) return
    const href=lessonDestination(model,group,id,complete,stage)
    const target=airlinerTaskRoute(href)!
    const name=target.group==='exam'||target.group==='review'?'独立考核':lessonNames[target.group]
    const variant=model==='a320'&&(group==='modes'||group==='avionics')
    const key=variant?target.question.slice(0,-2):target.question
    const item=target.group===group?titles[key]:undefined
    const title=typeof item==='string'?item:item?.title
    const question=title&&title.trim()+(variant?' '+target.question.at(-1)+' 组':'')
    saveTaskBookmark(model,href,[name,question,target.stage&&stageNames[target.stage]].filter(Boolean).join(' · '),
      target.group==='exam'?'lesson':undefined)
  },[model,group,id,complete,stage,active,titles])
}
