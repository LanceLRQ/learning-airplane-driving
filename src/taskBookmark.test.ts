import { beforeEach, expect, test, vi } from 'vitest'
import { airlinerReviewHash, airlinerTaskRoute, examHash, lessonDestination, readTaskBookmark, saveTaskBookmark } from './taskBookmark'

beforeEach(()=>{
  const data=new Map<string,string>()
  vi.stubGlobal('localStorage',{getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>data.set(key,value),removeItem:(key:string)=>data.delete(key)})
})

test('只有完成本题才推进，保存稳定题号并保留机型隔离',()=>{
  const a=lessonDestination('a320','avionics','route-B',false)
  const b=lessonDestination('737','avionics','radio-B',true)
  expect(a).toBe('#/cockpit/a320/learn/avionics/route-B')
  expect(b).toBe('#/cockpit/737/learn/avionics/radio-C')
  expect(lessonDestination('a320','avionics','route-B',true)).toBe('#/cockpit/a320/learn/avionics/radio-B')
  saveTaskBookmark('737',b,'航电输入')
  saveTaskBookmark('a320',a,'航电输入')
  expect(readTaskBookmark('a320')?.href).toBe(a)
  expect(readTaskBookmark('737')?.href).toBe(b)
  expect(readTaskBookmark('c172')).toBeUndefined()
  expect(airlinerTaskRoute(a.replace('a320','737'))).toBeUndefined()
  expect(airlinerTaskRoute('#/cockpit/a320/plan')).toBeUndefined()
})

test('双发正式分段和完整考卷不能跨情景或跨机型',()=>{
  expect(airlinerTaskRoute('#/cockpit/a320/learn/engines/cold/dual')).toMatchObject({question:'cold',stage:'dual'})
  expect(airlinerTaskRoute('#/cockpit/737/learn/engines/cold/post')).toMatchObject({question:'cold',stage:'post'})
  expect(airlinerTaskRoute('#/cockpit/a320/learn/engines/air/parking')).toBeUndefined()
  const key='learning-airplane-driving:a320:exam:v1:old-record'
  const link=airlinerReviewHash('a320','ground-B',key)
  expect(airlinerTaskRoute(link)).toMatchObject({question:'ground-B',recordKey:key})
  expect(airlinerTaskRoute(link.replace('/a320/','/737/'))).toBeUndefined()
  expect(airlinerTaskRoute(link+'%')).toBeUndefined()
})

test.each(['a320','737'] as const)('%s 相近条件书签保留本题和原题，独立入口不受影响',model=>{
  const exam='#/cockpit/'+model+'/exam/modes-A'
  const href=examHash(model,'modes-A','modes-B')
  expect(href).toBe(exam+'/retry/modes-B')
  saveTaskBookmark(model,href,'补练 · 模式纠错 A')
  expect(readTaskBookmark(model)?.href).toBe(href)
  expect(airlinerTaskRoute(href)).toMatchObject({aircraft:model,group:'exam',question:'modes-A',retryFrom:'modes-B'})
  expect(airlinerTaskRoute(exam)?.retryFrom).toBeUndefined()
  for(const invalid of ['ground-B','modes-A','modes-C','modes-B/step/1']) {
    expect(airlinerTaskRoute(exam+'/retry/'+invalid)).toBeUndefined()
  }
})

test('两机双发按已核对段重建起点，操作历史和本段取证都从空白开始',async()=>{
  const {resumeEngineRound:airbus}=await import('./airliners/a320/enginesLesson')
  const {resumeEngineRound:boeing}=await import('./airliners/737/engineLesson')
  expect(airbus('cold','dual')).toMatchObject({start:'cold',stage:'dual',seen:{},history:[],complete:false,
    state:{left:{running:false},right:{running:false},bat1:true,bat2:true}})
  expect(airbus('one','dual').state.left.running).toBe(true)
  expect(airbus('air','parking').stage).toBe('fault')
  expect(boeing('cold','post')).toMatchObject({start:'cold',stage:'post',seen:{},history:[],state:{left:{phase:'running'},right:{phase:'running'}}})
  expect(boeing('cold','turn').state.left.gen).toBe(true)
  expect(boeing('cold','secure')).toMatchObject({stage:'secure',parked:true,state:{externalInUse:true}})
  expect(boeing('ready','secure').stage).toBe('start')
})

test('C172 每卷只接受原题的补练项，原题和冷舱小课保持独立入口',async()=>{
  const {avionicsDrillRoute,c172ExamRoute,coldTaskRoute}=await import('./taskBookmark')
  const {assessAvionics,avionicsPanel,cards,targets}=await import('./avionicsExam')
  for(const paper of Object.keys(cards) as (keyof typeof cards)[]) {
    const allowed=assessAvionics({paper,moments:[]},avionicsPanel(paper),0).issues.map(item=>item.target)
    for(const target of Object.keys(targets) as (keyof typeof targets)[]) {
      expect(!!avionicsDrillRoute('#/cockpit/drill/'+paper+'/'+target)).toBe(allowed.includes(target))
    }
  }
  expect(c172ExamRoute('#/cockpit/c172/exam/xpdrB')).toEqual({group:'radio',paper:'xpdrB'})
  expect(c172ExamRoute('#/cockpit/c172/exam/charge')).toEqual({group:'ground',paper:'charge'})
  expect(c172ExamRoute('#/cockpit/c172/exam/toString')).toBeUndefined()
  expect(coldTaskRoute('#/cockpit/c172/cold/3')).toBe(3)
  saveTaskBookmark('c172','#/cockpit/c172/cold/3','理解电源')
  saveTaskBookmark('c172','#/cockpit/a320/learn/power/available','无效')
  expect(readTaskBookmark('c172')?.label).toBe('理解电源')
  saveTaskBookmark('c172','#/cockpit/drill/trackB/vertical','补练 · 纵向')
  expect(readTaskBookmark('c172')?.href).toBe('#/cockpit/drill/trackB/vertical')
})

test('旧卷按实际键定位，跳过已纠正项，清理和拒存后可以继续',async()=>{
  const {firstReviewStep,clearTaskBookmark}=await import('./taskBookmark')
  const {replayExam}=await import('./airliners/a320/exam')
  expect(firstReviewStep(replayExam('ground-A',[{answer:0},{id:'bat-1'},{answer:1}]).frames)).toBe(3)
  expect(firstReviewStep([])).toBe(0)
  const key='learning-airplane-driving:a320:exam:v1:old'
  localStorage.setItem(key,JSON.stringify({id:'modes-B',kind:'solo',date:1,actions:[]}))
  saveTaskBookmark('a320',airlinerReviewHash('a320','modes-B',key),'历史复盘')
  expect(readTaskBookmark('a320')?.href).toBe(airlinerReviewHash('a320','modes-B',key))
  localStorage.removeItem(key)
  expect(readTaskBookmark('a320')).toBeUndefined()
  localStorage.setItem('learning-airplane-driving:task:v1:737','{')
  expect(readTaskBookmark('737')).toBeUndefined()
  clearTaskBookmark('737')
  expect(localStorage.getItem('learning-airplane-driving:task:v1:737')).toBeNull()
  vi.stubGlobal('localStorage',{getItem(){throw Error('denied')},setItem(){throw Error('denied')}})
  saveTaskBookmark('c172','#/cockpit/practice/com1','COM1')
  expect(readTaskBookmark('c172')).toBeUndefined()
})
