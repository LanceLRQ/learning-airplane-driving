import { expect, test } from '@playwright/test'
import { returnPractice } from '../src/returnPractice'

for(const [chapter,name,mode] of [
  ['workshop/altitude-b','按现象排查','单题补练'],
  ['workshop/turnaround/cross','整套地面练习','带练 · 1 / 6']
]) test('带回疑问从'+name+'开始，重开保留起点和原记录',async({page})=>{
  await page.goto('/')
  await page.evaluate(()=>localStorage.setItem('learning-airplane-driving:task:v1:c172',
    JSON.stringify({href:'#/cockpit/diagnostics/com2-a',label:'COM2 无声 · A 组',date:7})))
  const saved=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)))
  const before=await saved()
  const {href}=returnPractice('c172',{chapter,issue:'state'})
  await page.goto('/'+href)
  const panel=page.getByRole('complementary',{name})
  await expect(panel).toContainText(mode,{timeout:15000})
  await page.reload()
  await expect(panel).toContainText(mode,{timeout:15000})
  if(chapter==='workshop/turnaround/cross') {
    await expect(panel.getByRole('button',{name:'确认本段'})).toBeVisible()
  } else {
    await panel.getByRole('button',{name:'重新开始'}).click()
    await expect(panel.getByLabel('排查题目')).toHaveValue('altitude-b')
    await expect(panel).toContainText(mode)
  }
  expect(await saved()).toEqual(before)
  await panel.getByRole('button',{name:'交卷',exact:true}).click()
  await page.getByRole('button',{name:'确认交卷'}).click()
  await panel.getByRole('link',{name:'综合练习记录'}).click()
  await expect(page.getByText('独立交卷 0 次 · 通过 0 次')).toBeVisible()
})
