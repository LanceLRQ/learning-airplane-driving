import { examCases, replayExam, type ExamAction, type ExamId } from './exam'

export const examPrefix='learning-airplane-driving:a320:exam:v1:'
export const kinds={solo:'独立',guided:'带练',retry:'补练'}
export type ExamEntry={id:ExamId;kind:keyof typeof kinds;actions:ExamAction[]}
export type ExamRecord=ExamEntry & {date:number;key:string;passed:boolean}

export function loadExams(storage?:Storage) {
  const records:ExamRecord[]=[]
  let warning=''
  try {
    const store=storage??localStorage
    for(let i=0;i<store.length;i++) {
      const key=store.key(i)
      if(!key?.startsWith(examPrefix)) continue
      try {
        const data=JSON.parse(store.getItem(key)!)
        if(!examCases().some(item=>item.id===data.id)||typeof data.kind!=='string'||!Object.hasOwn(kinds,data.kind)||
          !Number.isSafeInteger(data.date)||data.date<=0||!Array.isArray(data.actions)) throw Error()
        const {passed}=replayExam(data.id,data.actions)
        records.push({...data,key,passed})
      } catch {warning='部分考卷损坏，已跳过。'}
    }
  } catch {warning='本机存储不可用，无法读取考卷。'}
  return {records:records.sort((a,b)=>b.date-a.date),warning}
}

export function saveExam(entry:ExamEntry,storage?:Storage) {
  try {
    const date=Date.now()
    const key=examPrefix+entry.id+':'+entry.kind+':'+date+':'+Math.random().toString(36).slice(2)
    const store=storage??localStorage
    store.setItem(key,JSON.stringify({...entry,date}))
    return ''
  } catch {return '本次考卷未保存，请检查浏览器存储权限或剩余空间。'}
}

export function clearExams(storage?:Storage) {
  try {
    const store=storage??localStorage
    for(let i=store.length-1;i>=0;i--) {
      const key=store.key(i)
      if(key?.startsWith(examPrefix)) store.removeItem(key)
    }
    return ''
  } catch {return '无法清理考卷，请检查本机存储权限。'}
}
