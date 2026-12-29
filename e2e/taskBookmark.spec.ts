import { expect, test } from '@playwright/test'

for(const model of ['a320','737'] as const) {
  test(model+' 的原题起点与交卷链接在刷新后仍指向同卷，补练单列',async({page})=>{
    await page.goto('/#/cockpit/'+model+'/exam/modes-B')
    await expect(page.getByLabel('考核情景')).toHaveValue('modes-B')
    const answers=page.locator('.air-question button')
    await answers.first().click()
    await expect(page.getByText('已记录 1 步')).toBeVisible()
    await page.reload()
    await expect(page.getByText('已记录 0 步')).toBeVisible()
    await expect(page.getByText('考卷记录 · 0')).toBeVisible()
    await answers.first().click()
    await page.getByRole('button',{name:'交卷复盘',exact:true}).click()
    await expect(page.locator('.exam-report')).toContainText('独立未通过')
    const key='learning-airplane-driving:task:v1:'+model
    const href=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).href,key)
    await page.reload()
    await expect(page.locator('.exam-report')).toContainText('独立未通过 · 1 步')
    await page.goto('/'+href)
    await expect(page.getByLabel('考核情景')).toHaveValue('modes-B')
    await expect(page.getByLabel('操作时刻')).toHaveValue('1')
    await expect(page.locator('.exam-report')).toContainText('独立未通过 · 1 步')
    await page.getByRole('button',{name:'从此步补练'}).click()
    await expect(page.getByRole('heading',{name:'补练',exact:true})).toBeVisible()
    await page.getByRole('button',{name:'交卷复盘',exact:true}).click()
    await expect(page.locator('.exam-report')).toContainText('补练未通过')
  })
}

test('两机的双发段首可刷新，旧航电直达仍从默认题组打开',async({page})=>{
  await page.goto('/#/cockpit/a320/learn/engines/cold/dual')
  await expect(page.getByLabel('双发情景')).toHaveValue('cold')
  await expect(page.getByRole('heading',{name:'双发启动',exact:true})).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading',{name:'双发启动',exact:true})).toBeVisible()
  await page.goto('/#/cockpit/737/learn/engines/cold/post')
  await expect(page.getByRole('heading',{name:/2.*启动后检查/})).toBeVisible()
  await page.goto('/#/cockpit/a320/learn/avionics/route-B')
  await expect(page.getByLabel('航电起点')).toHaveValue('B')
  await page.goto('/#/cockpit/a320/plan')
  await expect(page.getByLabel('航电任务')).toHaveValue('route')
  await expect(page.getByLabel('航电起点')).toHaveValue('A')
})

test('C172 专项从原卷单项补练回原题，不生成独立成绩',async({page})=>{
  page.on('dialog',dialog=>dialog.accept())
  await page.goto('/#/cockpit/drill/altB/standby')
  await expect(page.getByRole('heading',{name:'单项补练'})).toBeVisible({timeout:15000})
  await expect(page.getByRole('heading',{name:'只练备用高度表 · 不计成绩'})).toBeVisible()
  await page.getByRole('button',{name:'返回原题重考'}).click()
  await expect(page.getByRole('heading',{name:'航电考核',exact:true})).toBeVisible()
  const mark=await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-airplane-driving:task:v1:c172')!))
  expect(mark.href).toBe('#/cockpit/c172/exam/altB')
  await page.goto('/'+mark.href)
  await expect(page.getByRole('heading',{name:'校表 · B 组'})).toBeVisible({timeout:15000})
  expect(await page.evaluate(()=>localStorage.getItem('learning-airplane-driving:c172-avionics:v1'))).toBeNull()
})

for(const [model,power] of [['737','地面供电'],['a320','上电对照']]) {
  test(model+' 从旧机型入口进入带练，刷新后仍能返回供电',async({page})=>{
    await page.goto('/#/cockpit/'+model)
    await page.getByRole('button',{name:'双发与关车',exact:true}).click()
    await expect(page.getByLabel('双发情景')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('双发情景')).toBeVisible()
    await page.getByRole('button',{name:power,exact:true}).click()
    await expect(page.getByRole('heading',{name:power,exact:true})).toBeVisible()
  })
}
