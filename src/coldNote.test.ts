import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { exportBackup, previewBackup, restoreBackup } from './backup'
import { capture } from './assessment'
import { saveColdNote } from './coldNote'
import { companionPicks, pickItems } from './companionPicks'
import { initialPanel, advance, readyPrime, setControl } from './panelState'
import { appendMoment } from './timeline'
import { readMistakeBook } from './mistakeBook'
import { addAttempt, clearProgress, emptyProgress, readProgress, writeProgress } from './progress'

const key='learning-airplane-driving:c172-g1000:v1'
const noteKey='learning-airplane-driving:c172-cold-note:v1'
const attempt={date:100,passed:false,duration:73,mistakes:['点火准备','滑油压力','滑油压力范围']}
const first=addAttempt(emptyProgress(),attempt)
const note={total:1,attempt,beacon:true,flow:true}
const stored=new Map<string,string>()
const book=async()=>(await readMistakeBook('c172')).items
beforeEach(()=>{
  stored.clear()
  vi.stubGlobal('localStorage',{
    get length(){return stored.size},key:(i:number)=>[...stored.keys()][i]??null,
    getItem:(k:string)=>stored.get(k)??null,setItem:(k:string,v:string)=>stored.set(k,v),removeItem:(k:string)=>stored.delete(k)
  })
  expect(writeProgress(first)).toBe('')
})
afterEach(()=>vi.unstubAllGlobals())

it('最新本机附注只补充原错项的原因，类别、标识、计数、补练与独立解决条件不变',async()=>{
  const next=addAttempt(first,{...attempt,date:200})
  expect(writeProgress(next,first)).toBe('')
  const old=await book()
  expect(old.every(item=>item.reason.includes('评分摘要'))).toBe(true)
  stored.set(noteKey,JSON.stringify({...note,total:2,attempt:next.attempts[0]}))
  const items=await book()
  expect(items.map(item=>({...item,reason:''}))).toEqual(old.map(item=>({...item,reason:''})))
  expect(items[0]).toMatchObject({reason:expect.stringContaining('点火时 BCN 未开'),count:2,category:'待核对',practiceHref:'#/cockpit/drill/cold/4'})
  expect(items[1]).toMatchObject({reason:expect.stringContaining('选中了燃油流量，本项要看 OIL PRES 色区'),practiceHref:'#/cockpit/drill/cold/5'})
  expect(items[2].reason).toContain('评分摘要')
  const exchange=(issues:typeof items)=>pickItems('c172',companionPicks('c172',issues,new Set()))
  expect(exchange(items)).toContainEqual(expect.objectContaining({issue:'check'}))
  expect(exchange(items)).toEqual(exchange(old))
  const pass=addAttempt(next,{date:300,passed:true,duration:60,mistakes:[]})
  expect(writeProgress(pass,next)).toBe('')
  expect((await book()).every(item=>item.resolved && item.count===2 && item.reason.includes('评分摘要'))).toBe(true)
})

it('总次数、日期、用时、结果、错项次序任一不符，附注损坏或拒读时保留原摘要',async()=>{
  const old=await book()
  for(const raw of ['{','null',...[
    {total:2},{attempt:{...attempt,date:101}},{attempt:{...attempt,duration:74}},{attempt:{...attempt,passed:true}},
    {attempt:{...attempt,mistakes:[...attempt.mistakes].reverse()}},{beacon:'yes'},{flow:1},{extra:'旧版'}
  ].map(change=>JSON.stringify({...note,...change}))]) {
    stored.set(noteKey,raw)
    expect(await book(),raw).toEqual(old)
  }
  localStorage.getItem=k=>{if(k===noteKey) throw Error('拒读');return stored.get(k)??null}
  expect(await book()).toEqual(old)
})

it('备份不含附注，预览、取消、回滚和只恢复其他项目保留原关联，成功覆盖同摘要的冷舱记录才清除',async()=>{
  stored.set(noteKey,JSON.stringify(note))
  const backup=JSON.parse(await exportBackup())
  expect(backup.entries).toEqual([[key,JSON.stringify(first)]])
  const source=[key,JSON.stringify({...first,sound:true})]
  const home=['learning-airplane-driving:home-aircraft','c172']
  const plan=(...entries:string[][])=>previewBackup(JSON.stringify({...backup,entries}))
  await plan(source)
  expect(stored.has(noteKey)).toBe(true)
  restoreBackup(await plan(home))
  expect(stored.has(noteKey)).toBe(true)
  const both=await plan(source,[home[0],'a320'])
  localStorage.setItem=(k,v)=>{if(k===home[0]) throw Error('满');stored.set(k,v)}
  expect(()=>restoreBackup(both)).toThrow('已撤回')
  expect(readProgress().data).toEqual(first)
  expect(stored.has(noteKey)).toBe(true)
  restoreBackup(await plan(source))
  expect(readProgress().data.sound).toBe(true)
  expect(stored.has(noteKey)).toBe(false)
})

it('冷舱清除失败不误删附注，清除成功同时移除',()=>{
  stored.set(noteKey,JSON.stringify(note))
  const remove=localStorage.removeItem
  localStorage.removeItem=()=>{throw Error('拒绝')}
  expect(clearProgress()).toContain('未能清除')
  expect(stored.has(noteKey)).toBe(true)
  localStorage.removeItem=remove
  expect(clearProgress()).toBe('')
  expect(stored.size).toBe(0)
})

function start(beacon=0,interrupted=false) {
  const before=initialPanel('cold')
  before.prime=readyPrime
  Object.assign(before.controls,{ParkBrake:1,Key:4,Bat:1,Alt:1,Throttle:.1,Mixture:1,Beacon:beacon})
  const ignition=advance(before,18)
  const released={...ignition,controls:{...ignition.controls,Key:3}}
  const moments=appendMoment(appendMoment([],18,before,ignition),18,ignition,released,
    {type:'RELEASE',cause:interrupted?'interruption':undefined})
  const p=advance({...released,controls:{...released.controls,Beacon:1,Bus1:1,Bus2:1}},100)
  return {p,moments}
}

it('用点火时的 BCN 和交卷有效的 FFLOW 同时补注，附注不含操作、答案或读数',async()=>{
  const {p,moments}=start()
  const answers={oil:{picks:[capture(p,'mfd',281,120)],choice:'压力在绿色区'}}
  const current={...first,night:true}
  expect(writeProgress(current,first)).toBe('')
  saveColdNote(first,{moments,answers},p)
  expect(JSON.parse(stored.get(noteKey)??'null')).toEqual(note)
  expect(readProgress().data).toEqual(current)
  expect((await book()).filter(item=>item.reason.includes('仅本机'))).toHaveLength(2)
})

it('没有点火、中断松匙、停机或多次点火证据冲突都不根据最终开关猜测',()=>{
  const {p,moments}=start()
  for(const entry of [{p,moments:[]},start(1),start(0,true),{p:initialPanel('cold'),moments},
    {p,moments:[...start(1).moments,...moments]},{p,moments:[...moments,...start(1).moments]}]) {
    stored.set(noteKey,JSON.stringify(note))
    saveColdNote(first,{moments:entry.moments,answers:{}},entry.p)
    expect(stored.has(noteKey)).toBe(false)
  }
})

it.each([true,false])('发动机运转后再按下并松开 START 不改变原点火的松匙证据，中断=%s',async interrupted=>{
  const {p,moments}=start(0,interrupted)
  expect(moments).toHaveLength(interrupted?1:2)
  const press={type:'SET',id:'Key',value:4} as const
  const held=setControl(p,press)
  const running=advance(held,1)
  const released={...running,controls:{...running.controls,Key:3}}
  const events=appendMoment(appendMoment(moments,120,p,held,press),121,running,released,{type:'RELEASE'})
  expect(released.engine).toBe('running')
  expect(events.filter(m=>m.ignition)).toHaveLength(1)
  saveColdNote(first,{moments:events,answers:{}},released)
  expect((await book())[0].reason).toContain(interrupted?'评分摘要':'点火时 BCN 未开')
})

it('过期、原屏已不可读、未点读、改选油压和其他行不推断选中 FFLOW',()=>{
  const p=initialPanel('powered'),flow=capture(p,'mfd',281,1)
  for(const oil of [undefined,{picks:[]},{picks:[flow],stale:true},{picks:[{...flow,value:'2.8 GPH'}]},
    {picks:[flow],choice:'读数不可用'},
    {picks:[capture(p,'mfd',366,2)]},{picks:[capture(p,'mfd',170,2)]}]) {
    stored.set(noteKey,JSON.stringify(note))
    saveColdNote(first,{moments:[],answers:{oil}},p)
    expect(stored.has(noteKey)).toBe(false)
  }
  saveColdNote(first,{moments:[],answers:{oil:{picks:[flow]}}},initialPanel('cold'))
  expect(stored.has(noteKey)).toBe(false)
})

it('另一页新卷、未存成绩和附注拒写均保留原卷，不给已通过的项目补注',async()=>{
  const {p,moments}=start()
  const run={moments,answers:{oil:{picks:[capture(p,'mfd',281,120)]}}}
  const next=addAttempt(first,{...attempt,date:200,mistakes:['滑油压力']})
  saveColdNote(next,run,p)
  expect(stored.has(noteKey)).toBe(false)
  expect(writeProgress(next,first)).toBe('')
  const write=localStorage.setItem
  localStorage.setItem=()=>{throw Error('拒写')}
  saveColdNote(next,run,p)
  expect(readProgress().data).toEqual(next)
  expect(stored.has(noteKey)).toBe(false)
  localStorage.setItem=write
  saveColdNote(next,run,p)
  saveColdNote(first,run,p)
  const items=await book()
  expect(items.find(item=>item.title==='滑油压力')?.reason).toContain('燃油流量')
  expect(items.find(item=>item.title==='点火准备')?.reason).toContain('评分摘要')
})
