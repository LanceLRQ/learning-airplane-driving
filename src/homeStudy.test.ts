import { afterEach, expect, it, vi } from 'vitest'
import { lessonDestination, readTaskBookmark, saveTaskBookmark } from './taskBookmark'
import { emptyProgress } from './progress'
import { readMistakeBook } from './mistakeBook'
import { currentTask, airlinerCourses, c172History, pendingExam, loadHomeExams, readAircraft, selectAircraft } from './homeStudy'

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

it('未交卷的 COM2 排查只按题号恢复，锁定课和临时起点都不能覆盖可学课',()=>{
  const mark={href:'#/cockpit/diagnostics/com2-a',date:100,label:'旧标题'}
  const data=emptyProgress()
  expect(currentTask('c172',data,{},mark)).toMatchObject({title:'COM2 无声',label:'重做本题',href:mark.href})
  expect(currentTask('c172',data,{},{...mark,href:'#/cockpit/c172/cold/4'})).toMatchObject({lesson:1,label:'开始第一课'})
  expect(currentTask('c172',{...data,completed:3,current:4},{},{...mark,href:'#/cockpit/c172/cold/4'}))
    .toMatchObject({title:'理解供油和点火',label:'继续第 4 课',lesson:4})
})

it.each(['c172','a320','737'] as const)('%s 带练结束推荐开卷，主动开卷后才显示重做原题',model=>{
  storage()
  const href=model==='c172'?'#/cockpit/c172/cold/exam':lessonDestination(model,'modes',model==='a320'?'manual-B':'bar',true)
  const target=model==='c172'?{lesson:'exam'}:{href:'#/cockpit/'+model+'/exam/ground-A'}
  const task=()=>currentTask(model,emptyProgress(),{},readTaskBookmark(model))
  saveTaskBookmark(model,href,'同一标题','lesson')
  expect(task()).toMatchObject({...target,label:'开始独立考核'})
  expect(task().description).not.toContain('没有交卷')
  saveTaskBookmark(model,href,'同一标题')
  expect(task()).toMatchObject({...target,label:'重做本题'})
})

it('同毫秒的主动重开优先，不能用书签中文名或时间差推断自动重考',()=>{
  const pass=c172History([{paper:'cold',date:99,duration:1,passed:true,mistakes:[]}])
  const data=emptyProgress()
  expect(currentTask('c172',data,pass)).toMatchObject({title:'冷舱考核已通过',href:'/companion/#1',label:'带到游戏练'})
  const mark={href:'#/cockpit/c172/cold/exam',date:99,label:'重考 · 冷舱独立考核'}
  expect(currentTask('c172',data,pass,mark)).toMatchObject({lesson:'exam',label:'重做本题'})
  expect(currentTask('c172',data,pass,{...mark,date:100})).toMatchObject({lesson:'exam'})
  expect(currentTask('c172',data,pass,{...mark,date:98})).toMatchObject({href:'/companion/#1'})
})

it('同时交卷仍按卷号匹配待改项，同题同毫秒无法证明已解决',async()=>{
  const failed={paper:'comB' as const,date:42,duration:1,passed:false,mistakes:['通信换频']}
  const pass={...failed,passed:true,mistakes:[]}
  storage({'learning-airplane-driving:c172-radio:v1':JSON.stringify({total:2,passed:1,attempts:[pass,failed]})})
  const {items}=await readMistakeBook('c172')
  const history=c172History([{...pass,paper:'cold'},pass,failed])
  expect(currentTask('c172',emptyProgress(),history,undefined,items)).toMatchObject({
    title:'通信换频',href:'#/courses/mistakes/c172',label:'查看首个待改项'
  })
  const lesson={href:'#/cockpit/c172/cold/4',date:43,label:'旧标题'}
  expect(currentTask('c172',{...emptyProgress(),completed:3,current:4},history,lesson,items)).toMatchObject({
    title:'理解供油和点火',lesson:4,review:{paper:'comB',practice:{href:'#/cockpit/drill/comB/com'}}
  })
  expect(currentTask('c172',emptyProgress(),c172History([pass]))).toMatchObject({href:'/companion/#workshop/radio-b'})
  expect(currentTask('c172',emptyProgress(),c172History([{...pass,paper:'altB'}]))).toMatchObject({href:'#/cockpit/practice/altimeter-alt'})
})

it('带练完成只建议原题独立重做，复盘书签不遮住另一卷待改项',()=>{
  const link={href:'#/cockpit/review/623ab5a0-5920-47aa-b205-989b90d4c010',label:'回看现场'}
  const recent={paper:'com2-a',date:40,passed:true,title:'COM2 无声',kind:'guided' as const,mistakes:[],link,retryHref:'#/cockpit/diagnostics/com2-a'}
  const mark={...link,date:41}
  expect(currentTask('c172',emptyProgress(),{recent},mark)).toMatchObject({href:recent.retryHref,label:'独立重做'})
  const history=c172History([{paper:'charge',date:10,duration:1,passed:false,mistakes:['操作错误 · ALT']}],{recent})
  expect(currentTask('c172',emptyProgress(),history,mark)).toMatchObject({href:'#/cockpit/drill/charge/Alt'})
})

it.each([
  ['737','nav',['nd','pfd','heading','heading','advance','pfd',0,'pfd','ap-disc','pfd','reset-0:read','reset-0','pfd',0]],
  ['a320','heading',['hdg:right','hdg:right','lateral',...Array<string>(11).fill('tick'),'lateral',0,'ap-disc','disc-1','status',
    'ap-1','athr','status','ap-disc','status','disc-2','fd','status',1]]
] as const)('%s 模式原卷通过后带到本机原起点，主动相近条件补练仍单列',async(model,chapter,steps)=>{
  const actions=steps.map(step=>{
    if(typeof step==='number') return {answer:step}
    const [id,value]=step.split(':')
    return {id,[model==='737'?'step':'action']:value}
  })
  const key='learning-airplane-driving:'+model+':exam:v1:last'
  const href='#/cockpit/'+model+'/review/modes-A/'+encodeURIComponent(key)
  const mark={href,date:55,label:'复盘'}
  storage({[key]:JSON.stringify({id:'modes-A',kind:'solo',date:54,rules:2,actions})})
  const history=await loadHomeExams(model,mark)
  expect(currentTask(model,emptyProgress(),history,mark)).toMatchObject({
    title:'模式纠错 A · 已通过',label:'带到游戏练',href:'/companion/#'+model+'/guide/'+chapter
  })
  const retry='#/cockpit/'+model+'/exam/modes-B/retry/modes-A'
  expect(currentTask(model,emptyProgress(),history,{...mark,href:retry})).toMatchObject({
    title:'模式纠错 B',label:'重做补练',href:retry
  })
  storage({[key]:JSON.stringify({id:'modes-A',kind:'retry',retryFrom:'modes-B',date:54,rules:2,actions})})
  const practiced=await loadHomeExams(model,mark)
  expect(practiced.recent?.paper).toBe('modes-A')
  expect(currentTask(model,emptyProgress(),practiced,mark)).toMatchObject({
    title:'模式纠错 B',label:'独立重做',href:'#/cockpit/'+model+'/exam/modes-B'
  })
})

it('综合排查通过时按原卷组别回伴学，不受复盘书签覆盖',async()=>{
  const key='623ab5a0-5920-47aa-b205-989b90d4c010'
  const read=[{type:'read',screen:'display',row:3},{type:'identify',target:'Listen2'}]
  const events=[...read,{type:'SET',id:'Listen2',value:1},...read,{type:'submit'}].map((input,at)=>({input,at}))
  storage({['c172.integration.v1:'+key]:JSON.stringify({id:'com2-b',kind:'independent',passed:true,date:54,events})})
  const mark={href:'#/cockpit/review/'+key,date:54,label:'复盘'}
  const history=await loadHomeExams('c172',mark)
  expect(currentTask('c172',emptyProgress(),history,mark)).toMatchObject({href:'/companion/#workshop/com2-b'})
  storage({['c172.integration.v1:'+key]:JSON.stringify({id:'com2-b',kind:'drill',retryFrom:'com2-a',
    passed:true,date:54,events:[{at:0,input:{type:'drill'}},...events]})})
  const practiced=await loadHomeExams('c172',mark)
  expect(practiced.recent?.paper).toBe('com2-b')
  expect(currentTask('c172',emptyProgress(),practiced,mark)).toMatchObject({
    title:'COM2 无声 · A 组',label:'独立重做',href:'#/cockpit/diagnostics/com2-a'
  })
})

it('两卷同毫秒交卷，以已核实的复盘键选定同一卷的待改项和补练',async()=>{
  const prefix='learning-airplane-driving:737:exam:v1:'
  const attempt={date:77,kind:'solo',actions:[]}
  storage({
    [prefix+'one']:JSON.stringify({...attempt,id:'ground-A'}),
    [prefix+'two']:JSON.stringify({...attempt,id:'modes-B'})
  })
  const href='#/cockpit/737/review/modes-B/'+encodeURIComponent(prefix+'two')
  const mark={href,date:77,label:'旧卷'}
  const history=await loadHomeExams('737',mark)
  expect(history.recent?.paper).toBe('modes-B')
  expect(history.review?.link?.href).toBe(href)
  const {items}=await readMistakeBook('737')
  expect(currentTask('737',emptyProgress(),history,mark,items)).toMatchObject({
    title:'模式纠错 B',href,review:{practice:{href:'#/cockpit/737/learn/modes/vertical'}}
  })
})
