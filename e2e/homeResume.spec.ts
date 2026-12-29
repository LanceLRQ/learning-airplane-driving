import { expect, test } from '@playwright/test'

test('首页按机型回到最新任务，保留旧卷入口，切换选机和跨页清除不会串题',async({page,context})=>{
  const prefix='learning-airplane-driving:a320:exam:v1:'
  const key=prefix+'old'
  await page.goto('/')
  const other=await context.newPage()
  await other.goto('/')
  await other.evaluate(k=>localStorage.setItem(k,JSON.stringify({id:'ground-B',date:100,kind:'solo',actions:[]})),key)
  await page.getByRole('radio',{name:'A320neo'}).check()
  const main=page.locator('.ac-home .ac-action')
  const review='#/cockpit/a320/review/ground-B/'+encodeURIComponent(key)
  await expect(main).toHaveAttribute('href',review)
  await other.goto('/#/cockpit/a320/learn/engines/cold/dual')
  await expect(other.getByRole('heading',{name:'双发启动',exact:true})).toBeVisible()
  await expect(main).toHaveAttribute('href','#/cockpit/a320/learn/engines/cold/dual')
  await expect(page.locator('.ac-home-history a')).toHaveAttribute('href',review)
  await page.getByRole('radio',{name:'737 MAX 8'}).check()
  await expect(main).toHaveAttribute('href','#/cockpit/737')
  await page.getByRole('radio',{name:'A320neo'}).check()
  await main.click()
  await expect(page.getByRole('heading',{name:'双发启动',exact:true})).toBeVisible()
  await page.goto('/')
  await other.evaluate(()=>localStorage.clear())
  await expect(main).toHaveAttribute('href','#/cockpit/a320')
  await expect(page.locator('.ac-home-history')).toHaveCount(0)
})

test('首页回到未交卷的原题起点，交卷后进入该卷第一处待改',async({page})=>{
  await page.goto('/')
  await page.getByRole('radio',{name:'737 MAX 8'}).check()
  await page.goto('/#/cockpit/737/exam/modes-B')
  await page.locator('.air-question button').first().click()
  await expect(page.getByText('已记录 1 步')).toBeVisible()
  await page.goto('/')
  const main=page.locator('.ac-home .ac-action')
  await expect(main).toHaveAttribute('href','#/cockpit/737/exam/modes-B')
  await main.click()
  await expect(page.getByLabel('考核情景')).toHaveValue('modes-B')
  await expect(page.getByText('已记录 0 步')).toBeVisible()
  await page.locator('.air-question button').first().click()
  await page.getByRole('button',{name:'交卷复盘',exact:true}).click()
  await expect(page.locator('.exam-report')).toContainText('独立未通过')
  await page.goto('/')
  await expect(main).toHaveAttribute('href',/^#\/cockpit\/737\/review\/modes-B\//)
  await main.click()
  await expect(page.getByLabel('操作时刻')).toHaveValue('1')
  await expect(page.locator('.exam-report')).toContainText('独立未通过 · 1 步')
})

test('C172 首页同步另一标签新增和清空的专项记录',async({page,context})=>{
  await page.goto('/')
  const other=await context.newPage()
  await other.goto('/')
  const key='learning-airplane-driving:c172-ground:v1'
  await other.evaluate(k=>localStorage.setItem(k,JSON.stringify({total:1,passed:0,attempts:[
    {paper:'charge',date:150,duration:7,passed:false,mistakes:['操作错误 · ALT']}
  ]})),key)
  await expect(page.locator('.ac-home-history')).toContainText('操作错误 · ALT')
  await other.evaluate(k=>localStorage.removeItem(k),key)
  await expect(page.locator('.ac-home-history')).toHaveCount(0)
})

test('交卷后离开，再后退仍保留当前标签的考卷',async({page})=>{
  await page.goto('/#/cockpit/737/exam/modes-B')
  await page.locator('.air-question button').first().click()
  await page.getByRole('button',{name:'交卷复盘',exact:true}).click()
  await expect(page.locator('.exam-report')).toContainText('独立未通过')
  await page.goto('/#/courses')
  await expect(page.getByRole('heading',{name:'课程中心'})).toBeVisible()
  await page.goBack()
  await expect(page.locator('.exam-report')).toContainText('独立未通过 · 1 步')
})

test('C172 座舱期间另一页交卷不会重置座舱，返回后读取新成绩',async({page,context})=>{
  await page.goto('/#/cockpit')
  await expect(page.getByLabel('C172 三维座舱')).toBeVisible()
  const other=await context.newPage()
  await other.goto('/')
  await other.evaluate(()=>localStorage.setItem('learning-airplane-driving:c172-ground:v1',JSON.stringify({
    total:1,passed:0,attempts:[{paper:'charge',date:150,duration:7,passed:false,mistakes:['操作错误 · ALT']}]
  })))
  await page.getByRole('button',{name:'返回学习首页',exact:true}).click()
  await expect(page.locator('.ac-home-history')).toContainText('操作错误 · ALT')
})

test('零成绩时从夜间切回日间，写入失败后另一页更新不覆盖本页偏好',async({page,context})=>{
  const key='learning-airplane-driving:c172-g1000:v1'
  const original=JSON.stringify({completed:0,current:1,starts:{},attempts:[],total:0,passed:0,night:true,sound:false})
  await page.goto('/')
  await page.evaluate(([key,value])=>localStorage.setItem(key,value),[key,original])
  await page.goto('/#/cockpit')
  await page.reload()
  const night=page.getByRole('button',{name:'夜间',exact:true})
  await expect(night).toHaveAttribute('aria-pressed','true')
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('拒存')}})
  await night.click()
  await expect(night).toHaveAttribute('aria-pressed','false')
  const other=await context.newPage()
  await other.goto('/')
  await other.evaluate(()=>localStorage.setItem('learning-airplane-driving:c172-ground:v1',JSON.stringify({
    total:1,passed:0,attempts:[{paper:'charge',date:150,duration:7,passed:false,mistakes:['操作错误 · ALT']}]
  })))
  await page.getByRole('button',{name:'返回学习首页'}).click()
  await expect(page.locator('.ac-home-history')).toContainText('操作错误 · ALT')
  await page.getByRole('button',{name:'自由练习'}).click()
  await expect(night).toHaveAttribute('aria-pressed','false')
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(original)
})
