import { afterEach, expect, it, vi } from 'vitest'
import { airlinerCourses, c172History, pendingExam, loadHomeExams, readAircraft, selectAircraft } from './homeStudy'

function storage(values:Record<string,string>={}) {
  const entries=new Map(Object.entries(values))
  vi.stubGlobal('localStorage',{
    ...values,
    get length(){return entries.size},
    key:(i:number)=>[...entries.keys()][i],
    getItem:(key:string)=>entries.get(key)??null,
    setItem:(key:string,value:string)=>entries.set(key,value)
  })
  return entries
}
afterEach(()=>vi.unstubAllGlobals())

it('未知机型回到 C172，保存当前选择，拒存时仍能选机',()=>{
  storage({'learning-airplane-driving:home-aircraft':'legacy'})
  expect(readAircraft()).toBe('c172')
  selectAircraft('a320')
  expect(readAircraft()).toBe('a320')
  vi.stubGlobal('localStorage',{getItem(){throw Error()},setItem(){throw Error()}})
  selectAircraft('737')
  expect(readAircraft()).toBe('737')
  expect(airlinerCourses('737').filter(x=>x.done)).toHaveLength(0)
})

it('四个直达情景仅使用本机型、本题组的带练或无提示核对标记',()=>{
  storage({
    'learning-airplane-driving:a320:power:available':'solo',
    'learning-airplane-driving:a320:avionics:route:B:guided':'1',
    'learning-airplane-driving:a320:modes:manual:A:guided':'bad',
    'learning-airplane-driving:737:modes:ap:guided':'passed',
    'learning-airplane-driving:737:modes:ap:solo':'passed',
  })
  expect(airlinerCourses('a320').map(c=>c.done)).toEqual([true,false,false,false])
  expect(airlinerCourses('737').map(c=>c.done)).toEqual([false,false,false,true])
})

it('最近一次通过不会抹掉另一题错项，同题通过会清掉旧错项',()=>{
  const attempt={date:20,duration:0,mistakes:[],passed:true}
  const history=c172History([{...attempt,paper:'altA'},
    {...attempt,paper:'charge',date:12,passed:false,mistakes:['主开关 · ALT']},
    {...attempt,paper:'altA',date:5,passed:false,mistakes:['校表']}])
  expect(history.recent?.title).toBe('校表 · A')
  expect(history.review?.link?.href).toBe('#/cockpit/drill/charge/Alt')
  expect(c172History([{...attempt,paper:'charge'}, {...attempt,paper:'charge',date:2,passed:false,mistakes:['主开关 · ALT']}]).review).toBeUndefined()
})

it('冷舱旧卷可按错项补练，不认识的旧标题只展示原文',()=>{
  const attempt={paper:'cold' as const,date:15,duration:1,mistakes:['停车与油路'],passed:false}
  expect(c172History([attempt]).review?.link?.href).toBe('#/cockpit/drill/cold/2')
  expect(c172History([{...attempt,mistakes:['旧标题']}]).recent?.mistakes).toEqual(['旧标题'])
  expect(c172History([{...attempt,mistakes:['旧标题']}]).review?.link).toBeUndefined()
})

it.each(['a320','737'] as const)('%s 只回看本机有效考卷，按原规则取交卷时仍缺的证据',async id=>{
  const prefix='learning-airplane-driving:'+id+':exam:v1:'
  storage({[prefix+'old']:JSON.stringify({id:'ground-B',date:100,kind:'solo',actions:[]}),[prefix+'bad']:'{'})
  const exams=await loadHomeExams(id)
  expect(exams.recent?.title).toMatch(/地面整套 B/)
  expect(exams.review?.mistakes[0]).toBeTruthy()
  expect(exams.warning).toContain('损坏')
})

it('综合卷与冷舱、专项按日期比较，损坏记录保留',async()=>{
  const prefix='c172.integration.v1:',key='623ab5a0-5920-47aa-b205-989b90d4c010'
  storage({[prefix+key]:JSON.stringify({id:'com2-b',date:21,passed:false,kind:'independent',events:[{at:0,input:{type:'submit'}}]}),[prefix+'bad']:'{'})
  const integrated=await loadHomeExams('c172')
  const mark={paper:'charge' as const,date:20,duration:0,mistakes:[],passed:true}
  expect(c172History([mark],integrated).recent?.link?.href).toBe('#/cockpit/review/'+key)
  expect(c172History([{...mark,date:22}],integrated).recent?.title).toBe('恢复发电')
  expect(c172History([{...mark,date:22}],integrated).review?.mistakes[0]).toBeTruthy()
  expect(integrated.warning).toContain('损坏')
})

it('同题独立通过消除此前带练或补练失败，带练通过仍需独立重做',()=>{
  const pass={id:'ground-A',kind:'solo',passed:true,date:10}
  for(const kind of ['guided','retry']) {
    const failure={...pass,kind,passed:false,date:1}
    expect(pendingExam([pass,failure],'solo')).toBeUndefined()
    const soloFailure={...failure,kind:'solo'}
    expect(pendingExam([{...pass,kind},soloFailure],'solo')).toEqual(soloFailure)
    expect(pendingExam([{...pass,id:'modes-A'},failure],'solo')).toEqual(failure)
  }
})
