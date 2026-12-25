import { expect, test } from 'vitest'
import { landing, LandingPractice } from './landing'
import { contact, replays } from './landingModel'
import { lessonGroups } from './lessons'

test('本场第四课从复飞接入，按最早异常选择补练，未看清也能记录',()=>{
  const local=lessonGroups.find(group=>group.title==='本场起落')!
  expect(local.items[2].next).toEqual({title:'拉平、接地与滑跑',href:'#flight/landing'})
  expect(local.items[3]).toMatchObject({id:'landing',number:'04',Practice:LandingPractice})
  expect(landing.before).toMatch(/KHQZ.*36.*左航线/)
  expect(landing.cues).toHaveLength(3)
  expect(landing.cues.every(cue=>cue.length<=16)).toBe(true)
  expect(landing.issues.find(issue=>issue.id==='unstable')?.revisit).toBe('goaround')
  expect(landing.issues.find(issue=>issue.id==='float')?.revisit).toBe('final')
  expect(landing.issues.some(issue=>issue.symptom.includes('没看清'))).toBe(true)
  expect(landing.issues.every(issue=>issue.explain && issue.next)).toBe(true)
})

test('四组回放分清主轮、前轮、未触地和再次离地，先找偏差再找结果',()=>{
  expect(replays.map(r=>[r.title,r.first,r.answer])).toEqual([
    ['正常着陆',null,'未见异常'],['飘浮',1,'进近'],['弹跳',2,'拉平'],['偏离中线',4,'方向保持']
  ])
  const [normal,float,bounce,drift]=replays
  expect(normal.frames.map(contact)).toEqual(['空中','空中','主轮接地','前轮也已落下'])
  expect(float.frames.every(frame=>frame.gap>0)).toBe(true)
  expect(normal.frames[0].speed).toBe('合适')
  expect(float.frames[0].speed).toBe('偏快')
  expect(float.frames[0].note).toContain('偏快')
  expect(bounce.frames[0]).toEqual(normal.frames[0])
  expect(bounce.frames[1].note).toContain('下沉')
  expect(bounce.frames.slice(2).map(contact)).toEqual(['主轮接地','空中'])
  expect(bounce.severe).toBe(true)
  expect(bounce.why).toContain('复飞')
  expect(drift.frames.slice(0,3)).toEqual(normal.frames.slice(0,3))
  expect(drift.frames[3].offset).toBeLessThan(0)
  expect(drift.frames[3].note).toMatch(/中线.*左.*右/)
})

test('展开详解可从准备、视线和操纵一直核对到减速，无游戏阈值评分',()=>{
  expect(landing.steps.every(step=>step.action && step.where && step.why && step.check)).toBe(true)
  expect(landing.steps.map(step=>step.spot)).toEqual(expect.arrayContaining(['ias','throttle','heel','toe']))
  const text=landing.steps.map(s=>[s.action,s.where,s.why,s.check].join('')).join('')
  expect(text).toMatch(/许可.*远.*驾驶盘.*主轮.*前轮.*脚刹.*滑行速度/)
  expect(text).toMatch(/严重.*复飞/)
  expect(text).not.toMatch(/\d+\s*(KIAS|°|英尺|秒)/)
})
