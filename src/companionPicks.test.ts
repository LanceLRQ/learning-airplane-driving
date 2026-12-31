import { afterEach, expect, it, vi } from 'vitest'
import { controls as airbus } from './airliners/a320'
import { controls as boeing } from './airliners/737'
import { items as controls } from './catalog'
import { chaptersFor, positionLink } from './companion/positions'
import { workshopCards } from './companion/workshopCards'
import { companionPicks, pickGroups, pickItems, type CompanionPick } from './companionPicks'
import { lessonByFinding } from './courses'
import { deviceId, findDevices } from './devices'
import { readMistakeBook } from './mistakeBook'
import { emptyProgress } from './progress'

const prefix='learning-airplane-driving:'
function setup(data:Record<string,unknown>) {
  const entries=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,JSON.stringify(v)]))
  vi.stubGlobal('localStorage',Object.assign(Object.create({
    getItem:(key:string)=>entries[key]??null,key:(i:number)=>Object.keys(entries)[i]??null,
    get length(){return Object.keys(entries).length}
  }),entries))
}
afterEach(()=>vi.unstubAllGlobals())

function select(...chapters:string[]):CompanionPick[] {
  return chapters.map(chapter=>({source:'错项',id:chapter,title:'仅本机',reason:'保留原卷',item:{chapter}}))
}

it('只显示本机型未解决错项和收藏，启动与判读合并前提，未知摘要不猜，移除不改原卷',async()=>{
  const mistakes=[...lessonByFinding.keys(),'旧版自定义名称']
  const cold={...emptyProgress(),total:1,attempts:[{date:10,duration:2,passed:false,mistakes}]}
  setup({[prefix+'c172-g1000:v1']:cold})
  const book=await readMistakeBook('c172')
  const all=companionPicks('c172',[...book.items,{...book.items[0],resolved:true},{...book.items[0],aircraft:'737'}],new Set(['rpm','Heading','bat-1']))
  expect(all).toHaveLength(mistakes.length+2)
  expect(all.filter(p=>!p.item).map(p=>p.title)).toEqual(['冷舱启动 · 旧版自定义名称','预选航向 · HDG'])
  expect(all.find(p=>p.title.includes('预选航向'))?.href).toBe('#/cockpit/locate/'+encodeURIComponent('预选航向'))
  const selected=all.filter(p=>p.item?.chapter==='4').reverse()
  const [coldGroup]=pickGroups('c172',selected)
  expect(coldGroup.chapters.map(c=>c.chapter)).toEqual(['1','2','3','4'])
  expect(coldGroup.chapters[2].picks).toEqual([])
  expect(coldGroup.chapters[3].picks).toHaveLength(5)
  expect(pickItems('c172',selected)).toEqual([{chapter:'1'},{chapter:'2'},{chapter:'3'},
    {chapter:'4',step:1},{chapter:'4',step:1,issue:'check'},{chapter:'4',step:2,issue:'check'}])
  expect(pickItems('c172',all.filter(p=>p.item?.chapter==='3')).map(i=>i.chapter)).toEqual(['1','2','3','3','4'])
  expect(pickItems('c172',[])).toEqual([])
  expect(await readMistakeBook('c172')).toEqual(book)
})

it('定位题取原卡身份，未收录的转向手轮保留速查，原卡与同一步的错项都能预览',async()=>{
  setup({[prefix+'locate-training:a320']:[{aircraft:'a320',target:'bat-1',at:1,correct:false,level:'beginner'}],
    [prefix+'locate-training:737']:[{aircraft:'737',target:'tiller',at:2,correct:false,level:'independent'}]})
  const picks=companionPicks('a320',(await readMistakeBook('a320')).items,new Set(['bat-1']))
  expect(picks[0].item).toEqual({chapter:'power',step:1,issue:'find'})
  expect(pickGroups('a320',picks)[0].chapters).toEqual([{chapter:'power',picks}])
  const [tiller]=companionPicks('737',(await readMistakeBook('737')).items,new Set())
  expect(tiller).toMatchObject({item:undefined,href:'#/cockpit/737/lookup/tiller'})
  expect(pickItems('737',[tiller])).toEqual([])
})

it('同一步的收藏和不同问题都保留，导出不夹带标题、原因、原卷和链接',()=>{
  const issues=['find','read','state','miss','order','confirm','check'] as const
  const inputs:CompanionPick[]=issues.map((issue,i)=>({
    ...select('power')[0],id:String(i),href:'#/cockpit/a320',item:{chapter:'power',step:1,issue}
  }))
  const selected=[...inputs,...companionPicks('a320',[],new Set(['bat-1']))]
  expect(pickGroups('a320',selected)[0].chapters[0].picks).toEqual(selected)
  expect(pickItems('a320',selected)).toStrictEqual(selected.map(p=>p.item))
})

it('综合诊断四对 A/B 均复用原题落点，彼此不拼接，综合练习补齐前置段',async()=>{
  const entries=workshopCards.filter(c=>c.id!=='comA'&&c.id!=='comB').map(({id},i)=>['c172.integration.v1:00000000-0000-0000-0000-'+String(i+1).padStart(12,'0'),
    {id,events:[{at:0,input:{type:'submit'}}],date:i+10,passed:false,kind:'independent'}])
  setup(Object.fromEntries(entries))
  const picks=companionPicks('c172',(await readMistakeBook('c172')).items,new Set())
  const groups=pickGroups('c172',[...select('workshop/turnaround/cross'),...picks])
  expect(groups.slice(0,8).map(g=>g.chapters.map(c=>c.chapter))).toEqual(
    ['mfd','com2','route','altitude'].flatMap(id=>[['workshop/'+id+'-a'],['workshop/'+id+'-b']]))
  expect(groups[8].chapters.map(c=>c.chapter)).toEqual(['cold','start','running','setup','cross'].map(id=>'workshop/turnaround/'+id))
  expect(groups[8].chapters[0].picks.some(p=>p.item?.step===2)).toBe(true)
})

it('地面关车、通信和航电按原题映射，不同起点和未收录的任务保留原卡',async()=>{
  const log=(...entries:string[][])=>({total:entries.length,passed:0,attempts:entries.map(([paper,...mistakes],i)=>
    ({paper,mistakes,date:i+1,duration:5,passed:false}))})
  setup({[prefix+'c172-ground:v1']:log(['stop','找错控件 · '+controls.Mixture.mark],['reserve','找错控件 · '+controls.Flaps.mark]),
    [prefix+'c172-radio:v1']:log(['comA','通信换频'],['comB','通信换频']),
    [prefix+'c172-avionics:v1']:log(['altA','主表指示','备用高度表','预选高度'],['altB','主表指示','备用高度表'],['directB','直飞确认'],['trackA','导航来源','预位模式'],['trackB','导航来源'])})
  const book=await readMistakeBook('c172')
  const picks=companionPicks('c172',book.items,new Set())
  const target=(paper:string,title='')=>picks.find(p=>p.id===book.items.find(m=>m.paper===paper&&m.title.includes(title))?.id)
  expect(target('stop')?.item).toEqual({chapter:'workshop/turnaround/park',step:3,issue:'find'})
  expect(target('reserve')).toMatchObject({item:undefined,href:expect.stringContaining('/locate/')})
  expect(target('comB')?.item).toEqual({chapter:'workshop/radio-b',step:2,issue:'check'})
  expect(target('altA','预选高度')?.item).toBeUndefined()
  for(const [title,name] of [['主表指示','主飞行显示器'],['备用高度表','备用高度表']]) {
    expect(target('altB',title)).toMatchObject({item:undefined,href:'#/cockpit/locate/'+encodeURIComponent(name)+'?paper=altB'})
  }
  expect(target('trackA','导航来源')?.item).toMatchObject({chapter:'workshop/route-a',step:1})
  expect(target('trackA','预位模式')?.item).toMatchObject({chapter:'workshop/route-b',step:2})
  expect(target('trackB')?.item).toBeUndefined()
  expect([target('comA'),target('altA','主表'),target('altA','备用'),target('directB')].map(p=>p?.item?.step)).toEqual([2,4,5,6])
})

it('空客的回放帧和伴学步独立，波音地面 B 卷从单发恢复，不能混进正常启动',async()=>{
  const exam=(id:string,actions:object[])=>({id,date:5,kind:'solo',rules:2,actions})
  setup({[prefix+'a320:exam:v1:A']:exam('ground-A',[{id:'bat-2'},{answer:0}]),
    [prefix+'737:exam:v1:B']:exam('ground-B',[{answer:0}])})
  const book=await readMistakeBook('a320')
  expect(book.items[0].step).toBe(2)
  const a=companionPicks('a320',book.items,new Set())
  expect(a[0]).toMatchObject({item:{chapter:'power',step:1,issue:'miss'},reason:book.items[0].reason,href:book.items[0].locateHref})
  const b=companionPicks('737',(await readMistakeBook('737')).items,new Set())
  expect(b[0].item?.chapter).toBe('recover')
  expect(pickItems('737',[...b,...select('post')]).map(i=>i.chapter)).toEqual(['recover','post'])
})

it('737 右发恢复后只剩交接错项，仍从单发恢复起步',async()=>{
  const actions=[...['isolation','advance','start-2','advance','duct-press','nd','mfd-eng','right-nd'].map(id=>({id})),{answer:0}]
  setup({[prefix+'737:exam:v1:B']:{id:'ground-B',date:5,kind:'solo',rules:2,actions}})
  const post=companionPicks('737',(await readMistakeBook('737')).items,new Set()).filter(p=>p.item?.chapter==='post')
  expect(pickItems('737',post).map(i=>i.chapter)).toEqual(['recover','post'])
})

it('客机按本机课表补齐供电、气源、泵和关车前提，正常与排错、单退 AP 和单退 A/T 分组',()=>{
  expect(pickItems('a320',select('secure','after')).map(i=>i.chapter)).toEqual(['power','apu','services','prepare','start','after','parking','secure'])
  expect(pickItems('737',select('secure','post')).map(i=>i.chapter)).toEqual(['power','apu','air','pumps','start','post','turn','secure'])
  expect(pickGroups('737',select('at','ap','recover','start')).map(g=>g.chapters.map(c=>c.chapter))).toEqual(
    [['power','apu'],['air'],['pumps'],['start'],['recover'],['ap'],['at']])
})

it.each(['c172','a320','737'] as const)('%s 所有收藏逐项显示，导入乱序章节后顺序和目录一致',aircraft=>{
  const favorites=new Set(aircraft==='c172'?findDevices('').map(deviceId):(aircraft==='a320'?airbus:boeing).map(c=>c.id))
  const picks=companionPicks(aircraft,[],favorites)
  expect(picks).toHaveLength(favorites.size)
  expect(new Set(picks.map(p=>p.id)).size).toBe(favorites.size)
  for(const pick of picks) {
    if(pick.item) expect(positionLink({aircraft,...pick.item}).level,pick.title).toBe(pick.item.step?'步骤':'段落')
    if(aircraft!=='c172') expect(pick.href).toContain('/companion/#'+aircraft+'/')
  }
  const chapters=chaptersFor(aircraft).map(c=>c.id)
  expect(pickItems(aircraft,select(...[...chapters].reverse())).map(i=>i.chapter)).toEqual(chapters)
})

it('通信两卷换频与监听分别定位原题，排查 B 和查频 A 不串题，也不推断旧档漏松手',async()=>{
  const log=(...entries:string[][])=>({total:entries.length,passed:0,attempts:entries.map(([paper,...mistakes],i)=>
    ({paper,mistakes,date:i+1,duration:5,passed:false}))})
  setup({[prefix+'c172-radio:v1']:log(['comA','通信换频','监听与发话'],['comB','通信换频','监听与发话']),
    [prefix+'c172-avionics:v1']:log(['freqA','列表装载','换频与接收']),
    'c172.integration.v1:00000000-0000-0000-0000-000000000001':
      {id:'com2-b',events:[{at:0,input:{type:'submit'}}],date:10,passed:false,kind:'independent'}})
  const book=await readMistakeBook('c172')
  const picks=companionPicks('c172',book.items,new Set())
  const pick=(paper:string,title:string)=>picks.find(p=>p.id===book.items.find(m=>m.paper===paper&&m.title===title)?.id)!
  for(const [paper,chapter,mic] of [['comA','workshop/radio-a',1],['comB','workshop/radio-b',2]] as const) {
    expect(pick(paper,'通信换频').item).toEqual({chapter,step:2,issue:'check'})
    expect(pick(paper,'监听与发话').item).toEqual({chapter,step:3,issue:'check'})
    for(const item of ['通信换频','监听与发话']) expect(pick(paper,item).href).toContain('?paper='+paper)
    expect(pick(paper,'监听与发话').reason).toContain('评分摘要')
    expect(book.items.find(m=>m.paper===paper)?.principle).toContain('用 COM'+mic+' 发话')
  }
  expect(pickItems('c172',picks).map(i=>i.chapter)).toEqual([
    'workshop/com2-b','workshop/radio-a','workshop/radio-a','workshop/radio-b','workshop/radio-b'])
  for(const [title,target] of [['列表装载','load'],['换频与接收','receive']])
    expect(pick('freqA',title)).toMatchObject({item:undefined,href:'#/cockpit/drill/freqA/'+target})
  expect(await readMistakeBook('c172')).toEqual(book)
})
