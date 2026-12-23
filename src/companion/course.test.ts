import { expect, test } from 'vitest'
import { reviewLesson, segments, type Spot } from './course'

test('按五段顺序提供首图和默认补课入口',()=>{
  expect(segments.map(s=>[s.name,s.views[0],reviewLesson(s)])).toEqual([
    ['冷舱','cold',2],['通电','zero',3],['启动','pair',4],['判读','revs',5],['供电','power',5]
  ])
})

test('点火前可从并排图分别切到钥匙和混合比特写',()=>{
  expect(segments[2].views).toEqual(['pair','key','mix'])
})

test('启动或判读遇到松手回零都补供油和点火，看不清滑油压力补启动后检查',()=>{
  const [,,start,read] = segments
  expect(start?.issues.map(q=>q.id) ?? []).toContain('rpm-drop')
  expect(read?.issues.map(q=>q.id)).toEqual(expect.arrayContaining(['rpm-drop','oil-location']))
  expect(reviewLesson(start,'rpm-drop')).toBe(4)
  expect(reviewLesson(read,'rpm-drop')).toBe(4)
  expect(reviewLesson(read,'oil-location')).toBe(5)
  expect(reviewLesson(read,'unknown')).toBe(5)
})

test('每段能单独记下机型差异和至少三项现象，疑问标识不冲突',()=>{
  expect(segments).toHaveLength(5)
  for (const s of segments) {
    const ids = s.issues.map(q=>q.id)
    expect(ids).toContain('variant')
    expect(ids.length).toBeGreaterThanOrEqual(4)
    expect(new Set(ids).size).toBe(ids.length)
  }
})

const sequences:Spot[][] = [
  ['cold','brake','breakers','avionics','selector','shutoff','throttle','mix'],
  ['standby','standby','single','battery','beacon','zero'],
  ['pair','pump','mix','flow','mix','pump','key','pair','throttle','oil'],
  ['revs','oil'],
  ['power','nav','avionics','two']
]

test('详细操作的定位顺序保留通电、预注、点火供油、立即看表和最后接航电的依赖',()=>{
  sequences.forEach((spots,i)=>{
    const segment = segments[i]
    expect(segment).toBeDefined()
    const steps = segment.steps.map(step=>step.spot)
    let cursor = 0
    for (const spot of spots) {
      const index = steps.indexOf(spot,cursor)
      expect(index,segment.name+' 缺少或提前了 '+spot).toBeGreaterThanOrEqual(cursor)
      cursor = index+1
    }
  })
})
