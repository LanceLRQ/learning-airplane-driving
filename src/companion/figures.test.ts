import { expect, test } from 'vitest'
import { existsSync } from 'node:fs'
import { segments } from './course'
import { figures } from './figures'
import { c172Photo } from './c172Photos'
import { workshopCards } from './workshopCards'

test('机外检查和双屏换位打开相应画面，避免用座舱全景代替局部定位',()=>{
  const [{steps},,,,electric]=segments
  const source=steps.map(s=>s.spot==='pair'?null:figures[s.spot].file)
  expect(source).toEqual(expect.arrayContaining(['nose','door']))
  const moved=electric.issues.find(i=>i.id==='moved')!
  expect(moved.spot!=='pair' && figures[moved.spot].file).toBe('running')
})

test('通电时能放大备用电池的电压电流，且不会看到发动机启动后的示例',()=>{
  const electrical=segments[1].steps.filter(s=>/VOLTS|AMPS/.test(s.action))
  expect(electrical).toHaveLength(2)
  for (const {spot} of electrical) {
    if (spot==='pair') throw Error('需要电气读数特写')
    expect(figures[spot].file).toBe('standby')
    expect(figures[spot].mark).toMatch(/VOLTS.*AMPS/)
    expect(figures[spot].box[3]).toBeLessThan(15)
  }
})

test('零基础可以分开查找点火钥匙、电源、灯光、油泵和加温，不用对着黑屏猜开关',()=>{
  const marks=segments[0].steps.map(step=>step.spot==='pair'?'':figures[step.spot].mark)
  expect(marks).toEqual(expect.arrayContaining(['OFF','STBY BATT','MASTER','LIGHTS','FUEL PUMP','PITOT HEAT','AVIONICS']))
  const last=segments[4].steps.slice(-2).map(s=>s.spot)
  expect(last).toEqual(['two','mfd'])
})

test('螺旋桨净空和低压告警分别指向机头和主屏告警区，正常示例不冒充游戏读数',()=>{
  const prop=segments[1].steps.find(s=>s.title.includes('螺旋桨'))!
  const alert=segments[4].steps.find(s=>s.action.includes('LOW VOLTS'))!
  expect(prop.spot!=='pair' && figures[prop.spot].mark).toBe('螺旋桨')
  expect(alert.spot!=='pair' && figures[alert.spot].mark).toBe('告警区')
  expect(alert.feedback).toContain('图中')
})

test('每个控件的示例图都能从产品目录打开，目标框完整落在图中',()=>{
  for (const scene of Object.values(figures)) {
    expect(existsSync('public/companion/'+scene.file+'.webp'),scene.file).toBe(true)
    const [x,y,w,h]=scene.box
    expect(w).toBeGreaterThan(0)
    expect(h).toBeGreaterThan(0)
    expect(x).toBeGreaterThanOrEqual(0)
    expect(y).toBeGreaterThanOrEqual(0)
    expect(x+w).toBeLessThanOrEqual(100)
    expect(y+h).toBeLessThanOrEqual(100)
  }
})

test('C172 入门五段、八道排错题、整套六段和通信两卷均按步骤绑定本机操作与反馈图',()=>{
  const groups=[...segments.map((s,i)=>({...s,target:String(i+1)})),...workshopCards.flatMap(c=>c.segments)]
  expect(groups).toHaveLength(21)
  expect(groups.slice(0,19).flatMap(g=>g.steps)).toHaveLength(98)
  for(const {target,steps} of groups) for(const [i,{spot,title}] of steps.entries()) {
    const guide=c172Photo(target,i,spot)!
    expect(guide,target+' '+title).toBeDefined()
    expect(c172Photo(target,i,'unknown')).toBeUndefined()
    expect(c172Photo(target,steps.length,spot)).toBeUndefined()
    expect(c172Photo('a320/power',i,spot)).toBeUndefined()
    for(const {file,box:[x,y,w,h],caption} of [...guide.action,...guide.result]) {
      expect(file).not.toMatch(/^air-/)
      expect(existsSync('public/companion/'+file+'.webp'),file).toBe(true)
      expect(x>=0 && y>=0 && w>0 && h>0 && x+w<=100 && y+h<=100,title).toBe(true)
      expect(caption,title).toMatch(/[\u4e00-\u9fff]/)
    }
    expect(guide.action).not.toEqual(guide.result)
  }
})

test('同一控件的电压、电流、预注、启动和关车各有对应的状态和读数',()=>{
  const feedback=(part:string,i:number,spot:string)=>c172Photo(part,i,spot)!.result[0]
  expect(feedback('2',3,'reserve').box).not.toEqual(feedback('2',4,'reserve').box)
  expect(feedback('5',0,'power').box).not.toEqual(feedback('5',1,'power').box)
  expect(feedback('3',2,'mix').file).toBe('flow')
  expect(feedback('3',4,'mix').file).toBe('zero')
  expect(feedback('3',7,'pair').file).toBe('initrun')
  const setup='workshop/turnaround/setup'
  expect(feedback(setup,3,'baro').file).toBe('c172-baro')
  expect(c172Photo(setup,5,'direct')!.action[0].file).toBe('c172-activate')
  const [x,y,w,h]=c172Photo('workshop/turnaround/cross',2,'direct')!.action[0].box
  // 航线两端 SIMA、SIMB 在地图原图上的位置。
  for (const [px,py] of [[91.4,44],[80.8,57.2]]) expect(x<px && px<x+w && y<py && py<y+h).toBe(true)
  const park='workshop/turnaround/park'
  expect(feedback(park,0,'throttle').file).toBe('c172-idle')
  expect(feedback(park,2,'mix').file).toBe('c172-coast')
  expect(feedback(park,3,'zero').file).toBe('c172-zero')
  expect(feedback(park,5,'selector').file).toBe('c172-left')
})

test('综合启动先结束预注，点火松手同时推富，随后检查持续转速与油压',()=>{
  const start='workshop/turnaround/start'
  expect(c172Photo(start,3,'pump')!.action[1].file).toBe('rich')
  const endPrime=c172Photo(start,4,'flow')!.action[0]
  expect(endPrime.file).toBe('mix')
  expect(endPrime.caption).toContain('切断')
  const {action,result}=c172Photo(start,5,'pair')!
  expect(action.map(frame=>frame.file)).toEqual(['start','rich'])
  expect(action.map(frame=>frame.caption).join('')).toMatch(/点火.*松手.*同时.*推富/)
  expect(result.map(frame=>frame.file)).toEqual(['both','initrun'])
  expect(result[1].caption).toMatch(/RPM.*维持/)
  expect(c172Photo(start,6,'oil')!.result[0].caption).toContain('OIL PRES')
})

test('右屏开机与黑屏排查共用自检图，各自提示当前要看的状态',()=>{
  const boot=c172Photo('5',4,'avionics')!.result[0]
  const selfTest=c172Photo('workshop/mfd-b',0,'two')!.result[0]
  expect(boot.file).toBe(selfTest.file)
  expect(boot.caption).toContain('开始自检')
  expect(selfTest.caption).toContain('已得电')
})

test('升降题先框出 VS，再单独标出各自的 NOSE 键',()=>{
  for (const [id,sign] of [['a','+'],['b','−']]) {
    const {action}=c172Photo('workshop/altitude-'+id,1,'vsMode')!
    expect(action).toHaveLength(2)
    expect(action[0].caption).toContain('VS')
    expect(action[1].caption).toContain('NOSE '+sign)
    expect(action[1].box[1]).toBeGreaterThan(action[0].box[1]+action[0].box[3])
    expect(action[1].box[0]>action[0].box[0]).toBe(id==='b')
  }
})

test('排查先看本题的起点，再看纠正后的读数，不混淆停机、航线与爬降',()=>{
  const first=(id:string,spot:string)=>c172Photo('workshop/'+id,0,spot)!
  expect(first('mfd-a','battery').result[0].file).toBe('c172-dark')
  expect(first('mfd-b','two').result[0].file).toBe('c172-self')
  expect(first('com2-b','com2').result[0].file).toBe('c172-muted')
  expect(first('route-a','cdi').action[0].file).toBe('c172-route-a')
  expect(first('route-b','hsi').action[0].file).toBe('c172-route-b')
  for (const id of ['a','b']) {
    expect(c172Photo('workshop/route-'+id,1,'navMode')!.result[0].file).toBe('c172-nav-'+id)
    expect(c172Photo('workshop/altitude-'+id,1,'vsMode')!.result[0].file).toBe('c172-vs-'+id)
  }
})

test('启动特写在静音下也能按 RPM 跃升松匙',()=>{
  expect(c172Photo('3',6,'key')!.action[0].caption).toMatch(/RPM.*跃升.*松/)
})

test('通信 B 卷各步图解只用本卷实拍和驾驶盘，按下与松开分别显示 TX 和消失',()=>{
  const segment=workshopCards.find(c=>c.id==='comB')!.segments[0]
  for(const [i,{spot}] of segment.steps.entries()) {
    const photo=c172Photo(segment.target,i,spot)!
    if(spot==='pair') throw Error('需要通信定位图')
    const files=[figures[spot].file,...photo.action.map(f=>f.file),...photo.result.map(f=>f.file)]
    for(const file of files) expect(file).toMatch(/^c172-(radio-b-|ptt$)/)
    if(i===3) expect(photo.result[0].caption).toContain('COM2 现用旁显示 TX')
    if(i===4) expect(photo.result[0].caption).toContain('COM2 的 TX 消失')
  }
})
