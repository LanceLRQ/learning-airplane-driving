import { expect, test } from 'vitest'
import { eye, rest, turn, verticalFov, views, interpolate, leanBy } from './Seat'

test('正视双屏，电源、开关排和主屏近景保留原有构图', () => {
  expect(verticalFov(rest)).toBeGreaterThanOrEqual(52)
  expect(eye(rest)).toEqual([0, 0, 0])
  expect(eye(views.power)).toEqual([-.065, -.07, -.16])
  expect(views.power).toMatchObject({ yaw: .32, pitch: -.29 })
  expect(eye(views.display)).toEqual([0, -.07, -.16])
  for (const pose of [views.power, views.display, views.lower])
    expect(verticalFov(pose)).toBe(32)
})

test('自由转头能看完整一圈，防止翻转，经过背后沿短弧插值', () => {
  const from = turn(rest, 950, 1800)
  const to = turn(rest, -1100, -1800)
  expect(eye(from)).toEqual(eye(rest))
  expect(from.yaw).toBeLessThan(-2.9)
  expect(from.pitch).toBeGreaterThan(-Math.PI / 2)
  expect(to.pitch).toBeLessThan(Math.PI / 2)
  expect(Math.abs(interpolate(from, to, .5).yaw)).toBeGreaterThan(2.9)
  expect(eye(turn(views.power, 80, -50))).toEqual(eye(views.power))
})

test('滚轮前倾和下探有界，后退可回到原始左座，转头时眼点不绕行', () => {
  const forward = leanBy(rest, .5)
  expect(eye(forward)).toEqual([0, -.035, -.08])
  expect(eye(leanBy(forward, -2))).toEqual(eye(rest))
  expect(verticalFov(leanBy(views.display, 3))).toBeGreaterThanOrEqual(20)
  expect(eye(leanBy(views.power, 5))[2]).toBeGreaterThan(-.24)
  expect(eye(views.rear)[2]).toBeGreaterThan(.31)
})

test('从任一机位切换时，眼点远离舱门和驾驶盘，越过椅背留有头部间隙', () => {
  for (const view of Object.values(views)) for (const lean of [-2, 0, 2]) {
    const pose = leanBy(view, lean)
    for (const other of Object.values(views)) for (let i=0;i<=8;i++) {
      const mid = interpolate(pose,other,i/8)
      const [x,y,z] = eye(mid)
      if (z > .15 && (Math.abs(mid.x-.173) > .01 || Math.abs(x-.173) > .151))
        throw Error(JSON.stringify({pose,other,x,z}))
      if (x < -.19 || x > .5 || z < -.245 || y > .19 || y < -.45 || (z > .1 && y < -.045))
        throw Error(JSON.stringify({pose,other,x,y,z}))
    }
  }
})

test('所有机位在极限俯身并退回原档后，位置与视场角保持一致', () => {
  for (const p of Object.values(views)) {
    const next = leanBy(leanBy(p,2),p.lean-1.4)
    expect(next.z).toBeCloseTo(p.z)
    expect(next.y).toBeCloseTo(p.y)
    expect(next.fov).toBeCloseTo(p.fov)
  }
})

test('后排与前舱切换中途滚动后退，横移出座椅间隙后不能退入肩带', () => {
  for (const [from, to] of [[leanBy(views.rear,2), views.lower], [views.mfd, views.dome]]) {
    for (const t of [.1,.22,.4,.65,.85]) {
      const mid = interpolate(from,to,t)
      const backed = leanBy(mid,-2)
      if (Math.abs(backed.x-.173) > .001) expect(backed.z).toBeLessThanOrEqual(.1)
      expect(Math.abs(interpolate(backed,views.rear,.001).x-backed.x)).toBeLessThan(.001)
      expect(leanBy(backed,mid.lean).z).toBeCloseTo(mid.z)
    }
  }
})

test('转向后座时抬头绕过近侧肩带，回程走同一路线，半途转头不会跳边', () => {
  for (const front of [views.home,views.copilot]) {
    const middle = interpolate(front,views.rear,.58)
    const [x,y] = eye(middle)
    expect((x-.173)*(front.yaw>0 ? -1 : 1)).toBeGreaterThan(.11)
    expect(y).toBeGreaterThan(.06)
    const returning = eye(interpolate(views.rear,front,.42))
    const redirecting = eye(interpolate(turn(middle,900,0),views.left,0))
    for (const [i,v] of eye(middle).entries()) {
      expect(returning[i]).toBeCloseTo(v)
      expect(redirecting[i]).toBeCloseTo(v)
    }
  }
  for (const view of [views.dome,views.rear]) {
    const closer = leanBy(view,.22)
    expect(eye(closer)[2]).toBeGreaterThan(view.z)
    expect(eye(leanBy(closer,-.22))[2]).toBeCloseTo(view.z)
  }
})
