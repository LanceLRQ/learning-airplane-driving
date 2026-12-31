import { expect, test } from 'vitest'
import { initialSource, sourceNeed, sourceTouch, type SourceRound } from './sourceLesson'
import { systemIndications } from './systems'

const points=['source-1','transfer-1','source-2','transfer-2','apu-off-bus','pfd'] as const
function read(round:SourceRound,skip?:typeof points[number]) {
  return points.reduce((r,id)=>id===skip?r:sourceTouch(r,id),round)
}

test('起点只有右侧选 APU。两路受电、外电可用，点读不动飞机',()=>{
  const start=initialSource()
  expect(start.state).toMatchObject({battery:true,apu:'running',apuGen:[false,true],externalInUse:false,selfTest:false})
  expect(systemIndications(start.state)).toMatchObject({source:'APU GEN',readable:true,available:true,apuOffBus:false,
    lamps:{'source-1':true,'transfer-1':false,'source-2':false,'transfer-2':false}})
  const r=read(start)
  expect(r.state).toBe(start.state)
  expect(r.before).toMatchObject({'source-1':'亮','source-2':'灭',pfd:'姿态与高度带可见'})
  expect(sourceNeed(r)?.id).toBe('apu-gen-1')
  expect(initialSource()).toMatchObject({before:{},after:{},history:[]})
})

test('两次总来源相同，初查和复读的六处证据逐一缺省均不能完成',()=>{
  for(const point of points) {
    const early=sourceTouch(read(initialSource(),point),'apu-gen-1')
    expect(sourceNeed(read(early))?.id).toBe('apu-gen-1')
    const both=sourceTouch(read(initialSource()),'apu-gen-1')
    expect(systemIndications(both.state)).toMatchObject({source:'APU GEN',available:true})
    expect(both.after).toEqual({})
    expect(sourceNeed(read(both,point))?.id).toBe(point)
    const done=read(both)
    expect(sourceNeed(done)).toBeUndefined()
    expect(done.after).toEqual({...done.before,'source-1':'灭'})
  }
})

test('重复右杆不会补左。误接外电后灯灭但 APU 离线，恢复右侧后重查，再拨左杆复读',()=>{
  const repeated=sourceTouch(read(initialSource()),'apu-gen-2')
  expect(repeated.history.at(-1)).toContain('左 SOURCE OFF 仍亮')
  expect(sourceNeed(repeated)?.id).toBe('apu-gen-1')
  const gpu=read(sourceTouch(repeated,'grd-pwr'))
  expect(systemIndications(gpu.state)).toMatchObject({source:'GRD PWR',apuOffBus:true,lamps:{'source-1':false,'source-2':false}})
  expect(gpu.history).toContain('APU GEN OFF BUS · 亮')
  expect(sourceNeed(gpu)?.id).toBe('apu-gen-2')
  const right=sourceTouch(gpu,'apu-gen-2')
  expect(right.before).toEqual({})
  expect(sourceNeed(right)?.id).toBe('source-1')
  const done=read(sourceTouch(read(right),'apu-gen-1'))
  expect(sourceNeed(done)).toBeUndefined()
  expect(done.history).toContain('APU GEN OFF BUS · 灭')
  expect(sourceNeed(read(sourceTouch(sourceTouch(done,'apu-gen-1','back'),'apu-gen-1')))).toBeDefined()
})

test('先选左再选右不能冒充补左；失电、自检不可代读主屏，恢复后可重新完成',()=>{
  const gpu=sourceTouch(read(initialSource()),'grd-pwr')
  const reversed=sourceTouch(sourceTouch(gpu,'apu-gen-1'),'apu-gen-2')
  expect(sourceNeed(read(reversed))?.id).toBe('apu-gen-1')
  const right=sourceTouch(reversed,'apu-gen-1','back')
  const dark=sourceTouch(right,'apu-gen-2','back')
  expect(sourceTouch(dark,'pfd').history.at(-1)).toContain('未受电')
  const test=sourceTouch(dark,'apu-gen-2')
  expect(sourceTouch(test,'pfd').before.pfd).toBeUndefined()
  expect(sourceNeed(test)?.id).toBe('advance')
  expect(sourceNeed(read(sourceTouch(read(sourceTouch(test,'advance')),'apu-gen-1')))).toBeUndefined()
})
