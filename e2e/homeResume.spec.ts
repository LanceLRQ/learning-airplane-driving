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

test('未交 COM2 排查返回首页和课程中心，主标题和重做入口始终指向原题',async({page})=>{
  await page.goto('/#/cockpit/diagnostics/com2-a')
  const key='learning-airplane-driving:task:v1:c172'
  await expect.poll(()=>page.evaluate(key=>localStorage.getItem(key),key)).toContain('/diagnostics/com2-a')
  page.once('dialog',d=>d.accept())
  await page.getByRole('button',{name:'返回学习首页'}).click()
  const hero=page.locator('.ac-home')
  await expect(hero.locator('h1')).toHaveText('COM2 无声')
  await expect(hero).toContainText('上次没有交卷')
  await expect(hero.locator('.ac-action')).toHaveAccessibleName('重做本题')
  await page.getByRole('link',{name:'课程中心'}).click()
  const current=page.getByRole('region',{name:'当前任务'})
  await expect(current).toContainText('COM2 无声')
  const redo=current.getByRole('link',{name:'重做本题'})
  await expect(redo).toHaveAttribute('href','#/cockpit/diagnostics/com2-a')
  await redo.click()
  await expect(page).toHaveURL(/#\/cockpit\/diagnostics\/com2-a$/)
  await expect(page.getByLabel('排查题目')).toHaveValue('com2-a')
  await expect(page.getByText('取证 0 / 2')).toBeVisible()
})

test('通信未通过先看摘要并针对补练，原卷通过后可转去对应伴学并主动重开',async({page})=>{
  page.on('dialog',d=>d.accept())
  const tap=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  const main=page.locator('.ac-home .ac-action')
  await page.goto('/#/cockpit/c172/exam/comA')
  await tap('提交考核')
  await tap('确认交卷')
  await tap('返回学习首页')
  await expect(main).toHaveAccessibleName('查看首个待改项')
  await expect(page.locator('.ac-home h1')).toHaveText('通信换频')
  await expect(page.locator('.ac-home')).toContainText('仅有摘要')
  await expect(page.getByRole('link',{name:'针对补练'})).toHaveAttribute('href','#/cockpit/drill/comA/com')
  await main.click()
  await expect(page.locator('.mistake-card h2').first()).toHaveText('通信换频')
  await page.goBack()
  await page.getByRole('link',{name:'针对补练'}).click()
  await tap('返回原题重考')
  const exam=page.locator('.ground-exam')
  await exam.locator('summary').click()
  for (const key of ['COM PUSH 1–2','COM 外圈加','COM 内圈加','COM ↔','COM 2'])
    await exam.getByRole('button',{name:key,exact:true}).press('Enter')
  await exam.getByRole('button',{name:'左座 PTT'}).press('Space')
  await tap('提交考核')
  await tap('确认交卷')
  await expect(exam.locator('.summary span')).toHaveText('通过')
  await tap('返回学习首页')
  await expect(main).toHaveAccessibleName('带到游戏练')
  await expect(main).toHaveAttribute('href','/companion/#workshop/radio-a')
  await page.getByRole('link',{name:'再考一次'}).click()
  await expect(exam).toHaveAccessibleName('无线电考核')
  await tap('返回学习首页')
  await expect(main).toHaveAccessibleName('重做本题')
  await expect(main).toHaveAttribute('href','#/cockpit/c172/exam/comA')
})

test('客机慢读档时不展示可误点的默认任务，切机后过期结果不会夺回主位',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('learning-airplane-driving:a320:exam:v1:old',JSON.stringify({id:'ground-A',date:42,kind:'solo',actions:[]}))
    localStorage.setItem('learning-airplane-driving:task:v1:737',JSON.stringify({
      href:'#/cockpit/737/exam/modes-B/retry/modes-A',date:43,label:'旧文字与题目不符'
    }))
  })
  let release!:()=>void
  const barrier=new Promise<void>(resolve=>{release=resolve})
  await page.route('**/examLog-*.js',async route=>{await barrier;await route.continue()})
  await page.goto('/')
  const main=page.locator('.ac-home .ac-action')
  await expect(main).toHaveAccessibleName('开始第一课')
  const waiting=page.waitForRequest('**/examLog-*.js')
  await page.getByRole('radio',{name:'A320neo'}).check()
  await waiting
  await expect(main).toHaveCount(0)
  await page.getByRole('radio',{name:'737 MAX 8'}).check()
  await expect(main).toHaveAccessibleName('重做补练')
  const loaded=page.waitForResponse('**/examLog-*.js')
  release()
  await loaded
  for(const width of [390,1280,1920]) {
    await page.setViewportSize({width,height:800})
    await expect(page.locator('.ac-home h1')).toHaveText('模式纠错 B')
    await expect(main).toHaveAttribute('href','#/cockpit/737/exam/modes-B/retry/modes-A')
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('已通过的冷舱不覆盖通信错项，跨页清除单类记录时同步主动作',async({page,context})=>{
  await page.goto('/')
  const other=await context.newPage()
  await other.goto('/')
  await other.evaluate(()=>{
    const pass={date:90,passed:true,mistakes:[],duration:1}
    localStorage.setItem('learning-airplane-driving:c172-g1000:v1',JSON.stringify({
      completed:0,current:1,starts:{},total:1,passed:1,night:false,sound:false,attempts:[pass]
    }))
    localStorage.setItem('learning-airplane-driving:c172-radio:v1',JSON.stringify({total:1,passed:0,attempts:[
      {...pass,paper:'comB',date:80,passed:false,mistakes:['通信换频']}
    ]}))
  })
  const main=page.locator('.ac-home .ac-action')
  await expect(main).toHaveAttribute('href','#/courses/mistakes/c172')
  await expect(page.getByRole('link',{name:'针对补练'})).toHaveAttribute('href','#/cockpit/drill/comB/com')
  await other.evaluate(()=>localStorage.removeItem('learning-airplane-driving:c172-radio:v1'))
  await expect(main).toHaveAttribute('href','/companion/#1')
  await other.evaluate(()=>localStorage.setItem('learning-airplane-driving:task:v1:c172','{'))
  await expect(page.getByText(/上次任务记录损坏/)).toBeVisible()
  await expect(main).toHaveAttribute('href','/companion/#1')
  expect(await page.evaluate(()=>localStorage.getItem('learning-airplane-driving:task:v1:c172'))).toBe('{')
})
