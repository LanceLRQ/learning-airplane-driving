import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { readAbilityMap } from './abilityMap'
import { emptyProgress } from './progress'
import { locateTargets, recordLocate } from './locateTraining'

beforeEach(()=>{
  const data=new Map<string,string>()
  vi.stubGlobal('localStorage',{
    get length(){return data.size},key:(i:number)=>[...data.keys()][i]??null,
    getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)
  })
})
afterEach(()=>vi.unstubAllGlobals())

it('三机空档各有七项和本机型可执行入口',async()=>{
  for(const model of ['c172','a320','737'] as const) {
    const {abilities,warnings}=await readAbilityMap(model)
    expect(warnings).toEqual([])
    expect(abilities.map(a=>a.id)).toEqual(['locate','power','start','readings','navigation','autopilot','shutdown'])
    expect(abilities.every(a=>a.status==='new' && a.action.href.startsWith('#/'))).toBe(true)
  }
})

it('带练课与四个独立找件目标分别计数，最近错答须补练',async()=>{
  const data={...emptyProgress(),completed:5}
  const load=async()=>(await readAbilityMap('c172',{data})).abilities
  expect((await load()).find(a=>a.id==='start')?.status).toBe('guided')
  for(const [i,{id:target}] of locateTargets.c172.entries()) {
    recordLocate({aircraft:'c172',target,level:'independent',at:10+i,correct:true})
    expect((await load())[0].status).toBe(i===3?'passed':'partial')
    if(i===3) expect((await load())[0].action.href).toBe('#/locate-training/c172/beacon/independent')
  }
  recordLocate({aircraft:'c172',target:'beacon',level:'beginner',at:20,correct:false})
  expect((await load())[0]).toMatchObject({status:'review',action:{href:'#/locate-training/c172/beacon'}})
  recordLocate({aircraft:'c172',target:'beacon',level:'beginner',at:21,correct:true})
  expect((await load())[0].status).toBe('review')
  recordLocate({aircraft:'c172',target:'beacon',level:'independent',at:22,correct:true})
  expect((await load())[0].status).toBe('passed')
  expect((await readAbilityMap('737')).abilities[0].status).toBe('new')
})

it('无线电、导航和应答机各需一份成绩，晚到的机型独立通过可覆盖同项失败',async()=>{
  const key='learning-airplane-driving:c172-radio:v1'
  const attempts=[{paper:'comA',passed:true,mistakes:[],date:10,duration:5}]
  localStorage.setItem(key,JSON.stringify({total:1,passed:1,attempts}))
  const status=async()=>(await readAbilityMap('c172')).abilities.find(a=>a.id==='navigation')!.status
  expect(await status()).toBe('partial')
  localStorage.setItem(key,JSON.stringify({total:2,passed:1,attempts:[
    {paper:'navA',passed:false,mistakes:['台标识别'],date:11,duration:5},...attempts]}))
  expect(await status()).toBe('review')
  localStorage.setItem(key,JSON.stringify({total:2,passed:2,attempts:[{...attempts[0],paper:'navA',date:12},...attempts]}))
  expect(await status()).toBe('partial')
  localStorage.setItem(key,JSON.stringify({total:3,passed:3,attempts:[{...attempts[0],paper:'xpdrA',date:13},
    {...attempts[0],paper:'navA',date:12},...attempts]}))
  expect(await status()).toBe('passed')
})

it('737 地面 A 的独立供电读回只证明电气，停在启动段不会给读表和关车记成绩',async()=>{
  const words='bat-guard ground-available grd-pwr pfd advance pfd apu advance apu-gen-1 apu-gen-2 source-1 source-2 transfer-1 transfer-2 apu-off-bus pfd'
  const actions=[...words.split(' ').map(id=>({id})),{answer:1},{answer:0}]
  const key='learning-airplane-driving:737:exam:v1:sample'
  for(const kind of ['guided','solo']) {
    localStorage.setItem(key,JSON.stringify({id:'ground-A',date:50,kind,rules:2,actions}))
    const {abilities}=await readAbilityMap('737')
    expect(abilities.find(a=>a.id==='power')?.status).toBe(kind==='solo'?'passed':'guided')
    expect(abilities.find(a=>a.id==='start')?.status).toBe('review')
    expect(abilities.find(a=>a.id==='shutdown')?.status).toBe('new')
    expect(abilities.find(a=>a.id==='readings')?.status).toBe('new')
  }
  expect((await readAbilityMap('a320')).abilities.every(a=>a.status==='new')).toBe(true)
})

it('空客无提示课内核对只计带练，损坏的独立卷显示提示',async()=>{
  localStorage.setItem('learning-airplane-driving:a320:engines:secure:solo','1')
  localStorage.setItem('learning-airplane-driving:a320:exam:v1:bad','{')
  const result=await readAbilityMap('a320')
  expect(result.abilities.find(a=>a.id==='shutdown')?.status).toBe('guided')
  expect(result.warnings.join('')).toContain('损坏')
})

it('空客地面卷停在双发段，电气取证可追到本卷，带提示和补练卷没有独立分',async()=>{
  const words='bat-2 bat-1 ext-pwr advance sd apu-master apu-start advance apu-bleed nav-logo beacon seat-belts ext-pwr gpu adirs-3 adirs-1 adirs-2 fuel-r1 fuel-r2 fuel-l1 fuel-l2 thrust-2 thrust-1 efb sd ecam-door sd ecam-fuel sd ecam-bleed sd'
  for(const kind of ['guided','retry','solo']) {
    const actions=[...words.split(' ').map(id=>({id})),{answer:1},{answer:2}]
    localStorage.setItem('learning-airplane-driving:a320:exam:v1:paper',JSON.stringify({id:'ground-A',kind,date:3,actions}))
    const {abilities}=await readAbilityMap('a320')
    expect(abilities.find(a=>a.id==='power')?.checks[0]).toMatchObject({
      state:kind==='solo'?'passed':'guided',date:3,source:expect.stringContaining('冷舱准备')
    })
    expect(abilities.find(a=>a.id==='start')?.action.href).toContain('/a320/review/ground-A/')
    expect(abilities.find(a=>a.id==='readings')?.status).toBe('new')
  }
})

it('拒存显示读取提示，旧无提示课和独立考核书签都不能独立通过',async()=>{
  localStorage.setItem('learning-airplane-driving:737:power:available:solo','passed')
  localStorage.setItem('learning-airplane-driving:task:v1:737',JSON.stringify({
    href:'#/cockpit/737/exam/ground-A',date:14,label:'独立重做'
  }))
  const {abilities}=await readAbilityMap('737')
  expect(abilities.find(a=>a.id==='power')?.checks[0].state).toBe('guided')
  expect(abilities.find(a=>a.id==='start')?.status).toBe('new')
  vi.stubGlobal('localStorage',{get length(){throw Error()},getItem(){throw Error()}})
  const unavailable=await readAbilityMap('737')
  expect(unavailable.warnings.length).toBeGreaterThan(0)
  expect(unavailable.abilities).toHaveLength(7)
})

it('有效带练书签返回精准起点，旧座舱课只作学习经历',async()=>{
  localStorage.setItem('learning-airplane-driving:task:v1:737',JSON.stringify({
    href:'#/cockpit/737/learn/engines/ready',date:14,label:'双发准备'
  }))
  expect((await readAbilityMap('737')).abilities.find(a=>a.id==='start')).toMatchObject({
    status:'guided',action:{label:'继续带练',href:'#/cockpit/737/learn/engines/ready'}
  })
  const [locate]=(await readAbilityMap('c172',{data:{...emptyProgress(),completed:1}})).abilities
  expect(locate.status).toBe('guided')
  expect(locate.checks.every(c=>c.state==='new')).toBe(true)
})

it('737 模式 B 卷保留 AP，只退出自动油门，必须另做 A 卷才能通过接管',async()=>{
  const actions='altitude altitude altitude pfd vs-mode vs vs vs vs pfd advance pfd advance pfd 2 pfd at-disc-2 reset-1/read pfd reset-1 pfd 2'
    .split(' ').map(word=>{const [id,step]=word.split('/');return word==='2'?{answer:2}:{id,step}})
  localStorage.setItem('learning-airplane-driving:737:exam:v1:b',JSON.stringify({id:'modes-B',kind:'solo',rules:2,actions,date:123}))
  const area=(await readAbilityMap('737')).abilities.find(a=>a.id==='autopilot')!
  expect(area.status).toBe('partial')
  expect(area.checks.find(c=>c.id==='manual')).toMatchObject({state:'new',examHref:'#/cockpit/737/exam/modes-A'})
  expect(area.checks.find(c=>c.id==='autothrottle')).toMatchObject({state:'passed',examHref:'#/cockpit/737/exam/modes-B'})
})

it.each([
  ['737','engines/right','start'],['737','engines/cold/post','readings'],['a320','engines/cold/secure','shutdown'],
  ['a320','modes/profile-B','autopilot'],['c172','practice/com2-alt','navigation']
] as const)('机型 %s 的书签 %s 准确续学',async(model,path,id)=>{
  const href=model==='c172'?'#/cockpit/'+path:'#/cockpit/'+model+'/learn/'+path
  localStorage.setItem('learning-airplane-driving:task:v1:'+model,JSON.stringify({href,label:'续学',date:123}))
  expect((await readAbilityMap(model)).abilities.find(a=>a.id===id)).toMatchObject({status:'guided',action:{href}})
})
