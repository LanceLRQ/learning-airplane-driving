import { describe, expect, it } from 'vitest'
import { exportBackup, previewBackup, restoreBackup } from './backup'
import { createActor } from 'xstate'
import { panel } from './panel'
import { recorder } from './session'
import { beginTurnaround } from './turnaround'
import { reviewAttempt } from './integrationHistory'
import { emptyProgress, finishLesson } from './progress'
import { freshSession, sessionKey } from './companion/session'

const prefix='learning-airplane-driving:'
const home=prefix+'home-aircraft'
const quality=prefix+'display:c172:quality'
const ground=prefix+'c172-ground:v1'
const uuid='918fc5b6-b000-4d44-9fd4-c1ea134bb359'
const app='learning-airplane-driving'
const file=(entries:[string,string][])=>JSON.stringify({app,version:1,entries})
class Store {
  constructor(private items=new Map<string,string>()) {}
  get length(){return this.items.size}
  key(i:number){return [...this.items.keys()][i]??null}
  getItem(k:string){return this.items.get(k)??null}
  setItem(k:string,v:string){this.items.set(k,v)}
  removeItem(k:string){this.items.delete(k)}
}

describe('本机文件备份',()=>{
  it('保留原字节、三机独立记录、毕业及伴学；旧版客机不升级评分',async()=>{
    const store=new Store(),target=new Store()
    const entries:[string,string][]=[
      [home,'737'],[quality,'high'],[prefix+'companion:density','熟练'],[prefix+'c172-g1000:v1',JSON.stringify(emptyProgress())],
      [prefix+'c172-coach:v1',JSON.stringify({mode:'全程指引',repeated:[1,3],skip:true,knob:false})],
      [ground,'{ "total":0, "passed":0, "attempts":[] }'],[prefix+'knowledge:v1','{}'],
      [prefix+'locate-training:737',JSON.stringify([{aircraft:'737',target:'meters',level:'independent',correct:true,at:3}])],
      [prefix+'graduation:v1:c172',JSON.stringify({id:uuid,variant:'A',started:10})],
      [prefix+'graduation:v1:c172:stop',JSON.stringify({id:uuid,date:14,passed:false,detail:'关车'})],
      [prefix+'task:v1:737',JSON.stringify({href:'#/cockpit/737/exam/ground-A',date:20,label:'地面整套 A',source:'lesson'})],
      [prefix+'task:v1:a320',JSON.stringify({href:'#/cockpit/a320/exam/modes-A',date:21,label:'继续'})],
      [prefix+'a320:power:available','solo'],[prefix+'737:systems:bleed:solo','passed'],
      [prefix+'a320:avionics:route:A:guided','1'],[prefix+'737:avionics:radio-A:solo','passed'],
      [prefix+'a320:exam:v1:modes-A:solo:123:abc',JSON.stringify({id:'modes-A',kind:'solo',date:123,actions:[]})],
      [prefix+'737:exam:v1:ground-B:retry:456:xyz',JSON.stringify({id:'ground-B',kind:'retry',date:456,actions:[],rules:2})],
      [sessionKey,JSON.stringify(freshSession())],[prefix+'companion:737:reading','nightlarge'],
      [prefix+'a320:companion:seat','1'],[prefix+'737:companion:last','guide/seat/2'],
      [prefix+'companion:c172-g1000:flight:setup:v1','{"mode":"done","issue":"","night":true}'],
      [prefix+'companion:c172-g1000:workshop:v1','{"night":true,"large":false,"done":[]}'],
      ['companion.offline.pack.v1','c172']
    ]
    for(const [k,v] of entries) store.setItem(k,v)
    store.setItem('token','private')
    store.setItem(prefix+'future-preference','unknown')
    const backup=await exportBackup(store)
    expect(JSON.parse(backup).entries).toHaveLength(entries.length)
    target.setItem('token','other')
    const preview=await previewBackup(backup,target)
    expect(target.length).toBe(1)
    restoreBackup(preview,target)
    expect(entries.map(([k])=>target.getItem(k))).toEqual(entries.map(([,v])=>v))
    expect(target.getItem('token')).toBe('other')
  })
  it('可恢复旧冷舱检查点、地面现场和实际提交的综合卷；伪造通过标记整批拒绝',async()=>{
    const actor=createActor(panel,{input:'cold'}).start()
    const data=finishLesson(emptyProgress(),1,{p:actor.getSnapshot().context,checks:{tested:false,primed:false,startReady:false}})
    const old=JSON.stringify(data,(key,value)=>key==='xpdr'?undefined:value)
    const snapshot=JSON.stringify(beginTurnaround(recorder(actor)).snapshot())
    actor.stop()
    const events=[{at:0,input:{type:'submit' as const}}]
    const {id,date,kind,passed}=reviewAttempt('turnaround',events,123)
    expect(passed).toBe(false)
    const attempts='c172.integration.v1:'+uuid
    const grade={id,date,kind,passed,events}
    const rows:[string,string][]=[[prefix+'c172-g1000:v1',old],['c172.turnaround.v1',snapshot],[attempts,JSON.stringify(grade)]]
    const target=new Store()
    const preview=await previewBackup(file(rows),target)
    restoreBackup(preview,target)
    expect(rows.every(([key,raw])=>target.getItem(key)===raw)).toBe(true)
    await expect(previewBackup(file([[attempts,JSON.stringify({...grade,passed:true})]]),target)).rejects.toThrow(/损坏/)
    expect(target.getItem(attempts)).toBe(JSON.stringify(grade))
  })
  it.each([
    ['陌生键','arbitrary','42'],['同前缀伪造键',prefix+'737:power:nowhere:solo','passed'],
    ['未知伴学章节',prefix+'737:companion:foreign','1'],['未知分项',prefix+'graduation:v1:737:cdiA','{}'],
    ['损坏标量',home,'max'],['未知进度版本',prefix+'c172-g1000:v2','{}'],['坏档',ground,'{}'],
    ['无效重练课次',prefix+'c172-coach:v1','{"mode":"提示区域","repeated":[6],"skip":true,"knob":false}'],
    ['错误定位记录',prefix+'locate-training:c172','[{}]'],['未知任务',prefix+'companion:c172-g1000:flight:what:v1','{}'],
    ['有效格式但本课没有这项疑问',prefix+'companion:c172-g1000:flight:setup:v1','{"mode":"review","issue":"wrong-issue","night":false}'],
    ['损坏毕业分数',prefix+'graduation:v1:c172:stop',JSON.stringify({id:uuid,date:10,passed:'yes',detail:''})],
    ['无效阅读位置',prefix+'a320:companion:last','guide/seat/99'],
    ['损坏伴学记录',sessionKey,'{"night":true}'],
    ['伪造综合记录','c172.integration.v1:'+uuid,'{"id":"oops"}'],
    ['伪造卷号',prefix+'737:exam:v1:other','{}'],
    ['卷键与内容不符',prefix+'737:exam:v1:ground-B:retry:456:xyz','{"id":"ground-A","kind":"retry","date":456,"actions":[]}'],
    ['非法读回',prefix+'a320:exam:v1:modes-A:solo:123:abc','{"id":"modes-A","kind":"solo","date":123,"actions":[{}]}']
  ])('拒绝%s，预览期间不改本机记录',async(_,key,value)=>{
    const store=new Store()
    await expect(previewBackup(file([[quality,'high'],[key,value]]),store)).rejects.toThrow()
    expect(store.length).toBe(0)
  })
  it('检查文件版本与重复键',async()=>{
    const store=new Store()
    await expect(previewBackup('{"app":"learning-airplane-driving","version":2,"entries":[]}',store)).rejects.toThrow(/版本/)
    await expect(previewBackup(file([[home,'737'],[home,'c172']]),store)).rejects.toThrow()
  })
  it('允许恢复已损坏的同名本机记录，保留文件外的本机数据',async()=>{
    const store=new Store()
    store.setItem(ground,'{');store.setItem(home,'737')
    const raw='{"passed":0,"total":0,"attempts":[]}'
    const plan=await previewBackup(file([[ground,raw]]),store)
    expect(plan.replaced).toBe(1)
    restoreBackup(plan,store)
    expect(store.getItem(ground)).toBe(raw)
    expect(store.getItem(home)).toBe('737')
  })
  it('提交前另一标签已改同键，保留其变更并取消整批',async()=>{
    const store=new Store()
    const plan=await previewBackup(file([[quality,'high'],[home,'737']]),store)
    store.setItem(home,'a320')
    expect(()=>restoreBackup(plan,store)).toThrow(/其他页面/)
    expect(store.getItem(home)).toBe('a320')
    expect(store.getItem(quality)).toBeNull()
  })
  it('写入期间发现其他标签更新，撤回本次更改并保留外部更新',async()=>{
    class Concurrent extends Store {
      setItem(k:string,v:string){
        super.setItem(k,v)
        if(k===quality && v==='high') super.setItem(home,'a320')
      }
    }
    const store=new Concurrent()
    store.setItem(quality,'performance')
    const plan=await previewBackup(file([[quality,'high'],[home,'737']]),store)
    expect(()=>restoreBackup(plan,store)).toThrow(/其他页面/)
    expect(store.getItem(home)).toBe('a320')
    expect(store.getItem(quality)).toBe('performance')
  })
  it('全部写完后复核发现冲突，保留另一页新值并撤销其余新增和覆盖',async()=>{
    class Concurrent extends Store {
      setItem(k:string,v:string) {
        super.setItem(k,v)
        if(k===ground) super.setItem(home,'a320')
      }
    }
    const store=new Concurrent()
    store.setItem(home,'c172')
    store.setItem(quality,'standard')
    const grade=JSON.stringify({total:0,passed:0,attempts:[]})
    const plan=await previewBackup(file([[quality,'high'],[home,'737'],[ground,grade]]),store)
    expect(()=>restoreBackup(plan,store)).toThrow(/其他页面/)
    expect(store.getItem(home)).toBe('a320')
    expect(store.getItem(quality)).toBe('standard')
    expect(store.getItem(ground)).toBeNull()
  })
  it('回退新增键被拒时仍撤销先前覆盖，提示保留备份且可用原文件重试',async()=>{
    class Limited extends Store {
      blocked=true
      homeAtRemoval:string|null=null
      setItem(k:string,v:string){
        if(this.blocked && k===ground) throw Error('满')
        super.setItem(k,v)
      }
      removeItem(k:string){
        if(this.blocked && k===quality) {
          this.homeAtRemoval=this.getItem(home)
          throw Error('拒绝删除')
        }
        super.removeItem(k)
      }
    }
    const store=new Limited()
    store.setItem(home,'a320')
    const grade=JSON.stringify({total:0,passed:0,attempts:[]})
    const backup=file([[home,'737'],[quality,'high'],[ground,grade]])
    const plan=await previewBackup(backup,store)
    expect(()=>restoreBackup(plan,store)).toThrow(/阻止了回退。请保留备份文件/)
    expect(store.homeAtRemoval).toBe('737')
    expect(store.getItem(home)).toBe('a320')
    expect(store.getItem(quality)).toBe('high')
    expect(store.getItem(ground)).toBeNull()
    store.blocked=false
    restoreBackup(await previewBackup(backup,store),store)
    expect(store.getItem(home)).toBe('737')
    expect(store.getItem(quality)).toBe('high')
    expect(store.getItem(ground)).toBe(grade)
  })
  it('空间不足时回退已写新增键与覆盖键，保全原值和无关记录',async()=>{
    class Limited extends Store {
      setItem(k:string,v:string){if(k===ground) throw new Error('满');super.setItem(k,v)}
    }
    const store=new Limited()
    store.setItem(home,'a320');store.setItem('other','keep')
    const raw='{"total":0,"passed":0,"attempts":[]}'
    const plan=await previewBackup(file([[home,'737'],[quality,'high'],[ground,raw]]),store)
    expect(()=>restoreBackup(plan,store)).toThrow(/存储/)
    expect(store.getItem(home)).toBe('a320')
    expect(store.getItem(quality)).toBeNull()
    expect(store.length).toBe(2)
    expect(store.getItem('other')).toBe('keep')
  })
})

it('毕业分项不能早于合并后的同轮开考时间，旧轮分项保留',async()=>{
  const store=new Store()
  const run=prefix+'graduation:v1:737',section=run+':ground-A'
  const start=(started:number)=>JSON.stringify({id:uuid,variant:'A',started})
  const score=(date:number,id=uuid)=>JSON.stringify({id,date,passed:false,detail:''})
  store.setItem(run,start(20))
  store.setItem(section,score(30))
  for(const entries of [[[section,score(10)]],[[run,start(40)]],[[section,score(30)],[run,start(40)]]] as [string,string][][])
    await expect(previewBackup(file(entries),store)).rejects.toThrow(/开考/)
  expect(store.getItem(section)).toBe(score(30))
  const plan=await previewBackup(file([[section,score(25)]]),store)
  store.setItem(run,start(28))
  expect(()=>restoreBackup(plan,store)).toThrow(/其他页面/)
  const old=score(1,'00000000-0000-0000-0000-000000000002')
  restoreBackup(await previewBackup(file([[section,old]]),store),store)
  expect(store.getItem(section)).toBe(old)
})
