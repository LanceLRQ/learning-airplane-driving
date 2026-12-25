import { expect, test } from 'vitest'
import { lessonGroups } from './lessons'
import { parking, ParkingPractice } from './parking'
import { bars, frames, orders, scale } from './parkingModel'

test('本场第五课从着陆接续，复盘保留没看清、方向和关车疑问',()=>{
  const local=lessonGroups.find(group=>group.title==='本场起落')!
  expect(local.items[3].next).toEqual({title:'脱离跑道与关车',href:'#flight/parking'})
  expect(local.items[4]).toMatchObject({id:'parking',number:'05',Practice:ParkingPractice})
  expect(parking.before).toMatch(/KHQZ.*36.*左航线/)
  expect(parking.cues).toHaveLength(3)
  expect(parking.cues.every(cue=>cue.length<=16)).toBe(true)
  expect(parking.issues.some(i=>i.symptom.includes('没看清'))).toBe(true)
  expect(parking.issues.some(i=>i.revisit==='taxi')).toBe(true)
  expect(parking.issues.every(i=>i.explain && i.next)).toBe(true)
})

test('向西滑出，机头、翼尖和机尾都通过最西侧实线才算脱离',()=>{
  const [near,straddle,clear]=frames
  // Skyhawk 的机头和机尾距中心各 47，向西后主翼占横坐标 -19 到 1。
  const nose=47*scale
  expect(bars).toEqual([172,179,186,193])
  expect(near.x-nose).toBeGreaterThan(bars[3]+2)
  expect(straddle.x-nose).toBeLessThan(bars[0]-2)
  expect(straddle.x+scale).toBeGreaterThan(bars[0])
  expect(straddle.x+nose).toBeGreaterThan(bars[3]+2)
  expect(clear.x+nose).toBeLessThan(bars[0]-2)
  expect(frames.map(f=>f.clear)).toEqual([false,false,true])
  expect(orders.map(o=>[o.destination,o.turn])).toEqual([['','等许可'],['北停机坪','右转'],['南停机坪','左转']])
})

test('完整落地后检查与停机顺序，区分主电、备用供电和三个供油控件',()=>{
  expect(parking.steps.every(s=>s.action && s.where && s.why && s.check)).toBe(true)
  expect(parking.steps.map(s=>s.spot).filter(Boolean)).toEqual([
    'toe','heel','flaps','lights','brake','throttle','avionics','mix','keyOff','battery','standby','selector'
  ])
  const text=parking.steps.map(s=>[s.action,s.where,s.why,s.check].join('')).join('')
  expect(text).toMatch(/EFB.*滑行速度.*虚线.*实线.*翼尖.*机尾.*停稳.*UP.*STROBE.*BCN/)
  expect(text).toMatch(/PARK BRAKE.*THROTTLE.*用电设备.*AVIONICS.*BUS 1.*BUS 2.*MIXTURE.*IDLE CUTOFF.*螺旋桨.*RPM.*MAGNETOS.*MASTER.*ALT.*BAT.*STBY BATT.*操纵锁.*FUEL SELECTOR.*LEFT.*RIGHT/)
  expect(text).toMatch(/FUEL SHUTOFF.*混合比/)
  expect(text).not.toMatch(/\d+\s*(KIAS|°|英尺|秒)/)
})
