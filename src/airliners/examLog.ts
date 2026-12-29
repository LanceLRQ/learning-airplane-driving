import { airlinerReviewHash, clearTaskBookmark, saveTaskBookmark } from '../taskBookmark'

export const kinds={solo:'独立',guided:'带练',retry:'补练'}

// 只共享存储格式。各机型自己核对情景、重放输入并判分。
export function createExamLog<Id extends string,Action>(model:'737'|'a320',cases:{id:Id;title?:string}[],replay:(id:Id,actions:Action[],legacy:boolean)=>{passed:boolean}) {
  const examPrefix='learning-airplane-driving:'+model+':exam:v1:'
  type ExamEntry={id:Id;kind:keyof typeof kinds;actions:Action[];retryFrom?:Id}
  type ExamRecord=ExamEntry & {date:number;key:string;passed:boolean;legacy:boolean}

  // 只复用上次读到的同机型、同版本原文的判分。操作数组仍是本次解析的独立副本。
  let scores=new Map<string,boolean>()
  function loadExams(storage?:Pick<Storage,'key'|'length'|'getItem'>) {
    const next=new Map<string,boolean>()
    const records:ExamRecord[]=[]
    let warning=''
    try {
      const store=storage??localStorage
      for(let i=0;i<store.length;i++) {
        const key=store.key(i)
        if(!key?.startsWith(examPrefix)) continue
        try {
          const raw=store.getItem(key)!
          const data=JSON.parse(raw)
          if(!cases.some(item=>item.id===data.id)||typeof data.kind!=='string'||!Object.hasOwn(kinds,data.kind)||
            !Number.isSafeInteger(data.date)||data.date<=0||!Array.isArray(data.actions)) throw Error()
          const legacy=data.rules===undefined
          if(!legacy&&data.rules!==2) throw Error()
          const passed=scores.get(raw)??replay(data.id,data.actions,legacy).passed
          next.set(raw,passed)
          // 只有同类 A/B 补练可指回原题。缺失或无效的来源不影响原卷判分。
          const retryFrom=data.kind==='retry'?cases.find(item=>item.id===data.retryFrom&&item.id!==data.id&&
            item.id.slice(0,-1)===data.id.slice(0,-1))?.id:undefined
          records.push({...data,key,passed,legacy,retryFrom})
        } catch {warning='部分考卷损坏，已跳过。'}
      }
    } catch {warning='本机存储不可用，无法读取考卷。'}
    scores=next
    return {records:records.sort((a,b)=>b.date-a.date),warning}
  }

  function saveExam(entry:ExamEntry,storage?:Storage) {
    try {
      const date=Date.now()
      const key=examPrefix+entry.id+':'+entry.kind+':'+date+':'+Math.random().toString(36).slice(2)
      const store=storage??localStorage
      store.setItem(key,JSON.stringify({...entry,date,rules:2}))
      if(!storage) saveTaskBookmark(model,airlinerReviewHash(model,entry.id,key),'复盘 · '+(cases.find(item=>item.id===entry.id)?.title??entry.id))
      return ''
    } catch {return '本次考卷未保存，请检查浏览器存储权限或剩余空间。'}
  }

  function clearExams(storage?:Storage) {
    try {
      const store=storage??localStorage
      if(!storage) clearTaskBookmark(model,href=>href.startsWith('#/cockpit/'+model+'/review/')||href.startsWith('#/cockpit/'+model+'/exam/'))
      for(let i=store.length-1;i>=0;i--) {
        const key=store.key(i)
        if(key?.startsWith(examPrefix)) store.removeItem(key)
      }
      return ''
    } catch {return '无法清理考卷，请检查本机存储权限。'}
  }
  return {examPrefix,loadExams,saveExam,clearExams}
}
