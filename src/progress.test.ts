import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createActor } from 'xstate'
import { panel } from './panel'
import { addAttempt, clearProgress, emptyProgress, finishLesson, readProgress, writeProgress, type Checkpoint } from './progress'

const key = 'learning-airplane-driving:c172-g1000:v1'
const stored = new Map<string,string>()
beforeEach(()=>{
  stored.clear()
  vi.stubGlobal('localStorage',{
    getItem:(name:string)=>stored.get(name) ?? null,
    setItem:(name:string,value:string)=>stored.set(name,value),
    removeItem:(name:string)=>stored.delete(name)
  })
})
afterEach(()=>{ vi.unstubAllGlobals() })

function cold():Checkpoint {
  const p = createActor(panel,{input:'cold'}).getSnapshot().context
  return {p,checks:{tested:false,primed:false,startReady:false}}
}
const failed = {date:1780000000123,duration:27,passed:false,mistakes:['供电']}

test('首次从第一课冷舱开始，越级针对练习不解锁前面的小课',()=>{
  const {data,warning} = readProgress()
  expect(warning).toBe('')
  expect(data).toEqual({completed:0,current:1,starts:{},attempts:[],total:0,passed:0,night:false,sound:false})
  expect(finishLesson(data,4,cold())).toEqual(data)
  expect(stored.size).toBe(0)
})

test('跨课恢复本人座舱、检查结果与偏好，之后的操作不影响已保存的起点',()=>{
  const second = finishLesson(emptyProgress(),1,cold())
  const prepared = cold()
  Object.assign(prepared.p.controls,{ParkBrake:1,Throttle:.13,Dim:.33,Flaps:2,Taxi:1})
  const third = finishLesson(second,2,prepared)
  Object.assign(prepared.p.controls,{Bat:1,Alt:1,Standby:1,Beacon:1})
  prepared.p.pfdTicks = 24
  prepared.p.flapAngle = 12.5
  prepared.checks.tested = true
  const fourth = finishLesson(third,3,prepared)
  prepared.p.controls.Dim = 1
  prepared.checks.tested = false
  expect(second.starts[3]).toBeUndefined()
  expect(fourth).toMatchObject({completed:3,current:4,starts:{
    3:{p:{controls:{Bat:0,Throttle:.13}},checks:{tested:false}},
    4:{p:{controls:{Dim:.33,Taxi:1,Flaps:2,Beacon:1},flapAngle:12.5},checks:{tested:true}}
  }})
  const saved = {...fourth,night:true,sound:true}
  expect(writeProgress(saved)).toBe('')
  expect(readProgress()).toEqual({data:saved,warning:''})
})

function runningCheckpoint() {
  const running = cold()
  Object.assign(running.p.controls,{Bat:1,Alt:1,Key:3,Mixture:1,Throttle:.1})
  Object.assign(running.p,{engine:'running',steadyTicks:30,pfdTicks:24,rpm:852,oil:66})
  running.checks = {tested:true,primed:true,startReady:true}
  return running
}

test('稳定运行后同一拍改变油门，旧转速和油压不能作为稳定起点',()=>{
  const checkpoint = runningCheckpoint()
  const actor = createActor(panel,{input:'cold'}).start()
  actor.send({type:'RESTORE',state:checkpoint.p})
  actor.send({type:'SET',id:'Throttle',value:.16})
  checkpoint.p = actor.getSnapshot().context
  actor.stop()
  expect(checkpoint.p).toMatchObject({controls:{Throttle:.16},rpm:852,oil:66})
  let data = emptyProgress()
  for (const lesson of [1,2,3] as const) data = finishLesson(data,lesson,cold())
  expect(finishLesson(data,4,checkpoint)).toEqual(data)
  stored.set(key,JSON.stringify({...data,completed:4,current:5,starts:{...data.starts,5:checkpoint}}))
  expect(readProgress().warning).toContain('仅本次')
})

test('第五课保留自己的起点，重练前课只更新相邻起点且不降低已完成数',()=>{
  let data = emptyProgress()
  for (const lesson of [1,2,3] as const) data = finishLesson(data,lesson,cold())
  const running = runningCheckpoint()
  data = finishLesson(data,4,running)
  running.p.controls.Bus1 = 1
  data = finishLesson(data,5,running)
  expect(data).toMatchObject({completed:5,current:5,starts:{5:{p:{controls:{Bus1:0}}}}})
  const again = cold()
  again.p.controls.Throttle = .16
  const retrained = finishLesson(data,2,again)
  expect(retrained).toMatchObject({completed:5,current:3,starts:{3:again,5:data.starts[5]}})
  expect(writeProgress(retrained)).toBe('')
  expect(readProgress().data).toEqual(retrained)
})

test('目录选择重练第一课后刷新，保留完成进度，仍由冷舱开始',()=>{
  const data = finishLesson(emptyProgress(),1,cold())
  expect(writeProgress(data)).toBe('')
  expect(writeProgress({...data,current:1},data)).toBe('')
  const restored = readProgress()
  expect(restored.warning).toBe('')
  expect(restored.data).toEqual({...data,current:1,completed:1})
  expect(restored.data.starts[1]).toBeUndefined()
})

test('只保留最近十份交卷摘要，最新在前，累计独立计数，不存答案或操作回放',()=>{
  const attempt = {...failed,answers:{oil:'压力未建立'},tape:[1]}
  let data = addAttempt(emptyProgress(),attempt)
  expect(data.passed).toBe(0)
  for (let i=1;i<=11;i++) {
    const passed = i%2===1
    data = addAttempt(data,{...attempt,date:failed.date+i,passed,mistakes:passed ? [] : ['供电']})
  }
  expect(data).toMatchObject({total:12,passed:6})
  expect(data.attempts).toHaveLength(10)
  expect(data.attempts[0]).toEqual({date:1780000000134,duration:27,passed:true,mistakes:[]})
  expect(data.attempts[9]).toEqual({...failed,date:1780000000125})
  expect(writeProgress(data)).toBe('')
  expect(readProgress().data).toEqual(data)
  expect(stored.get(key)).not.toMatch(/answers|tape/)
})

test.each([
  {Key:4},{Standby:-1},{Roll:-1},{Pitch:.5},{Rudder:1},{BrakeL:.2},{BrakeR:1}
])('瞬时件 %j 尚未释放时不能完成小课，也不能从存档恢复',controls=>{
  const checkpoint = cold()
  Object.assign(checkpoint.p.controls,controls)
  const data = emptyProgress()
  expect(finishLesson(data,1,checkpoint)).toEqual(data)
  const invalid = {...data,completed:1,current:2 as const,starts:{2:checkpoint}}
  expect(writeProgress(invalid)).toContain('仅本次')
  stored.set(key,JSON.stringify(invalid))
  expect(readProgress().warning).toContain('仅本次')
})

test.each([
  {Bat:0,pfdTicks:24,mfdTicks:0},
  {Bat:0,pfdTicks:0,mfdTicks:24},
  {Bat:0,pfdTicks:24,mfdTicks:24},
  {Bat:1,pfdTicks:24,mfdTicks:24}
])('断电屏幕不能保留自检计时，更改偏好不会覆盖异常存档 %j',({Bat,pfdTicks,mfdTicks})=>{
  const checkpoint = cold()
  checkpoint.p.controls.Bat = Bat
  Object.assign(checkpoint.p,{pfdTicks,mfdTicks})
  const raw = JSON.stringify({...emptyProgress(),completed:1,current:2,starts:{2:checkpoint}})
  stored.set(key,raw)
  const {data,warning} = readProgress()
  expect(warning).toContain('仅本次')
  expect(data).toEqual(emptyProgress())
  expect(writeProgress({...data,night:true,sound:true})).toContain('仅本次')
  expect(stored.get(key)).toBe(raw)
})

test('坏档只提示，自动保存不能覆盖，明确清除只影响本课程版本',()=>{
  const other = ['learning-airplane-driving:c172-g1000:v2','learning-airplane-driving:a320neo:v1']
  for (const name of other) stored.set(name,'其他进度')
  const checkpoint = cold()
  const data = {...emptyProgress(),completed:1,current:2,starts:{2:checkpoint}}
  const withPanel = (change:object)=>({...data,starts:{2:{...checkpoint,p:{...checkpoint.p,...change}}}})
  const invalid = [
    null,{}, {...data,night:undefined}, {...data,current:0}, {...data,current:3}, {...data,completed:6}, {...data,starts:{}},
    {...data,starts:{1:checkpoint,2:checkpoint}}, {...data,starts:{2:{...checkpoint,checks:{tested:false}}}},
    withPanel({controls:{}}),withPanel({controls:{...checkpoint.p.controls,Throttle:1.5}}),
    withPanel({engine:'cranking'}),withPanel({engine:'running',steadyTicks:1}),withPanel({crankTicks:2}),
    withPanel({rpm:-1}),withPanel({pfdTicks:25}),withPanel({oil:undefined}),withPanel({flapAngle:31}),
    {...data,total:1,passed:2,attempts:[failed]}, {...data,total:1,attempts:[{...failed,duration:1.5}]},
    {...data,total:1,attempts:[{...failed,mistakes:[1]}]}, {...data,total:1,attempts:[{...failed,date:-1}]}
  ]
  for (const raw of ['{','',...invalid.map(item=>JSON.stringify(item))]) {
    stored.set(key,raw)
    const result = readProgress()
    expect(result.warning,raw).toContain('仅本次')
    expect(result.data).toEqual(emptyProgress())
    expect(writeProgress(addAttempt(result.data,failed))).toContain('仅本次')
    expect(stored.get(key)).toBe(raw)
  }
  expect(clearProgress()).toBe('')
  expect(stored.has(key)).toBe(false)
  expect(readProgress().warning).toBe('')
  for (const name of other) expect(stored.get(name)).toBe('其他进度')
})

test('旧页面载入的空进度不能覆盖后来的成绩，明确清除才可恢复初始状态',()=>{
  const first = addAttempt(emptyProgress(),failed)
  expect(writeProgress(first)).toBe('')
  expect(writeProgress(emptyProgress())).toContain('仅本次')
  expect(readProgress().data).toEqual(first)
  expect(clearProgress()).toBe('')
  expect(readProgress().data).toEqual(emptyProgress())
})

test('旧页面修改偏好不能恢复另一页清除的考试，也不能覆盖同次数的新成绩',()=>{
  const previous = addAttempt(emptyProgress(),failed)
  expect(writeProgress(previous)).toBe('')
  const stale = readProgress().data
  expect(clearProgress()).toBe('')
  expect(writeProgress({...stale,night:true},stale)).toContain('仅本次')
  expect(stored.has(key)).toBe(false)
  const replacement = addAttempt(emptyProgress(),{...failed,mistakes:['发动机']})
  expect(writeProgress(replacement)).toBe('')
  expect(writeProgress({...stale,sound:true},stale)).toContain('仅本次')
  expect(readProgress().data).toEqual(replacement)
})

test('拒绝访问时不影响当前练习，写入超限时原成绩不丢失',()=>{
  const first = addAttempt(emptyProgress(),failed)
  expect(writeProgress(first)).toBe('')
  localStorage.setItem = ()=>{ throw new DOMException('配额不足','QuotaExceededError') }
  const next = addAttempt(first,failed)
  expect(writeProgress(next,first)).toContain('保存失败')
  expect(readProgress().data).toEqual(first)
  vi.stubGlobal('localStorage',undefined)
  const {data,warning} = readProgress()
  expect(warning).toContain('仅本次')
  expect(addAttempt(data,failed).total).toBe(1)
  expect(writeProgress(next)).toContain('仅本次')
  expect(clearProgress()).toContain('仅本次')
})

test('旧版 v1 检查点保留个人 COM1 待用值，补齐电台后可保存；残缺或非法状态仍拒绝',()=>{
  const checkpoint=cold()
  checkpoint.p.controls.COM=126925
  const old=finishLesson(emptyProgress(),1,checkpoint)
  const raw=JSON.stringify(old,(name,value)=>['com','nav','NavListen1','NavListen2'].includes(name)?undefined:value)
  stored.set(key,raw)
  const {data,warning}=readProgress()
  expect(warning).toBe('')
  expect(data.starts[2]?.p).toMatchObject({controls:{COM:126925},com:{active1:118300,active2:123450,standby2:119800,selected:1}})
  expect(stored.get(key)).toBe(raw)
  expect(writeProgress({...data,night:true},data)).toBe('')
  for (const change of [{selected:0},{active1:136990},{active2:undefined},{standby2:118001},{extra:1}]) {
    const invalid=structuredClone(data)
    Object.assign(invalid.starts[2]!.p.com,change)
    stored.set(key,JSON.stringify(invalid))
    expect(readProgress().warning).toContain('损坏')
  }
})

test.each(['8.6','9.1'])('%s 检查点保留频率与音量，音频板补默认选择，拒绝携带 PTT 的存档',version=>{
  const point=cold()
  Object.assign(point.p.controls,{COM:121925,COMVolume:.28})
  Object.assign(point.p.com,{selected:2,active2:120825})
  const old=finishLesson(emptyProgress(),1,point)
  const raw=JSON.stringify(old,(k,v)=>{
    if (['nav','NavListen1','NavListen2'].includes(k)) return undefined
    if (k==='com') return version==='8.6'?undefined:{selected:2,active1:118300,active2:120825,standby2:119800}
    return ['Mic1','Mic2','Listen1','Listen2','PttL','PttR'].includes(k)?undefined:v
  })
  stored.set(key,raw)
  const {data,warning}=readProgress()
  expect(warning).toBe('')
  const p=data.starts[2]!.p
  expect(p.controls).toMatchObject({Mic1:1,Listen1:1,PttL:0,COM:121925,COMVolume:.28})
  expect(p.com.active2).toBe(version==='8.6'?123450:120825)
  expect(stored.get(key)).toBe(raw)
  expect(writeProgress({...data,night:true},data)).toBe('')
  for (const change of [{PttR:1},{Mic1:0},{Listen1:0},{Mic2:undefined}]) {
    const next=structuredClone(data)
    Object.assign(next.starts[2]!.p.controls,change)
    stored.set(key,JSON.stringify(next))
    expect(readProgress().warning).toContain('损坏')
  }
})

test('9.2 个人频率、收发选择和成绩可续存，NAV 缺项或非法频道拒绝覆盖',()=>{
  const point=cold()
  Object.assign(point.p.controls,{NAV:11115,NAVVolume:.34,Mic1:0,Mic2:1,Listen2:1})
  const old=addAttempt(finishLesson(emptyProgress(),1,point),failed)
  const raw=JSON.stringify(old,(k,v)=>['nav','NavListen1','NavListen2'].includes(k)?undefined:v)
  stored.set(key,raw)
  const {data,warning}=readProgress()
  expect(warning).toBe('')
  expect(data.attempts).toEqual([failed])
  expect(data.starts[2]?.p).toMatchObject({controls:{NAV:11115,NAVVolume:.34,Mic2:1,Listen2:1,NavListen1:0},nav:{active1:11260,selected:1}})
  expect(stored.get(key)).toBe(raw)
  const base=structuredClone(data)
  Object.assign(data.starts[2]!.p.nav,{selected:2,active2:11225,id2:true})
  expect(writeProgress(data,base)).toBe('')
  expect(readProgress().data).toEqual(data)
  for (const missing of ['nav','NavListen1','NavListen2']) {
    stored.set(key,JSON.stringify(data,(k,v)=>k===missing?undefined:v))
    expect(readProgress().warning).toContain('损坏')
  }
  for (const change of [{active1:11391},{id2:2},{selected:0},{vol1Ticks:21},{volume2:1.1},{standby2:undefined}]) {
    const invalid=structuredClone(data)
    Object.assign(invalid.starts[2]!.p.nav,change)
    stored.set(key,JSON.stringify(invalid))
    expect(readProgress().warning).toContain('损坏')
  }
})

test('9.3 存档续读补待机码，检查点仅保留有效码和模式，非法码不覆盖',()=>{
  const data=finishLesson(emptyProgress(),1,cold())
  const raw=JSON.stringify(data,(k,v)=>k==='xpdr'?undefined:v)
  stored.set(key,raw)
  const old=readProgress()
  expect(old.warning).toBe('')
  expect(old.data.starts[2]!.p.xpdr).toMatchObject({code:'1200',mode:'STBY'})
  expect(stored.get(key)).toBe(raw)
  const point=cold()
  Object.assign(point.p.xpdr,{code:'0123',mode:'ON',page:'code',draft:'1',timeout:100,ident:80})
  const next=finishLesson(old.data,1,point)
  expect(writeProgress(next,old.data)).toBe('')
  expect(readProgress().data.starts[2]!.p.xpdr).toEqual({code:'0123',mode:'ON',page:'home',draft:'',timeout:0,ident:0})
  stored.set(key,JSON.stringify(next,(k,v)=>k==='code'?'0189':v))
  expect(readProgress().warning).toContain('损坏')
})

test('9.4 个人检查点续存保留 COM 与应答机，退出课堂不带入最近机场窗口',()=>{
  const point=cold()
  point.p.controls.COM=122425
  point.p.xpdr.code='2613'
  const raw=JSON.stringify(finishLesson(emptyProgress(),1,point),(key,value)=>key==='nearest'?undefined:value)
  stored.set(key,raw)
  const {data,warning}=readProgress()
  expect(warning).toBe('')
  expect(data.starts[2]?.p).toMatchObject({controls:{COM:122425},xpdr:{code:'2613'},nearest:{alternate:false,list:null}})
  expect(stored.get(key)).toBe(raw)
  const actor=createActor(panel,{input:'powered'}).start()
  actor.send({type:'FMS',action:'nrst',screen:'display',steps:1})
  const next=finishLesson(data,2,{p:actor.getSnapshot().context,checks:point.checks})
  expect(next.starts[3]?.p.nearest.list).toBeNull()
  expect(writeProgress(next,data)).toBe('')
})

test('10.1 检查点补齐地图，续存保留原频率与量程，拒绝带入未确认的右屏编辑',()=>{
  const point=cold()
  point.p.controls.Range=5
  point.p.com.standby2=120825
  const old=JSON.stringify(finishLesson(emptyProgress(),1,point),(k,v)=>k==='mfdPage'?undefined:v)
  stored.set(key,old)
  const {data,warning}=readProgress()
  expect(warning).toBe('')
  expect(data.starts[2]?.p).toMatchObject({controls:{Range:5},com:{standby2:120825},mfdPage:{page:'map',load:null,pointer:null}})
  expect(stored.get(key)).toBe(old)
  point.p.mfdPage.load=2
  const next=finishLesson(data,2,point)
  expect(next.starts[3]!.p.mfdPage.load).toBeNull()
  expect(writeProgress(next,data)).toBe('')
  for (const change of [{pointer:{x:1,y:1}},{load:0},{outer:undefined},{extra:1}]) {
    const invalid=structuredClone(next)
    Object.assign(invalid.starts[2]!.p.mfdPage,change)
    stored.set(key,JSON.stringify(invalid))
    expect(readProgress().warning).toContain('损坏')
  }
})

test.each(['9.4','10.1','10.2'])('%s 的个人调谐与气压保留，备用表补默认值，新增字段仍严格校验',version=>{
  const point=cold()
  Object.assign(point.p.controls,{Baro:3002,Heading:357,COM:120825})
  const old=finishLesson(emptyProgress(),1,point)
  const omit=['altimeter','StandbyBaro',...(version==='9.4'?['nearest']:[]),...(version==='10.2'?[]:['mfdPage'])]
  const raw=JSON.stringify(old,(k,v)=>omit.includes(k)?undefined:v)
  stored.set(key,raw)
  const {data,warning}=readProgress()
  expect(warning).toBe('')
  expect(data.starts[2]?.p.controls).toMatchObject({Baro:3002,StandbyBaro:2992,Heading:357,COM:120825})
  expect(stored.get(key)).toBe(raw)
  expect(writeProgress({...data,night:true},data)).toBe('')
  stored.set(key,JSON.stringify(data,(k,v)=>k==='StandbyBaro'?3150:v))
  expect(readProgress().warning).toContain('损坏')
})

test('旧档按 VOR1 恢复，保留原航道，新档保留选择并拒绝无效导航源',()=>{
  const point=cold()
  point.p.controls.Course=102
  const saved=finishLesson(emptyProgress(),1,point)
  const raw=JSON.stringify(saved,(k,v)=>k==='navSource'?undefined:v)
  stored.set(key,raw)
  expect(readProgress().data.starts[2]?.p).toMatchObject({navSource:1,controls:{Course:102}})
  expect(stored.get(key)).toBe(raw)
  for (const n of [0,2,3,-1,1.2,'1',null]) {
    stored.set(key,JSON.stringify(saved,(k,v)=>k==='navSource'?n:v))
    if (n===0 || n===2) expect(readProgress().data.starts[2]?.p.navSource).toBe(n)
    else expect(readProgress().warning).toContain('损坏')
  }
})

test('旧档补齐默认发动机栏，练习的累计器样例与未退出的菜单不能混入旧课',()=>{
  const data=finishLesson(emptyProgress(),1,cold())
  const old=JSON.parse(JSON.stringify(data))
  delete old.starts[2].p.eis
  stored.set(key,JSON.stringify(old))
  expect(readProgress().data.starts[2]?.p.eis).toEqual({sample:null,display:'home',mfd:'home'})
  old.starts[2].p.eis={sample:'eis-alt',display:'home',mfd:'system'}
  stored.set(key,JSON.stringify(old))
  expect(readProgress().warning).toContain('损坏')
})

test('直飞接入后可读旧检查点，继续冷舱课不带入活动目标和未完成的预览',()=>{
  const point=cold()
  point.p.controls.Course=102
  const raw=JSON.stringify(finishLesson(emptyProgress(),1,point),(k,v)=>k==='direct'?undefined:v)
  stored.set(key,raw)
  const {data,warning}=readProgress()
  expect(warning).toBe('')
  expect(data.starts[2]?.p).toMatchObject({controls:{Course:102},direct:{active:null,display:null,mfd:null}})
  expect(stored.get(key)).toBe(raw)
  const actor=createActor(panel,{input:'powered'}).start()
  for (const action of ['nrst','outer','direct','ent','ent','direct'] as const)
    actor.send({type:'FMS',action,screen:'display',steps:2})
  const p=actor.getSnapshot().context
  expect(p.direct.active?.id).toBe('SIMB')
  expect(p.direct.display?.phase).toBe('preview')
  const next=finishLesson(data,2,{p,checks:point.checks})
  expect(next.starts[3]?.p.direct).toEqual({active:null,display:null,mfd:null})
  expect(writeProgress(next,data)).toBe('')
})

test('地面旧档补空 AFCS，拒绝把巡航样例当作上一课起点',()=>{
  const data=finishLesson(emptyProgress(),1,cold())
  stored.set(key,JSON.stringify(data,(name,value)=>name==='afcs'?undefined:value))
  expect(readProgress()).toEqual({data,warning:''})
  const pilot={...cold(),p:createActor(panel,{input:'pilot'}).getSnapshot().context}
  expect(finishLesson(emptyProgress(),1,pilot).completed).toBe(0)
  stored.set(key,JSON.stringify({...data,starts:{2:pilot}}))
  expect(readProgress().warning).toContain('仅本次')
})

test('旧校表存档可恢复。新存档保留进入标准气压前的当地设定',()=>{
  const checkpoint=cold()
  checkpoint.p.controls.Baro=2992
  Object.assign(checkpoint.p.altimeter,{standard:true,previous:3001})
  const data=finishLesson(emptyProgress(),1,checkpoint)
  expect(writeProgress(data)).toBe('')
  expect(readProgress().data.starts[2]?.p.altimeter.previous).toBe(3001)
  stored.set(key,JSON.stringify(data,(name,value)=>name==='previous'?undefined:value))
  expect(readProgress().data.starts[2]?.p.altimeter).toMatchObject({standard:true,previous:2992})
})
