import { expect, test } from 'vitest'
import { initialModes } from './airliners/737/modes'
import { boeingPracticeHit, boeingSample } from './boeingInputs'
import { allLocateTargets, locateRoute } from './locateTraining'

test('737 八个专项均可按卡片独立进入，有已说明的固定初态',()=>{
  for(const id of ['bat','ground-available','grd-pwr','apu-gen','duct','engine-start','start-levers','fma']) {
    expect.soft(locateRoute('#/locate-training/737/'+id+'/single')).toMatchObject({aircraft:'737',target:id,single:true})
    const item=allLocateTargets('737').find(target=>target.id===id)
    expect.soft(item?.card).toBe(id)
    expect.soft(item?.setup).toBeTruthy()
  }
})

test('电瓶护盖已开，只有拨杆实际由 OFF 到 ON 才算接通',()=>{
  const state=boeingSample('bat')
  expect(state.systems).toMatchObject({guardOpen:true,battery:false})
  for(const name of ['bat-guard','batLabel','ground-available']) {
    const r=boeingPracticeHit('bat',state,name,'press')
    expect(r.success).toBe(false)
    expect(r.state).toBe(state)
  }
  const r=boeingPracticeHit('bat',state,'batCap','press')
  expect(r).toMatchObject({id:'bat',success:true,state:{systems:{guardOpen:true,battery:true}}})
  expect(boeingPracticeHit('bat',r.state,'bat','press').success).toBe(false)
  expect(boeingPracticeHit('bat',initialModes('manual'),'bat','press').success).toBe(false)
})

test('外电可用灯只读，点拨杆也不能在读灯题改变供电来源',()=>{
  const state=boeingSample('ground-available')
  expect(state.systems).toMatchObject({externalAvailable:true,externalInUse:false,apuGen:[true,true]})
  for(const name of ['grd-pwrCap','grd-on','apu-off-busText','ground-availableText']) {
    const r=boeingPracticeHit('ground-available',state,name,'press')
    expect(r.state).toBe(state)
    expect(r.success).toBe(name==='ground-availableText')
  }
  expect(boeingPracticeHit('ground-available',state,'ground-available','press')).toMatchObject({id:'ground-available',success:true})
})

test('外电必须可用并在拨杆上向 ON 请求后松开，灯、印字、错向、未释放都不通过',()=>{
  const state=boeingSample('grd-pwr')
  for(const name of ['ground-availableText','grd-on','grd-off','grd-pwrLabel'])
    expect(boeingPracticeHit('grd-pwr',state,name,'right',undefined,true).success).toBe(false)
  expect(boeingPracticeHit('grd-pwr',state,'grd-pwr','right').success).toBe(false)
  expect(boeingPracticeHit('grd-pwr',state,'grd-pwr','left',undefined,true).success).toBe(false)
  const absent=initialModes('manual')
  const blocked=boeingPracticeHit('grd-pwr',absent,'grd-pwr','right',undefined,true)
  expect(blocked.success).toBe(false)
  expect(blocked.state).toBe(absent)
  const result=boeingPracticeHit('grd-pwr',state,'grd-pwrCap','right',undefined,true)
  expect(result).toMatchObject({id:'grd-pwr',success:true,state:{systems:{externalInUse:true,apuGen:[false,false]}}})
})

test('只指认左 APU GEN，启动电门和右侧电门不算，机况保持',()=>{
  const state=boeingSample('apu-gen')
  for(const name of ['apu','apu-gen-2Cap','gen-1','apu-gen-1Cap']) {
    const r=boeingPracticeHit('apu-gen',state,name,'press')
    expect(r.state).toBe(state)
    expect(r.success).toBe(name==='apu-gen-1Cap')
  }
})

test('供气样例按整块双针管压表读数，温度表与失电表不算',()=>{
  const state=boeingSample('duct')
  const r=boeingPracticeHit('duct',state,'duct-press','press')
  expect(r).toMatchObject({id:'duct',success:true})
  expect(r.state).toBe(state)
  expect(r.feedback).toContain('左 38 · 右 34 PSI')
  expect(boeingPracticeHit('duct',state,'air-temp','press').success).toBe(false)
  expect(boeingPracticeHit('duct',boeingSample('bat'),'duct-press','press').success).toBe(false)
})

test('一号选择器左转带转，二号、档位印字、反向操作不算',()=>{
  const state=boeingSample('engine-start')
  for(const name of ['eng-start-2','eng-start-1-grdLabel','start-1Cap'])
    expect(boeingPracticeHit('engine-start',state,name,'left').success).toBe(false)
  expect(boeingPracticeHit('engine-start',state,'eng-start-1','right').success).toBe(false)
  const r=boeingPracticeHit('engine-start',state,'eng-start-1Line','left')
  expect(r).toMatchObject({id:'engine-start',success:true,state:{systems:{left:{grd:true,phase:'motoring'}}}})
  expect(r.state.systems.right).toEqual(state.systems.right)
})

test('推力座一号启动手柄只指认，二号、推力杆、顶板启动选择器不算',()=>{
  const state=boeingSample('start-levers')
  for(const name of ['start-2Cap','thrust-1','eng-start-1','start-1Cross1']) {
    const r=boeingPracticeHit('start-levers',state,name,'press')
    expect(r.state).toBe(state)
    expect(r.success).toBe(name==='start-1Cross1')
  }
})

test('FMA 只收机长主屏可读的横向生效行，排除相邻列、预位行、镜像及 MCP',()=>{
  const state=boeingSample('fma')
  const hit=(name:string,x=637,y=23,s=state)=>boeingPracticeHit('fma',s,name,'press',{x:x/1024,y:y/768})
  for(const [x,y] of [[508,23],[766,23],[637,55],[637,103]]) expect(hit('pfd',x,y).success).toBe(false)
  expect(hit('right-pfd',380).success).toBe(false)
  expect(hit('headingWindow').success).toBe(false)
  expect(hit('pfd',637,23,boeingSample('bat')).success).toBe(false)
  expect(hit('pfd',637,23,{...state,systems:{...state.systems,selfTest:true}}).success).toBe(false)
  const r=hit('pfd')
  expect(r).toMatchObject({id:'fma',success:true})
  expect(r.feedback).toContain('HDG SEL')
  expect(r.state).toBe(state)
})

test('基础四题中读表与指认不动护盖和航向',()=>{
  const state=boeingSample('meters')
  expect(boeingPracticeHit('meters',state,'bat-guard','press')).toMatchObject({success:false,state})
  expect(boeingPracticeHit('tiller',state,'heading','right')).toMatchObject({success:false,state})
})
