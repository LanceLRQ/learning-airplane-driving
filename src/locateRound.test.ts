import {expect,it} from 'vitest'
import {locatePool,sampleTargets} from './locateRound'
import {allLocateTargets,locateTargets,validLocateRecord,type LocateRecord} from './locateTraining'

it('基础入口不变，混合从实有题目中取至多四个，不重复也不改变题库顺序',()=>{
  const original=allLocateTargets('c172')
  expect(original).toHaveLength(16)
  for(const count of [0,1,3,4,5,16]) {
    const from=original.slice(0,count)
    const picked=sampleTargets(from)
    expect(new Set(picked).size).toBe(Math.min(count,4))
    expect(picked.every(row=>from.includes(row))).toBe(true)
    expect(from).toEqual(original.slice(0,count))
  }
  expect(original.slice(0,4)).toEqual(locateTargets.c172)
})

it('一张卡的两个不同练习都可抽，不能抽到长尾收藏',()=>{
  const pool=locatePool('a320',new Set(['bat-1','checklists','unknown']),[])
  expect(pool.favorites.map(t=>t.id)).toEqual(['bat-1','voltage-1'])
  expect(pool.basic).toEqual(locateTargets.a320)
})

it('扩展独立通过另计，入门改正不清错，新的独立误点重新进入补练',()=>{
  const rec:LocateRecord={aircraft:'c172',target:'alt',at:1,correct:false,level:'independent',first:true}
  const guided={...rec,level:'beginner' as const,correct:true,first:false,at:2}
  const resolved={...rec,correct:true,at:3}
  const result=(...items:LocateRecord[])=>locatePool('c172',new Set(),items)
  expect(result(guided,rec).missed.map(t=>t.id)).toEqual(['alt'])
  expect(result(resolved,guided,rec).missed).toHaveLength(0)
  expect(result(resolved,guided,rec).passed).toBe(1)
  expect(result({...rec,at:4},resolved,guided,rec).passed).toBe(0)
  expect(result({...resolved,target:'beacon'}).passed).toBe(0)
  expect(validLocateRecord('c172',rec,true)).toBe(true)
  expect(validLocateRecord('c172',{...rec,first:1} as unknown as LocateRecord,true)).toBe(false)
})

it('反复只练同一项不挤掉基础通过和其他题的未解决记录',async()=>{
  const {readLocateHistory,recordLocate}=await import('./locateTraining')
  const data=new Map<string,string>()
  const store={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>data.set(key,value)}
  const base={aircraft:'c172',level:'independent',correct:true} as const
  for(const [i,t] of locateTargets.c172.entries()) recordLocate({...base,target:t.id,at:i+1},store)
  for(let i=0;i<85;i++) recordLocate({...base,target:'beacon',level:'beginner',at:i+10},store)
  const log=readLocateHistory('c172',store)
  expect(log).toHaveLength(80)
  expect(log.filter(r=>r.level==='independent')).toHaveLength(4)
  recordLocate({...base,target:'rpm',correct:false,at:100},store)
  for(let i=0;i<85;i++) recordLocate({...base,target:'rpm',level:'familiar',at:i+101},store)
  expect(locatePool('c172',new Set(),readLocateHistory('c172',store)).missed.map(t=>t.id)).toEqual(['rpm'])
})

it('三机 40 项全部指回原目录，单练与错题回查的地址不混淆',async()=>{
  const {locateHash,locateRoute}=await import('./locateTraining')
  const {findDevices,deviceId}=await import('./devices')
  const {controls:airbus}=await import('./airliners/a320')
  const {controls:boeing}=await import('./airliners/737')
  const catalog={c172:findDevices('').map(deviceId),a320:airbus.map(c=>c.id),'737':boeing.map(c=>c.id)}
  for(const model of ['c172','a320','737'] as const) {
    const list=allLocateTargets(model)
    expect(new Set(list.map(t=>t.id)).size).toBe(model==='c172'?16:12)
    for(const t of list) {
      expect(catalog[model],model+' '+t.id).toContain(t.card)
      const href=locateHash(model,t.id)
      expect(locateRoute(href+'/single')).toMatchObject({aircraft:model,target:t.id,single:true})
      expect(locateRoute(href+'/independent')).toMatchObject({aircraft:model,target:t.id,independent:true})
    }
  }
})
