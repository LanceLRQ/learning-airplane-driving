import { expect, test } from 'vitest'
import { courseInfo, courseStatus, lessons, lessonTitles, recommended } from './courses'
import { lessonTitles as trainingTitles } from './lessons'
import { addAttempt, emptyProgress, type Progress } from './progress'

test('目录沿用带练课名，每课和考核各有一句简介和三个目标',()=>{
  expect(lessons).toEqual([1,2,3,4,5])
  expect(lessonTitles).toBe(trainingTitles)
  for (const course of [...lessons,'exam'] as const) {
    const {summary,goals} = courseInfo[course]
    expect(summary.trim()).toBeTruthy()
    expect(goals).toHaveLength(3)
    expect(goals.every(goal=>goal.trim())).toBe(true)
  }
})

test('首次推荐第一课，后四课锁定，独立考核可直接进入',()=>{
  const data = emptyProgress()
  expect(recommended(data)).toBe(1)
  expect(lessons.map(n=>courseStatus(data,n))).toEqual(['ready','locked','locked','locked','locked'])
  expect(courseStatus(data,'exam')).toBe('ready')
})

test('续学推荐当前课，已完成的课可重选，后续只解锁第一节未完成的课',()=>{
  const data:Progress = {...emptyProgress(),completed:2,current:3}
  expect(recommended(data)).toBe(3)
  expect(lessons.map(n=>courseStatus(data,n))).toEqual(['done','done','ready','locked','locked'])
})

test('重练时推荐已选的旧课，保留完成进度和下一课的解锁状态',()=>{
  const data:Progress = {...emptyProgress(),completed:3,current:1}
  const before = structuredClone(data)
  expect(recommended(data)).toBe(1)
  expect(lessons.map(n=>courseStatus(data,n))).toEqual(['done','done','done','ready','locked'])
  expect(data).toEqual(before)
})

test('五课全部完成后即使重练过旧课也推荐考核',()=>{
  const data:Progress = {...emptyProgress(),completed:5,current:2}
  expect(recommended(data)).toBe('exam')
  expect(courseStatus(data,5)).toBe('done')
  expect(courseStatus(data,'exam')).toBe('ready')
})

test('独立考核未通过可重考，曾通过即计为完成，不影响课程解锁',()=>{
  const failed = {date:1,duration:10,passed:false,mistakes:['供电']}
  let data = addAttempt(emptyProgress(),failed)
  expect(courseStatus(data,'exam')).toBe('ready')
  data = addAttempt(data,{...failed,passed:true,mistakes:[]})
  for (let n=0;n<10;n++) data = addAttempt(data,failed)
  expect(courseStatus(data,'exam')).toBe('done')
  expect(recommended(data)).toBe(1)
  expect(courseStatus(data,2)).toBe('locked')
})
