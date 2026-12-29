import { expect, test } from 'vitest'
import { initialEngines, type Engines } from './airliners/a320/engines'
import { initialModes } from './airliners/a320/modes'
import { systemIndications } from './airliners/a320/systems'
import { airbusLocateHit, airbusSample } from './airbusLocate'
import { airbusTargets } from './airbusTargets'

const pixel=(x:number,y:number)=>({x:x/768,y:y/768})

function reject(id:string,state:Engines,names:string[]) {
  for(const name of names) {
    const result=airbusLocateHit(state,id,name,'press',pixel(431,34))
    expect(result.success,name).toBe(false)
    expect(result.state,name).toBe(state)
  }
}

test('八项固定情景与速查卡逐项对应',()=>{
  expect(airbusTargets.map(t=>t.card)).toEqual(['ext-pwr','sd','apu-master','apu-start','apu-bleed','eng-mode','eng-2','fma'])
  for(const t of airbusTargets) {
    expect(t.setup).toBeTruthy()
    expect(t.id).toBe(t.card)
  }
})

test('外电铭牌只读灯态，按键与灯面都不能换源',()=>{
  const id='ext-pwr',state=airbusSample(id)
  expect(systemIndications(state)).toMatchObject({external:'AVAIL',source:'APU GEN'})
  reject(id,state,['ext-pwr','ext-pwrAvail','ext-pwrOn','apu-gen','bat-2'])
  const result=airbusLocateHit(state,id,'external-read','press')
  expect(result).toMatchObject({id,success:true,feedback:expect.stringContaining('AVAIL')})
  expect(result.state).toBe(state)
  expect(airbusLocateHit({...state,externalInUse:true},id,'ext-pwrLegend','press').feedback).toContain('ON')
  expect(airbusLocateHit({...state,externalAvailable:false},id,'external-read','press').success).toBe(false)
})

test('SD 只认自检完成后 ELEC 页交流源名称，拒绝上屏、页键、电压与黑屏',()=>{
  const id='sd',state=airbusSample(id)
  expect(systemIndications(state).sd).toBe('ELEC')
  const hit=(x:number,y:number,s=state)=>airbusLocateHit(s,id,'sd','press',pixel(x,y))
  for(const x of [184,584]) {
    const result=hit(x,542)
    expect(result).toMatchObject({id,success:true,feedback:expect.stringContaining('APU GEN')})
    expect(result.state).toBe(state)
  }
  for(const name of ['ewd','ecam-elec','pfd']) expect(airbusLocateHit(state,id,name,'press',pixel(184,542)).success).toBe(false)
  for(const [x,y] of [[184,130],[384,545],[184,590],[584,625]]) expect(hit(x,y).success).toBe(false)
  for(const s of [{...state,selfTest:true},initialEngines('cold'),airbusSample('apu-bleed')]) expect(hit(184,542,s).success).toBe(false)
  expect(airbusLocateHit(state,id,'sd','press').success).toBe(false)
})

test('APU 主开关只接受实按，未供电时不能接通',()=>{
  const id='apu-master',state=airbusSample(id)
  expect(state.master).toBe(false)
  reject(id,state,['apu-masterLabel','apu-start','apu-bleed','ecam-apu'])
  expect(airbusLocateHit(initialEngines('cold'),id,id,'press').success).toBe(false)
  expect(airbusLocateHit(state,id,id,'press')).toMatchObject({id,success:true,state:{master:true,starting:false}})
})

test('APU 启动只发出请求，未接通主开关或重复请求都不通过',()=>{
  const id='apu-start',state=airbusSample(id)
  reject(id,state,['apu-startLabel','apu-master','apu-masterOn','apu-startAvail','ecam-apu'])
  expect(airbusLocateHit(airbusSample('apu-master'),id,id,'press').success).toBe(false)
  const result=airbusLocateHit(state,id,id,'press')
  expect(result).toMatchObject({id,success:true,state:{master:true,starting:true,apuOnline:false}})
  expect(systemIndications(result.state).start).toBe('ON')
  expect(airbusLocateHit(result.state,id,id,'press').success).toBe(false)
})

test('运行中的 APU 选择引气，发电机和左右发动机引气都不算',()=>{
  const id='apu-bleed',state=airbusSample(id)
  reject(id,state,['apu-gen','apu-bleedLabel','eng-bleed-1','eng-bleed-2','ecam-bleed'])
  expect(airbusLocateHit(airbusSample('apu-start'),id,id,'press').success).toBe(false)
  const result=airbusLocateHit(state,id,id,'press')
  expect(result).toMatchObject({id,success:true,state:{bleed:true}})
  expect(systemIndications(result.state).air).toBe(true)
})

test('ENG MODE 只接受旋钮或指针右转，从 NORM 选到 IGN/START',()=>{
  const id='eng-mode',state=airbusSample(id)
  expect(state.ignition).toBe(false)
  reject(id,state,[id,'eng-1','eng-2'])
  expect(airbusLocateHit(state,id,id,'left').success).toBe(false)
  expect(airbusLocateHit(state,id,'eng-2','right').success).toBe(false)
  for(const name of [id,'eng-modeLine'])
    expect(airbusLocateHit(state,id,name,'right')).toMatchObject({id,success:true,state:{ignition:true,right:{master:false}}})
})

test('右发主开关只指认实物与柄上的 ENG 2 字样，保持双发原位',()=>{
  const id='eng-2',state=airbusSample(id)
  reject(id,state,['eng-1','eng-1Legend','eng-mode','eng-bleed-2','gen-2'])
  for(const name of [id,'eng-2Legend']) {
    const result=airbusLocateHit(state,id,name,'press')
    expect(result).toMatchObject({id,success:true})
    expect(result.state).toBe(state)
  }
  expect(state.right.master).toBe(false)
})

test('机长 PFD 只读横向有效模式，排除预位行、相邻列、副驾、FCU 和无显示状态',()=>{
  const id='fma',state=airbusSample(id)
  reject(id,state,['fcu','hdg','right-pfd','nd','pfd-transfer'])
  const hit=(x:number,y:number,s=state)=>airbusLocateHit(s,id,'pfd','press',pixel(x,y))
  const result=hit(431,34)
  expect(result).toMatchObject({id,success:true,feedback:expect.stringContaining('HDG')})
  expect(result.state).toBe(state)
  expect(hit(431,34,initialModes('track')).feedback).toContain('NAV')
  for(const [x,y] of [[431,83],[265,44],[688,44],[384,398]]) expect(hit(x,y).success).toBe(false)
  expect(hit(431,34,{...state,selfTest:true}).success).toBe(false)
  expect(hit(431,34,airbusSample('sd')).success).toBe(false)
  expect(airbusLocateHit(state,id,'pfd','press').success).toBe(false)
})
