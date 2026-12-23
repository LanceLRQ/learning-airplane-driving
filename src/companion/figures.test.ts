import { expect, test } from 'vitest'
import { existsSync } from 'node:fs'
import { segments } from './course'
import { figures } from './figures'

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
