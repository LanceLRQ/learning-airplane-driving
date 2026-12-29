import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { exportBackup, previewBackup } from '../backup'
import { chaptersFor } from './positions'
import { confirmImport, encode, issueLabels, preview, readItems, type Item } from './exchange'

const storage=new Map<string,string>()
beforeEach(()=>{
  storage.clear()
  vi.stubGlobal('localStorage',{
    get length(){return storage.size},
    key:(i:number)=>[...storage.keys()][i]??null,
    getItem:(key:string)=>storage.get(key)??null,
    setItem:vi.fn((key:string,value:string)=>storage.set(key,value))
  })
})
afterEach(()=>vi.unstubAllGlobals())

const rpm:Item={chapter:'4',step:1,issue:'read'}
const questions=(items:unknown)=>JSON.stringify({version:1,kind:'questions',aircraft:'c172',items})
const load=(items:unknown)=>preview(questions(items),'questions','c172')

test('三机清单与疑问各自往返，整段和课表中每一步均可重开',()=>{
  for(const aircraft of ['c172','a320','737'] as const) {
    const entries=chaptersFor(aircraft).flatMap(({id:chapter,steps})=>[
      {chapter},...steps.map((_,i)=>({chapter,step:i+1}))
    ])
    for(const kind of ['checklist','questions'] as const) {
      const raw=encode(kind,aircraft,entries)
      const plan=preview(raw,kind,aircraft)
      expect(plan).toMatchObject({kind,aircraft,added:entries,duplicates:0,skipped:[]})
      expect(readItems(kind,aircraft)).toEqual([])
      confirmImport(plan)
      expect(readItems(kind,aircraft)).toEqual(entries)
    }
  }
  expect(storage.size).toBe(6)
})

test('仅带出所选位置和预设疑点，剥离本机详情，拒绝导出未知目标',()=>{
  const selected={...rpm,href:'https://example.org',name:'姓名',score:0}
  expect(JSON.parse(encode('questions','c172',[selected]))).toEqual(JSON.parse(questions([rpm])))
  expect(issueLabels).toMatchObject({find:'找不到',read:'读不懂',state:'状态不同'})
  for(const item of [{chapter:'https://example.org'}, {...rpm,step:99}, {...rpm,issue:'任意描述'}])
    expect(()=>encode('questions','c172',[item as Item])).toThrow()
  expect(storage.size).toBe(0)
})

test('文件内外按章节、步骤、疑点去重，预览和取消不落盘，只有新增才写一次',()=>{
  const extra:Item[]=[{chapter:'4'},{...rpm,issue:'find'},{...rpm,step:2},{...rpm,chapter:'3'}]
  confirmImport(load([rpm]))
  const plan=load([{issue:'read',step:1,chapter:'4'},...extra,...extra])
  expect(plan).toMatchObject({added:extra,duplicates:5,skipped:[]})
  expect(readItems('questions','c172')).toEqual([rpm])
  confirmImport(plan)
  expect(readItems('questions','c172')).toEqual([rpm,...extra])
  confirmImport(load([rpm,...extra]))
  confirmImport(load([]))
  expect(localStorage.setItem).toHaveBeenCalledTimes(2)
})

test('下架章节和超出本段的旧步骤按文件序号列出，仅添加可定位项',()=>{
  const old={chapter:'workshop/removed',issue:'state'}
  const plan=load([old,rpm,{chapter:'4',step:chaptersFor('c172').find(c=>c.id==='4')!.steps.length+1}])
  expect(plan).toMatchObject({added:[rpm],skipped:[1,3]})
  confirmImport(plan)
  expect(readItems('questions','c172')).toEqual([rpm])
  confirmImport(load([old]))
  expect(localStorage.setItem).toHaveBeenCalledTimes(1)
})

test('本机已有的旧章节暂不提供补练入口，新增疑问后仍保留旧记录',()=>{
  const key='learning-airplane-driving:exchange:v1:questions:c172'
  const old={chapter:'workshop/removed'}
  storage.set(key,questions([old]))
  expect(readItems('questions','c172')).toEqual([])
  const issues=['find','read','state','miss','order','confirm','check'] as const
  const items=issues.map(issue=>({...rpm,issue}))
  confirmImport(load(items))
  expect(readItems('questions','c172')).toEqual(items)
  expect(JSON.parse(storage.get(key)!).items).toEqual([old,...items])
})

test('损坏、版本错、类型错、机型错、夹带文本或链接均整份拒绝，不改旧记录',()=>{
  confirmImport(load([rpm]))
  const file=JSON.parse(questions([rpm]))
  for(const raw of ['{','null',JSON.stringify({...file,version:2}),JSON.stringify({...file,href:'/private'}),
    encode('checklist','c172',[rpm]),encode('questions','737',[{chapter:'seat'}]),questions({}),
    ...[null,[],{}, {chapter:1},{chapter:'https://example.org'},{chapter:'../1'},{chapter:'任意说明'},
      {...rpm,note:'个人信息'},{...rpm,issue:'toString'},{...rpm,issue:['read']},{...rpm,issue:null},
      ...[null,0,-1,1.5,'1',true,1e30].map(step=>({...rpm,step}))
    ].map(item=>questions([{chapter:'1'},item]))])
    expect(()=>preview(raw,'questions','c172'),raw).toThrow()
  expect(readItems('questions','c172')).toEqual([rpm])
  expect(localStorage.setItem).toHaveBeenCalledTimes(1)
})

test('确认前另一页新增或删除同类记录，保留最新数据并要求重新预览',()=>{
  const plan=load([rpm])
  confirmImport(load([{chapter:'1'}]))
  expect(()=>confirmImport(plan)).toThrow(/重新/)
  expect(readItems('questions','c172')).toEqual([{chapter:'1'}])
  const next=load([rpm])
  storage.clear()
  expect(()=>confirmImport(next)).toThrow(/重新/)
  expect(storage.size).toBe(0)
})

test('本机损坏、拒读或拒写时原数据不变，不能用空记录覆盖',()=>{
  confirmImport(load([rpm]))
  const plan=load([{chapter:'1'}])
  localStorage.setItem=()=>{throw Error('denied')}
  expect(()=>confirmImport(plan)).toThrow(/存储|写入/)
  expect(readItems('questions','c172')).toEqual([rpm])
  const [key]=storage.keys()
  storage.set(key,'{')
  expect(()=>load([rpm])).toThrow(/本机/)
  expect(storage.get(key)).toBe('{')
  localStorage.getItem=()=>{throw Error('denied')}
  expect(()=>readItems('questions','c172')).toThrow(/读取/)
  expect(()=>load([rpm])).toThrow(/读取/)
})

test('整站备份和交换文件互拒，保留选机、确认、书签和成绩原字节',async()=>{
  const original=[
    ['learning-airplane-driving:home-aircraft','737'],['learning-airplane-driving:737:companion:power','1'],
    ['learning-airplane-driving:737:companion:last','guide/power/1'],['learning-airplane-driving:c172-ground:v1','{ "total":0,"passed":0,"attempts":[] }']
  ]
  for(const [key,raw] of original) storage.set(key,raw)
  const backup=await exportBackup()
  expect(()=>preview(backup,'questions','c172')).toThrow()
  await expect(previewBackup(questions([rpm]))).rejects.toThrow()
  confirmImport(load([rpm]))
  expect(await exportBackup()).toBe(backup)
  expect(original.map(([key])=>[key,storage.get(key)])).toEqual(original)
})
