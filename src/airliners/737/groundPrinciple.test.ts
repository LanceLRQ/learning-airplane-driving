import { expect, test } from 'vitest'
import { initialEngines, operateEngines } from './engines'
import { initialPower, operatePower } from './power'
import { initialSystems, operateSystems } from './systems'
import { groundPath, groundPoint } from './groundPrinciple'

function node(path:ReturnType<typeof groundPath>,id:string) {
  return path.nodes.find(n=>n.id===id)!
}

test('插口带电不能证明外电已经接入，指示电路失电时灭灯不代表受电',()=>{
  const gpu=initialPower('available')
  const cold=groundPath(gpu,'power')
  expect(node(cold,'ground-available').detail).toContain('亮')
  expect(node(cold,'meters').detail).not.toMatch(/115|24/)
  expect(node(cold,'transfer-1').readable).toBe(false)
  const absent=groundPath(initialPower('absent'),'power')
  expect(node(absent,'ground-available').detail).toContain('灭')
  const apu=initialPower('apu')
  const supplied=groundPath(apu,'power')
  expect(node(supplied,'meters').detail).toContain('115 V')
  expect(supplied.note).toContain('APU GEN')
  expect(groundPath(operatePower(apu,'grd-pwr'),'power').note).toContain('GRD PWR')
  expect(node(supplied,'grd-pwr').readable).toBe(false)
})

test('APU 运转与发电分开，右侧未选来源不等于右汇流条断电',()=>{
  const start=initialSystems('generator')
  const first=groundPath(start,'power')
  expect(node(first,'apu-off-bus').detail).toContain('亮')
  expect(first.note).toContain('GRD PWR')
  const handoff=groundPath(operateSystems(start,'apu-gen-1'),'power')
  expect(node(handoff,'source-1').detail).toContain('灭')
  expect(node(handoff,'source-2').detail).toContain('亮')
  expect(node(handoff,'transfer-2').detail).toContain('灭')
  expect(handoff.note).toMatch(/共用/)
  expect(node(handoff,'pfd').readable).toBe(true)
})

test('同侧管压、选择器和手柄需分开判读，只在组件样本显示温度',()=>{
  const right=initialEngines('right')
  const air=groundPath(right,'air')
  expect(node(air,'duct-press').detail).toBe('L 38 / R 0 PSI')
  expect(node(air,'bleed-1').detail).toContain('同侧发动机供气')
  expect(node(air,'bleed-2').detail).toContain('等待同侧发动机运转')
  expect(node(air,'eng-start-2').detail).toBe('GRD')
  expect(node(air,'start-2').detail).toBe('CUTOFF')
  expect(node(air,'nd').detail).toContain('2 号 · N1 0.0')
  expect(air.note).toContain('右管')
  expect(node(air,'air-temp')).toBeUndefined()
  const motoring=groundPath(operateEngines(right,'isolation'),'air')
  expect(node(motoring,'nd').detail).toContain('MOTORING')
  expect(node(groundPath(initialEngines('left'),'air'),'duct-press').detail).toBe('L 0 / R 36 PSI')
  expect(node(groundPath(initialEngines('ready'),'air'),'duct-press').detail).toBe('L 38 / R 34 PSI')
  expect(node(groundPath(initialSystems('packs'),'air',true),'air-temp').detail).toContain('28°C')
})

test('管压无数据和有效零分开，屏幕自检期间不显示双发、油量、液压数字',()=>{
  const off=operateEngines(initialEngines('ready'),'apu')
  const dark=groundPath(off,'air')
  expect(node(dark,'duct-press').readable).toBe(false)
  expect(node(dark,'bleed-1').detail).toContain('再核实发动机显示')
  expect(node(dark,'duct-press').detail).not.toContain('0')
  expect(node(groundPath(initialSystems('bleed'),'air'),'duct-press').detail).toBe('L 0 / R 0 PSI')
  const boot=operateEngines(operateEngines(off,'gpu'),'grd-pwr')
  for(const topic of ['pumps','air'] as const) {
    const path=groundPath(boot,topic)
    for(const id of ['nd','right-nd']) {
      expect(node(path,id).readable).toBe(false)
      expect(node(path,id).detail).toContain('自检')
      expect(node(path,id).detail).not.toMatch(/\d/)
    }
  }
})

test('泵开关、低压灯、固定油量与 SYS 页各自取证，ENG 不能代读 SYS',()=>{
  const s=initialSystems('pumps')
  const path=groundPath(s,'pumps')
  expect(node(path,'fuel-fwd-2Low').detail).toContain('亮')
  expect(node(path,'nd').detail).toContain('3400 / 0 / 3400 KG')
  expect(node(path,'right-nd').readable).toBe(false)
  const a=operateSystems(operateSystems(s,'hyd-1'),'mfd-sys')
  const sys=groundPath(a,'pumps')
  expect(node(sys,'hyd-low-0').detail).toContain('亮')
  expect(node(sys,'hyd-low-1').detail).toContain('灭')
  expect(node(sys,'right-nd').detail).toContain('A 3000 / B 0 PSI')
  const eng=operateEngines(operateEngines(initialEngines('running'),'mfd-sys'),'mfd-eng')
  expect(node(groundPath(eng,'pumps'),'right-nd').readable).toBe(false)
  expect(node(groundPath(eng,'air'),'right-nd').detail).toContain('OIL PRESS')
})

test('内屏原理读点只认当前仪表区域，地图、邻行和缺失坐标均不能代读',()=>{
  const right=initialEngines('right')
  const air=groundPath(operateEngines(right,'mfd-eng'),'air')
  const pumps=groundPath(operateEngines(right,'mfd-sys'),'pumps')
  const uv=(x:number,y:number)=>({x:x/1024,y:y/768})
  for(const path of [air,pumps]) {
    expect(groundPoint(path,'nd')).toBeUndefined()
    expect(groundPoint(path,'right-nd')).toBeUndefined()
    expect(groundPoint(path,'nd',uv(250,380))).toBeUndefined()
    expect(groundPoint(path,'right-nd',uv(760,380))).toBeUndefined()
  }
  expect(groundPoint(air,'nd',uv(880,408))).toBe('nd')
  expect(groundPoint(air,'nd',uv(766,691))).toBeUndefined()
  expect(groundPoint(pumps,'nd',uv(766,691))).toBe('nd')
  expect(groundPoint(pumps,'nd',uv(654,522))).toBeUndefined()
  expect(groundPoint(air,'right-nd',uv(121,432))).toBe('right-nd')
  expect(groundPoint(air,'right-nd',uv(121,242))).toBeUndefined()
  expect(groundPoint(pumps,'right-nd',uv(400,254))).toBe('right-nd')
  expect(groundPoint(pumps,'right-nd',uv(400,193))).toBeUndefined()
  expect(groundPoint(pumps,'right-nd',uv(251,346))).toBeUndefined()
  expect(groundPoint(groundPath(right,'air'),'right-nd',uv(121,432))).toBeUndefined()
  expect(groundPoint(air,'duct-press')).toBe('duct-press')
})
