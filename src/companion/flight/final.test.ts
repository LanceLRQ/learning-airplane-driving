import { expect, test } from 'vitest'
import { final, FinalPractice } from './final'
import { compare, first, sequences } from './finalModel'
import { lessonGroups } from './lessons'

test('本场第二课接续航线，单练核对、替代接入、构型、观察和决策都有操作依据',()=>{
  const local=lessonGroups.find(group=>group.title==='本场起落')!
  expect(local.items[0].next).toEqual({title:'最后进近',href:'#flight/final'})
  expect(local.items[1]).toMatchObject({id:'final',number:'02',Practice:FinalPractice})
  expect(final.cues).toHaveLength(3)
  expect(final.cues.every(cue=>cue.length<=16)).toBe(true)
  expect(final.before).toMatch(/KHQZ.*36.*左航线/)
  expect(final.steps.map(step=>step.spot)).toEqual(expect.arrayContaining(['flaps','ias','throttle','vsi']))
  expect(final.steps.map(step=>step.action).join('')).toMatch(/接管.*下风边.*基线.*复飞/)
  expect(final.steps.every(step=>step.action && step.where && step.why && step.check)).toBe(true)
  expect(final.issues.some(issue=>issue.symptom.includes('没看清') && issue.next)).toBe(true)
})

test('以同一帧作基准，第二组只改变空速，其余各组各改一项',()=>{
  expect(sequences[0]).toEqual(first)
  expect(sequences[1]).toEqual({...first,speed:expect.any(Number)})
  expect(sequences[1].speed).toBeLessThan(first.speed)
  for (const frame of sequences.slice(1)) {
    const changed=[frame.offset!==first.offset,frame.whites!==first.whites,frame.speed!==first.speed]
    expect(changed.filter(Boolean)).toHaveLength(1)
  }
  expect(sequences.map(frame=>compare(frame).map(item=>item.answer))).toEqual(expect.arrayContaining([
    ['居中','线上','不变'],['居中','线上','减小'],['居中','线上','增大'],
    ['左移','线上','不变'],['右移','线上','不变'],
    ['居中','偏高','不变'],['居中','偏低','不变'],['居中','未知','不变']
  ]))
})

test('红白灯数只用于下滑线判断，灯色不清时不借用其他读数推断高低',()=>{
  for (const [whites,answer] of [[1,'偏低'],[2,'线上'],[3,'偏高'],[null,'未知']] as const) {
    const [alignment,path,speed]=compare({...first,whites})
    expect(path.answer).toBe(answer)
    expect(path.why).toContain(whites===null?'无法判断':whites+' 白 '+(4-whites)+' 红')
    expect(alignment.answer).toBe('居中')
    expect(speed.answer).toBe('不变')
  }
})
