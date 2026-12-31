import { createActor } from 'xstate'
import { expect, test } from 'vitest'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { instrumentData } from './Instruments'
import { panel, type Control } from './panel'
import { hpa, turnHpa } from './altimeter'
import { recorder } from './session'
import { appendMoment } from './timeline'

function cockpit(scene:'altimeter'|'altimeter-alt'='altimeter') {
  const actor=createActor(panel,{input:scene}).start()
  const tape=recorder(actor)
  const p=()=>actor.getSnapshot().context
  let round:GroundRound={scene,picks:[]}
  tape.listen((_,a,b,input)=>{round=groundTransition(round,a,b,input)})
  const set=(id:Control,value:number)=>tape.send({type:'SET',id,value})
  const keys=(...keys:number[])=>keys.forEach(key=>tape.send({type:'PFD',key}))
  const read=(row:number,screen:'display'|'mfd'='display')=>{round=groundRead(round,p(),screen,row,tape.elapsed())}
  return {p,tape,set,keys,read,data:()=>instrumentData(p()),step:()=>groundStep(round,p()),picks:()=>round.picks}
}

test('静压不变，两表只跟随自己的气压窗，预选不升降，跨零和行程限位可恢复',()=>{
  const {set,data}=cockpit()
  expect(data()).toMatchObject({indicated:480,standbyAltitude:480,baro:'29.90',altitude:1500})
  set('Baro',2996)
  expect(data()).toMatchObject({indicated:540,standbyAltitude:480})
  set('StandbyBaro',2996)
  set('Altitude',2700)
  set('Heading',362)
  expect(data()).toMatchObject({indicated:540,standbyAltitude:540,altitude:2700,heading:'002°',actualHeading:347})
  set('Baro',2942)
  set('StandbyBaro',2941)
  expect(data()).toMatchObject({indicated:0,standbyAltitude:-10})
  set('Baro',2500)
  set('StandbyBaro',3300)
  expect(data()).toMatchObject({indicated:-1420,standbyAltitude:1580})
  set('Baro',2990)
  set('StandbyBaro',2990)
  expect(data()).toMatchObject({indicated:480,standbyAltitude:480})
})

test('主表单独设压后，备用静压拉钮只改变行程，不改变两表读数',()=>{
  const {set,p,data}=cockpit('altimeter-alt')
  set('Baro',2986)
  for (const value of [1,0]) {
    set('AltStatic',value)
    expect(p().controls).toMatchObject({AltStatic:value,Baro:2986,StandbyBaro:2994})
    expect(data()).toMatchObject({indicated:-20,standbyAltitude:60,altitude:3500})
  }
})

test('换单位不改原值或启用 STD，菜单不串台，按 STD 回顶层且回放保留动作',()=>{
  const {p,set,data,tape,keys,read,picks}=cockpit()
  set('Baro',2993)
  keys(4,9)
  for (let i=0;i<100;i++) keys(7,6)
  keys(7,11,11)
  expect(data()).toMatchObject({indicated:510,baro:'1014',unit:'HPA',standard:false})
  read(14)
  expect(picks()).toHaveLength(0)
  tape.send({type:'FMS',screen:'mfd',action:'outer',steps:1})
  const mfd=p().mfdPage
  tape.step(2)
  keys(4,10)
  expect(data()).toMatchObject({keys:'home',baro:'1013',unit:'HPA',standard:true,indicated:500,standbyAltitude:480})
  tape.step(2)
  keys(4,9,6,11,11)
  expect(data()).toMatchObject({baro:'29.92',unit:'IN',standard:true})
  set('Baro',2991)
  expect(data().standard).toBe(false)
  expect(p().mfdPage).toEqual(mfd)
  tape.replay()
  tape.step(2)
  expect(data()).toMatchObject({baro:'1013',standard:true})
  tape.step(2)
  expect(data()).toMatchObject({baro:'29.91',standard:false})
})

test('关电或自检无主表样本，备用仍可调读，恢复后清除旧证据',()=>{
  const {read,set,keys,picks,data,tape}=cockpit()
  keys(4,9,7,11,10)
  read(14)
  expect(picks()[0]?.value).toBe('STD BARO')
  keys(4,9)
  set('Bat',0)
  keys(6)
  set('Baro',3000)
  read(14)
  expect(picks()).toHaveLength(0)
  set('StandbyBaro',2994)
  read(17)
  expect(picks()[0]?.value).toContain('520')
  set('Bat',1)
  read(14)
  tape.step(24)
  expect(data()).toMatchObject({keys:'home',indicated:500,standbyAltitude:520})
  expect(picks()).toHaveLength(0)
})

test.each([
  ['altimeter',2996,540,362,347,2500,2700],
  ['altimeter-alt',2986,-20,-2,14,2500,2300]
] as const)('%s 必须点到标准气压、分离与校准后的实表，再同步并分辨指示和预选', (scene,pressure,feet,bug,heading,outer,target)=>{
  const {set,read,tape,picks,keys,step,data}=cockpit(scene)
  keys(4,9,7,11,10)
  read(14,'mfd')
  tape.send({type:'FMS',screen:'display',action:'nrst',steps:1})
  read(14)
  expect(picks()).toHaveLength(0)
  tape.send({type:'FMS',screen:'display',action:'clr',steps:1})
  read(14)
  keys(4,10)
  read(14)
  expect(picks()[1]?.value).toContain('hPa')
  keys(4,9,6,11,11)
  set('Baro',pressure)
  read(16)
  expect(picks()).toHaveLength(2)
  read(15)
  expect(picks()[2]?.value).toBe(feet+' ft')
  set('StandbyBaro',pressure)
  read(17)
  set('Heading',bug)
  set('Heading',heading)
  set('Altitude',target)
  read(15)
  read(16)
  expect(step().complete).toBeFalsy()
  set('Heading',bug)
  tape.send({type:'HDG'})
  expect(data().heading).toBe(scene==='altimeter'?'347°':'014°')
  set('Altitude',outer)
  set('Altitude',target)
  read(16)
  read(15)
  expect(step().complete).toBeFalsy()
  read(16)
  expect(step().complete).toBe(true)
  expect(picks().slice(-2).map(r=>r.value)).toEqual([feet+' ft',target+' ft'])
  set('Altitude',outer)
  set('Altitude',target)
  expect(step().complete).toBeFalsy()
  set('Baro',2992)
  expect(picks()).toHaveLength(2)
})

test('气压全程按 hPa 逐格，反向可还原，连续拖动和逐次调节结果相同',()=>{
  for (let x=2800;x<=3100;x++) {
    const start=Math.round(x/100*33.86388667)
    for (const n of [-5,-1,1,5]) {
      const y=turnHpa(x,n)
      if (y<2800 || y>3100) continue
      expect(hpa(y)).toBe(start+n)
      expect(turnHpa(y,-n)).toBe(x)
      expect(turnHpa(turnHpa(x,Math.sign(n)),n-Math.sign(n))).toBe(y)
    }
  }
})

test('主屏未就绪和断电的右屏不能暗改气压、航向或高度，右侧有电时与左屏联动',()=>{
  const {p,set,tape,data}=cockpit()
  set('Bus2',0)
  const turn=(screen:'display'|'mfd')=>{
    for (const [id,value] of [['Heading',23],['Altitude',3100],['Baro',3010]] as const)
      tape.send({type:'SET',id,value,screen})
    tape.send({type:'HDG',screen})
  }
  turn('mfd')
  expect(p().controls).toMatchObject({Heading:358,Altitude:1500,Baro:2990})
  set('Bat',0)
  turn('display')
  set('Bat',1)
  turn('display')
  set('Bus2',1)
  expect(p().controls).toMatchObject({Heading:358,Altitude:1500,Baro:2990})
  tape.step(24)
  turn('mfd')
  expect(data()).toMatchObject({heading:'347°',altitude:3100,baro:'30.10'})
})

test('在标准气压附近手动调到相同数字不能代替标准气压模式，关电后旧取样不可复用',()=>{
  const {keys,set,read,picks,step,tape}=cockpit()
  set('Baro',2992)
  keys(4,9,7,11,11)
  read(14)
  expect(picks()).toHaveLength(0)
  keys(4,10)
  read(14)
  keys(4,10)
  read(14)
  expect(picks()[1]?.value).toContain('hPa')
  keys(4,9,6,11,11)
  set('StandbyBaro',2996)
  set('Baro',2996)
  read(15)
  read(17)
  expect(picks()).toHaveLength(2)
  expect(step().target?.controls).toContain('StandbyBaro')
  set('StandbyBaro',2990)
  read(15)
  set('StandbyBaro',2996)
  read(17)
  expect(picks()).toHaveLength(4)
  set('Bat',0)
  set('Bat',1)
  tape.step(24)
  expect(picks()).toHaveLength(0)
  expect(step().complete).toBeFalsy()
})

test('复盘按屏显单位记录气压，同步航向与独立航道各自保留北向格式',()=>{
  const {p,set,keys,data}=cockpit()
  set('Heading',0)
  expect(data()).toMatchObject({heading:'360°',course:'000°'})
  keys(4,9,7,11)
  const options=p()
  keys(10)
  const standard=p()
  expect(appendMoment([],0,options,standard,{type:'PFD',key:10})[0].detail).toBe('STD BARO')
  const value=turnHpa(2992,1)
  set('Baro',value)
  const adjusted=p()
  expect(appendMoment([],1,standard,adjusted,{type:'SET',id:'Baro',value})[0].detail).toContain('STD BARO → 1014 hPa')
  set('Baro',2992)
  expect(appendMoment([],2,adjusted,p(),{type:'SET',id:'Baro',value:2992})[0].detail).toContain('1014 hPa → 1013 hPa')
})

test('STD 只读状态，再按 STD 恢复原设定与单位，备用气压保持独立',()=>{
  const {p,keys,set,read,picks}=cockpit()
  set('Baro',3001)
  keys(4,10)
  read(14)
  expect(picks()[0]?.value).toBe('STD BARO')
  keys(4,9,7,11,10)
  expect(p().altimeter).toMatchObject({standard:false,unit:'HPA'})
  expect(p().controls).toMatchObject({Baro:3001,StandbyBaro:2990})
})

test.each([2990,3001])('标准状态前当地设定 %i，误调并再次进出 STD 也不能改写待核的当地读数',local=>{
  const {set,keys,read,picks,step}=cockpit()
  set('Baro',local)
  keys(4,10);read(14)
  set('Baro',3010)
  keys(4,10,4,10,4,9,7,11,11);read(14)
  expect(picks()).toHaveLength(1)
  expect(step().help).toContain(hpa(local)+' hPa')
  set('Baro',turnHpa(3010,hpa(local)-hpa(3010)));read(14)
  expect(picks()[1]?.value).toBe(hpa(local)+' hPa')
})
