import { airlinerReviewHash, airlinerTaskRoute, examHash, type Airliner } from './taskBookmark'
import { resolvePart } from './airliners/a320/cockpit'
import { pickPart } from './airliners/737/cockpit'
import type { MistakeAttempt, MistakeCategory, MistakeEvidence } from './mistakeBook'

const jetLessons:Record<Airliner,Record<string,string>>={
  a320:{power:'power/available',prepare:'engines/cold',start:'engines/cold/dual',after:'engines/after',
    parking:'engines/parking',secure:'engines/secure',init:'avionics/init-?',plan:'avionics/route-?',
    radio:'avionics/radio-?',code:'avionics/code-?',heading:'modes/track-?',profile:'modes/profile-?',handover:'modes/manual-?'},
  '737':{power:'power/available',apu:'systems/cold',start:'engines/ready',recover:'engines/right',post:'engines/running',
    turn:'engines/turn',secure:'engines/secure',plan:'avionics/?',radio:'avionics/radio-?',code:'avionics/atc-?',
    nav:'modes/nav',vertical:'modes/vertical',ap:'modes/ap',at:'modes/at'}
}

function category(hint:string,missing:boolean,wrongAnswer:boolean):MistakeCategory {
  if(wrongAnswer&&!missing) return '误读'
  if(/两侧同时预转|另一侧还没有完成分侧核对|本次启动(前|时)|最后一侧关断时尚未/.test(hint)) return '顺序'
  if(/发动机未带转|流量仍未建立|交流供电中断/.test(hint)) return '系统理解'
  if(/^点读|尚未点读|先点读|断开提示.*确认/.test(hint)) return '未确认'
  return missing?'遗漏':'待核对'
}

export async function airlinerMistakes(aircraft:Airliner) {
  const {loadExams,replayExam,examCases}=aircraft==='a320'?await import('./airliners/a320/examLog'):await import('./airliners/737/examLog')
  const {records,warning}=loadExams()
  const papers=examCases()
  const warnings=[warning]
  const attempts:MistakeAttempt[]=[]
  for(const record of records) {
    if(record.kind!=='solo') continue
    const {id,date,passed}=record
    if(date>8.64e15) {warnings.push('部分考卷日期无效，已跳过。');continue}
    const reviewHref=airlinerReviewHash(aircraft,id,record.key)
    const mistakes:MistakeEvidence[]=[]
    if(!passed) {
      const review=replayExam(id,record.actions,record.legacy)
      const variant=id.endsWith('A')?'A':'B'
      function issue(need:{target:string;region:string;hint:string;process?:boolean},group:string,guide:string|undefined,
        step:number,missing:boolean,wrongAnswer:boolean) {
        // 过程偏差的待办会追加补练说明，保留最先触发它的操作帧。
        if(need.process&&mistakes.some(m=>m.targetKey?.startsWith(group+'/')&&need.hint.startsWith(m.title+' '))) return
        let lesson=guide&&jetLessons[aircraft][guide]?.replace('?',variant)
        if(aircraft==='a320'&&guide==='power'&&variant==='B') lesson='power/absent'
        const href='#/cockpit/'+aircraft+'/learn/'+lesson
        const locateHref=reviewHref+'/step/'+step
        const direct=lesson&&airlinerTaskRoute(href)
        mistakes.push({title:need.hint,targetKey:[group,need.target,need.hint].join('/'),category:category(need.hint,missing,wrongAnswer),
          companionChapter:guide,companionControl:aircraft==='a320'?resolvePart(need.target)?.id:pickPart(need.target).item?.id,
          reason:group+' · '+need.region+'。'+need.hint,principle:group===review.title?review.principle:undefined,
          locateHref,step,practiceHref:direct?href:locateHref,practiceLabel:direct?'针对补练':'从复盘时刻补练'})
      }
      review.frames.forEach((frame,i)=>{
        if(frame.outstanding&&frame.issue) issue(frame.issue,frame.title,frame.guide,
          i+1,!!frame.missing,'answer' in frame.action)
      })
      if(review.pending&&!mistakes.some(m=>m.targetKey===[review.title,review.pending!.target,review.pending!.hint].join('/'))) issue(review.pending,review.title,review.guide,0,true,false)
      if(!mistakes.length) mistakes.push({targetKey:review.title+'/'+review.question,title:review.title+' · 尚未完成读回',category:'未确认',reason:review.question,
        companionChapter:review.guide,principle:review.principle,locateHref:reviewHref+'/step/0',practiceHref:reviewHref,practiceLabel:'从复盘时刻补练'})
    }
    attempts.push({paper:id,paperTitle:papers.find(p=>p.id===id)!.title,source:'airliner',
      date,passed,reviewHref,mistakes,retryHref:examHash(aircraft,id)})
  }
  return {attempts,warnings}
}
