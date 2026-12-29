import { afterEach, expect, it, vi } from 'vitest'
import { readMistakeBook } from './mistakeBook'
import { emptyProgress } from './progress'
import { items } from './catalog'
import { avionicsExams, exams, radioExams } from './groundProgress'

const prefix='learning-airplane-driving:'
function setup(values:Record<string,unknown>) {
  const entries=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,JSON.stringify(value)]))
  vi.stubGlobal('localStorage',Object.assign(Object.create({
    getItem:(key:string)=>entries[key]??null,key:(i:number)=>Object.keys(entries)[i]??null,
    get length(){return Object.keys(entries).length}
  }),entries))
}
afterEach(()=>vi.unstubAllGlobals())
const mark=(paper:string,date:number,...mistakes:string[])=>({paper,date,duration:2,mistakes,passed:!mistakes.length})
const history=(...attempts:ReturnType<typeof mark>[])=>({total:attempts.length,passed:attempts.filter(x=>x.passed).length,attempts})
const jet=(date:number,kind='solo',actions:unknown[]=[{answer:0}])=>({id:'ground-A',date,kind,actions})
const integrationKey='c172.integration.v1:00000000-0000-0000-0000-000000000001'
const integration={id:'com2-b',events:[{at:0,input:{type:'submit'}}],date:150,passed:false,kind:'independent'}

it('空存档无错项，独立通过只解决同机型同题，后续再次犯错会重新打开',async()=>{
  setup({})
  expect((await readMistakeBook('c172')).items).toEqual([])
  const issue='找错控件 · '+items.Bat.mark
  const logs=(again:boolean)=>({[prefix+'c172-ground:v1']:history(...(again?[mark('dual',50,issue)]:[]),
    mark('dual',40),mark('reserve',35,issue),mark('dual',30,issue),mark('dual',20,issue))})
  setup(logs(false))
  const {items:list}=await readMistakeBook('c172')
  expect(list).toHaveLength(2)
  expect(list.find(x=>x.paper==='dual')).toMatchObject({resolved:true,resolvedAt:40,date:30,category:'位置',count:2,
    practiceHref:'#/cockpit/drill/dual/Bat',retryHref:'#/cockpit/c172/exam/dual'})
  expect(decodeURIComponent(list.find(x=>x.paper==='dual')!.locateHref!)).toContain('/locate/主电池')
  expect(list.find(x=>x.paper==='reserve')).toMatchObject({resolved:false})
  setup(logs(true))
  expect((await readMistakeBook('c172')).items[0]).toMatchObject({resolved:false,count:3,date:50})
})

it('只保存标题的旧错项如实回显；航电和无线电补练必须属于原题，所有专项可独立重考',async()=>{
  const cold=emptyProgress()
  cold.attempts=[{date:90,duration:8,mistakes:['旧考卷自定义名称'],passed:false}]
  cold.total=1
  setup({[prefix+'c172-g1000:v1']:cold,[prefix+'c172-avionics:v1']:history(mark('holdA',50,'预选高度','旧版航电校验')),
    [prefix+'c172-radio:v1']:history(mark('comA',55,'通信换频')),[integrationKey]:integration})
  const {items}=await readMistakeBook('c172')
  expect(items.find(x=>x.paper==='cold')).toMatchObject({category:'待核对',title:'旧考卷自定义名称',retryHref:'#/cockpit/c172/cold/exam'})
  expect(items.find(x=>x.paper==='cold')?.practiceHref).toBeUndefined()
  expect(items.find(x=>x.title==='预选高度')?.practiceHref).toBe('#/cockpit/drill/holdA/selected')
  expect(items.find(x=>x.title==='旧版航电校验')?.practiceHref).toBeUndefined()
  expect(items.find(x=>x.paper==='comA')?.practiceHref).toBe('#/cockpit/drill/comA/com')
  expect(items.find(x=>x.paper==='com2-b')).toMatchObject({reviewHref:'#/cockpit/review/'+integrationKey.split(':')[1],category:'未确认',retryHref:'#/cockpit/diagnostics/com2-b'})
  for(const [group,papers] of Object.entries({ground:exams,radio:radioExams,avionics:avionicsExams})) {
    for(const paper of Object.keys(papers)) {
      setup({[prefix+'c172-'+group+':v1']:history(mark(paper,1,'旧版错项'))})
      expect((await readMistakeBook('c172')).items[0].retryHref).toBe('#/cockpit/c172/exam/'+paper)
    }
  }
})

it.each(['a320','737'] as const)('%s 只用原机独立交卷，本地复算，重复读回只记该卷一次',async aircraft=>{
  const key=prefix+aircraft+':exam:v1:old'
  setup({[key]:{...jet(3,'solo',[{answer:0},{answer:1}]),passed:true},[prefix+aircraft+':exam:v1:retry']:jet(5,'retry'),
    [prefix+(aircraft==='a320'?'737':'a320')+':exam:v1:other']:jet(8),[prefix+aircraft+':exam:v1:bad']:{id:'missing'},
    [prefix+aircraft+':exam:v1:guided']:jet(9,'guided'),[prefix+'workshop']:{done:['ground-A']}})
  const result=await readMistakeBook(aircraft)
  expect(result.warnings.join()).toContain('损坏')
  expect(result.items).toHaveLength(1)
  expect(result.items[0]).toMatchObject({aircraft,category:'遗漏',date:3,resolved:false,count:1,
    reviewHref:'#/cockpit/'+aircraft+'/review/ground-A/'+encodeURIComponent(key),retryHref:'#/cockpit/'+aircraft+'/exam/ground-A'})
  expect(result.items[0].practiceHref).toBe('#/cockpit/'+aircraft+'/learn/power/available')
  expect((await readMistakeBook('c172')).items).toEqual([])
})

it('损坏资料不伪造记录，已通过的平板自查或综合带练不产生正式错题',async()=>{
  setup({[prefix+'c172-avionics:v1']:{broken:true},[integrationKey]:{...integration,kind:'guided',
    events:[{at:0,input:{type:'guide'}},...integration.events]},[prefix+'c172-radio:v1']:history(mark('comA',8))})
  const {warnings,items}=await readMistakeBook('c172')
  expect(items).toEqual([])
  expect(warnings.join()).toContain('损坏')
})

it('波音真实通过整份模式卷才能解决，带练或补练同样操作也保留原错',async()=>{
  const actions=(['nd','pfd','heading','heading','advance','pfd',0,'pfd','ap-disc','pfd','reset-0/read','reset-0','pfd',0]).map(input=>{
    if(typeof input==='number') return {answer:input}
    const [id,step]=input.split('/')
    return step?{id,step}:{id}
  })
  const key=prefix+'737:exam:v1:'
  const failed={id:'modes-A',kind:'solo',date:5,rules:2,actions:[{answer:0}]}
  const pass={...failed,date:10,actions}
  const source={[key+'first']:failed,[key+'practice']:{...pass,kind:'retry'},[key+'guided']:{...pass,kind:'guided'}}
  setup(source)
  expect((await readMistakeBook('737')).items[0]).toMatchObject({resolved:false,count:1,date:5})
  setup({...source,[key+'passed']:pass})
  expect((await readMistakeBook('737')).items[0]).toMatchObject({resolved:true,resolvedAt:10})
})

it('737 断电清除 CDU 消息不算修正，也不再列作待改项。复盘和错题本定位到仍缺的供电',async()=>{
  const {replayExam}=await import('./airliners/737/exam')
  const {firstReviewStep}=await import('./taskBookmark')
  const actions=['lsk-1l','cdu-clr','lsk-1l','grd-off','cdu-clr'].map(id=>({id}))
  const {frames}=replayExam('avionics-B',actions)
  expect(frames[0].fixedAt).toBe(2)
  expect(frames[2].issue?.hint).toContain('INVALID ENTRY')
  expect(frames[2].fixedAt).toBeUndefined()
  expect.soft(firstReviewStep(frames)).toBe(0)
  const key=prefix+'737:exam:v1:lost'
  const source={id:'avionics-B',kind:'solo',rules:2,date:12,actions}
  setup({[key]:source})
  expect.soft((await readMistakeBook('737')).items.map(item=>item.step)).toEqual([0])
  const retry=[...actions,{answer:0},{answer:1}]
  setup({[key]:{...source,actions:retry}})
  expect.soft(firstReviewStep(replayExam('avionics-B',retry).frames)).toBe(6)
  expect((await readMistakeBook('737')).items.map(item=>item.step)).toEqual([6])
})

it('737 消息未清时读回，断电后不再追记 CLR 遗漏，正常清除仍记作修正',async()=>{
  const {replayExam}=await import('./airliners/737/exam')
  const {firstReviewStep}=await import('./taskBookmark')
  const before=[{id:'lsk-1l'},{answer:0}]
  const actions=[...before,{id:'grd-off'}]
  const {frames,passed}=replayExam('avionics-B',actions)
  expect(passed).toBe(false)
  expect(frames[1]).toMatchObject({target:'cdu-clr',missing:true})
  expect(frames[1].fixedAt).toBeUndefined()
  expect(firstReviewStep(frames)).toBe(0)
  setup({[prefix+'737:exam:v1:old']:{id:'avionics-B',kind:'solo',date:12,actions,passed:true}})
  const {items}=await readMistakeBook('737')
  expect(items).toMatchObject([{step:0,category:'遗漏',targetKey:expect.stringContaining('/grd-pwr/')}])
  const cleared=replayExam('avionics-B',[...before,{id:'cdu-clr'}])
  expect(cleared.frames[1].fixedAt).toBe(3)
})

it('空客交卷时遗漏 BAT 2，保留 BAT 1 的操作帧，已修正的电瓶不重复计错',async()=>{
  const {replayExam}=await import('./airliners/a320/exam')
  const {firstReviewStep}=await import('./taskBookmark')
  const actions=[{answer:0},{id:'bat-1'}]
  const replay=replayExam('ground-A',actions)
  expect(replay.frames[0]).toMatchObject({target:'bat-1',fixedAt:2})
  expect(replay.frames[1].target).toBe('bat-1')
  expect(replay.target).toBe('bat-2')
  expect(firstReviewStep(replay.frames)).toBe(0)
  setup({[prefix+'a320:exam:v1:bat']:{...jet(12,'solo',actions),rules:2}})
  const {items}=await readMistakeBook('a320')
  expect(items.map(item=>item.step)).toEqual([0])
  expect(items[0].targetKey).toContain('/bat-2/')
})

it('三维定位保留具体复盘帧，越界与旧网址退回首次未纠正偏差',async()=>{
  const {airlinerTaskRoute,firstReviewStep,linkedReviewStep}=await import('./taskBookmark')
  const key=prefix+'a320:exam:v1:old'
  const href='#/cockpit/a320/review/ground-A/'+encodeURIComponent(key)
  const {replayExam}=await import('./airliners/a320/exam')
  const {frames}=replayExam('ground-A',[{id:'bat-1'},{answer:0},{answer:1}])
  expect(firstReviewStep(frames,href+'/step/3')).toBe(3)
  expect(firstReviewStep(frames,decodeURIComponent(href)+'/step/0',key)).toBe(0)
  expect(firstReviewStep(frames,href+'/step/3',key+'2')).toBe(2)
  expect(firstReviewStep(frames,href+'/step/4')).toBe(2)
  expect(firstReviewStep(frames,href)).toBe(2)
  expect(airlinerTaskRoute(href+'/step/3')?.recordKey).toBe(key)
  expect(airlinerTaskRoute(href.replace('/a320/','/737/')+'/step/3')).toBeUndefined()
  expect(linkedReviewStep('#/cockpit/review/'+integrationKey.split(':')[1]+'/step/1',1)).toBe(1)
})

it('判读错误、取证顺序和系统状态分别依据评分证据',async()=>{
  const events=(...inputs:object[])=>[...inputs,{type:'submit'}].map(input=>({at:0,input}))
  setup({[prefix+'c172-ground:v1']:history(mark('dual',8,'读错 · 判读')),
    [integrationKey]:{...integration,events:events({type:'SET',id:'Listen2',value:1})},
    [integrationKey.replace(/1$/,'2')]:{...integration,id:'mfd-a',events:events(
      {type:'identify',target:'Bat'},{type:'identify',target:'Bus2'},{type:'read',screen:'mfd',row:0},
      {type:'SET',id:'Bus2',value:1})}})
  const {items}=await readMistakeBook('c172')
  expect(items.find(x=>x.paper==='dual')?.category).toBe('误读')
  expect(items.find(x=>x.paper==='com2-b')?.category).toBe('顺序')
  expect(items.find(x=>x.paper==='mfd-a')?.category).toBe('系统理解')
})

it('单屏转速两套试卷在主屏定位，不指向已失电的右屏',async()=>{
  setup({[prefix+'c172-avionics:v1']:history(mark('eisA',8,'单屏转速'),mark('eisB',9,'单屏转速'))})
  const {items}=await readMistakeBook('c172')
  expect(items.map(m=>decodeURIComponent(m.locateHref!))).toEqual(Array(2).fill('#/cockpit/locate/主飞行显示器'))
})

it('地面卷不同阶段的未读回分开记录',async()=>{
  const prep='bat-2 bat-1 ext-pwr advance sd apu-master apu-start advance apu-bleed nav-logo beacon seat-belts ext-pwr gpu adirs-3 adirs-1 adirs-2 fuel-r1 fuel-r2 fuel-l1 fuel-l2 thrust-2 thrust-1 efb sd ecam-door sd ecam-fuel sd ecam-bleed sd'
  const first=prep.split(' ').map(id=>({id}))
  const second=[...first,{answer:1},...'eng-mode eng-1 advance advance advance eng-2 advance advance advance ecam-eng sd ewd'.split(' ').map(id=>({id}))]
  const key=prefix+'a320:exam:v1:'
  setup({[key+'first']:{...jet(10,'solo',first),rules:2},[key+'second']:{...jet(20,'solo',second),rules:2}})
  const {items}=await readMistakeBook('a320')
  expect(items.filter(m=>m.category==='未确认').map(m=>m.reviewHref)).toEqual(
    ['second','first'].map(name=>'#/cockpit/a320/review/ground-A/'+encodeURIComponent(key+name)))
})

it('定位失误与考卷分开，练习纠正仍保留，独立找到目标才结清',async()=>{
  const match={aircraft:'737',target:'tiller'}
  const history=[{...match,level:'familiar',correct:true,at:200},{...match,level:'beginner',correct:false,at:110}]
  const key=prefix+'locate-training:737'
  setup({[key]:history})
  const {items}=await readMistakeBook('737')
  expect(items).toHaveLength(1)
  expect(items[0]).toMatchObject({category:'位置',resolved:false,practiceHref:'#/locate-training/737/tiller',
    retryHref:'#/locate-training/737/tiller/independent'})
  expect((await readMistakeBook('a320')).items).toHaveLength(0)
  setup({[key]:[{...match,level:'independent',correct:true,at:300},...history]})
  expect((await readMistakeBook('737')).items[0]).toMatchObject({resolved:true,resolvedAt:300})
})

it('737 外电读屏后漏做 APU 交接，从外电转入 APU 的冷舱题补练',async()=>{
  const actions=['bat-guard','ground-available','grd-pwr','pfd','advance','pfd'].map(id=>({id}))
  setup({[prefix+'737:exam:v1:ground-A:solo:3:sample']:{...jet(3,'solo',actions),rules:2}})
  expect((await readMistakeBook('737')).items[0]?.practiceHref).toBe('#/cockpit/737/learn/systems/cold')
})

it('737 两侧同时预转只列一次，定位到引发偏差的动作',async()=>{
  const power='bat-guard ground-available grd-pwr pfd advance pfd apu advance apu-gen-1 apu-gen-2 source-1 source-2 transfer-1 transfer-2 apu-off-bus pfd'
  const start='beacon fuel-aft-1 fuel-fwd-1 fuel-aft-2 fuel-fwd-2 pack-2 pack-1 apu-bleed eng-start-2 eng-start-1'
  const actions=[...power.split(' ').map(id=>({id})),{answer:1},...start.split(' ').map(id=>id.startsWith('pack')?{id,step:'back'}:{id})]
  setup({[prefix+'737:exam:v1:ground-A:solo:3:sample']:{...jet(3,'solo',actions),rules:2}})
  const {items}=await readMistakeBook('737')
  expect(items).toHaveLength(1)
  expect(items[0]).toMatchObject({title:expect.stringContaining('两侧同时预转'),category:'顺序',step:actions.length})
})
