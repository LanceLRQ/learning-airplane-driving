import type { FlightLesson } from './course'
import { setup } from './setup'
import { taxi } from './taxi'
import { briefing } from './briefing'
import { takeoff } from './takeoff'
import { climb } from './climb'
import { turns } from './turns'
import { mission } from './mission'
import { pattern } from './pattern'
import { final } from './final'
import { goaround } from './goaround'
import { landing } from './landing'
import { parking } from './parking'
import { circuit } from './circuit'

const firstLessons:FlightLesson[]=[setup,taxi,briefing,takeoff,climb,mission,turns]
const localLessons:FlightLesson[]=[pattern,final,goaround,landing,parking,circuit]

export const lessonGroups=[
  {title:'分段飞行任务',items:firstLessons},
  {title:'本场起落',items:localLessons}
].map(({title,items})=>({
  title,
  items:items.map((lesson,i)=>{
    // 冷舱启动沿用原伴学，占初次飞行组的 02。选练不接在主课之后。
    const slot=items===firstLessons && i>0?i+2:i+1
    const number=lesson===turns?'选练':String(slot).padStart(2,'0')
    const following=items[i+1]
    const next=lesson===setup?{title:'冷舱启动',href:'#'}:following && following!==turns?
      {title:following.title,href:'#flight/'+following.id}:undefined
    return {...lesson,number,next}
  })
}))

export const lessons=lessonGroups.flatMap(group=>group.items)
