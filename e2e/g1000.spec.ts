import { expect, test, type Page } from '@playwright/test'

const book=(page:Page)=>page.getByRole('dialog',{name:'G1000 读屏'})
const press=(page:Page,name:string)=>book(page).getByRole('button',{name,exact:true}).click()
const correct=(page:Page)=>expect(book(page).getByRole('status')).toContainText('答对了')

test('常见笔记本尺寸下能直接找到实用专题和开始学习',async({page})=>{
  await page.goto('/#/courses')
  for (const [width,height] of [[1280,720],[1366,768],[1440,900],[1920,1080]]) {
    await page.setViewportSize({width,height})
    await expect(page.getByRole('link',{name:'G1000 读屏'})).toBeInViewport({ratio:1})
    await expect(page.getByRole('button',{name:/开始学习/})).toBeInViewport({ratio:1})
  }
})

test('熟悉读屏入口，换位置也能区分有效零、红叉和断电',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/#/courses')
  await page.getByRole('link',{name:'G1000 读屏',exact:true}).click()
  await expect(page).toHaveURL(/companion\/#g1000$/)
  const snapshot=await page.evaluate(()=>JSON.stringify(localStorage))
  await press(page,'无法读数')
  await expect(book(page).getByRole('status')).toContainText('再看看')
  await press(page,'再试一次')
  const expected=['0 RPM','860 RPM','无法读数','无法读数','右屏 MFD','左屏 PFD','无法读数','无法读数','1250 RPM','0 RPM']
  for (const [i,value] of expected.entries()) {
    if (i) await press(page,'换一题')
    await press(page,value)
    await correct(page)
    expect(await book(page).evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  }
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).toBe(snapshot)
})

test('交换 COM1 前先预测，改变 HDG 与 ALT 后仍能辨认实际值',async({page})=>{
  await page.setViewportSize({width:768,height:1024})
  await page.goto('/companion/#g1000')
  await press(page,'COM1 换频')
  const screen=book(page).getByRole('img')
  expect((await screen.boundingBox())!.width).toBeGreaterThan(500)
  await expect(screen).toHaveAccessibleName(/118\.300.*121\.700/)
  await press(page,'现用 121.700 待用 118.300')
  await correct(page)
  await expect(screen).toHaveAccessibleName(/121\.700.*118\.300/)
  await press(page,'再试一次')
  await expect(screen).toHaveAccessibleName(/118\.300.*121\.700/)
  await press(page,'换一题')
  await expect(screen).toHaveAccessibleName(/调谐 COM1.*MIC 2/)
  await press(page,'现用 120.600 待用 124.850')
  await correct(page)
  await page.setViewportSize({width:1024,height:768})
  await press(page,'航向与高度')
  await press(page,'增大 HDG')
  await press(page,'减小 ALT')
  await expect(screen).toHaveAccessibleName(/130/)
  await expect(screen).toHaveAccessibleName(/2900/)
  await press(page,'090° · 2500 英尺')
  await correct(page)
  for (let i=0;i<4;i++) {
    await press(page,'减小 HDG')
    await press(page,'减小 ALT')
  }
  await press(page,'090° · 2500 英尺')
  await correct(page)
  await press(page,'换一题')
  await expect(book(page).getByRole('button',{name:'090° · 2500 英尺'})).toHaveCount(0)
})

test('小屏答题后可同时对照顶部预选值与判断依据',async({page})=>{
  for (const [width,height] of [[320,568],[390,664]]) {
    await page.setViewportSize({width,height})
    await page.goto('/companion/#g1000')
    await press(page,'航向与高度')
    await press(page,'090° · 2500 英尺')
    await correct(page)
    await expect(book(page).getByRole('img')).toBeInViewport({ratio:.99})
    await expect(book(page).getByRole('status')).toBeInViewport({ratio:.99})
    await page.goto('/companion/')
  }
})

test('从伴学切换图鉴与读屏，返回后留在原段，离线也能再练',async({page,context})=>{
  await page.setViewportSize({width:320,height:640})
  await page.goto('/companion/#4')
  await page.getByRole('button',{name:'伴学工具'}).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible()
  await page.getByRole('button',{name:'关闭'}).click()
  await context.setOffline(true)
  await page.getByRole('link',{name:'控件图鉴'}).click()
  await page.getByRole('link',{name:'G1000 读屏'}).click()
  await press(page,'回到伴学')
  await expect(page.locator('.track [aria-current]')).toHaveAccessibleName(/第 4 段/)
  await page.getByRole('link',{name:'控件图鉴'}).click()
  await page.getByRole('link',{name:'G1000 读屏'}).click()
  await page.reload()
  await press(page,'0 RPM')
  await correct(page)
  await book(page).getByRole('link',{name:'控件图鉴'}).click()
  await expect(page.getByRole('searchbox')).toBeVisible()
})

test('看不清油压时可临时对照读屏练习，返回求助仍可主动留疑问',async({page})=>{
  await page.goto('/companion/#4')
  await page.getByRole('button',{name:'我卡住了'}).click()
  await page.getByRole('button',{name:'看不清 OIL PRES'}).click()
  const before=await page.evaluate(()=>JSON.stringify(localStorage))
  await page.getByRole('link',{name:'练习读 G1000 发动机仪表'}).click()
  await press(page,'0 RPM')
  await press(page,'回到伴学')
  await expect(page.getByRole('dialog',{name:'看不清 OIL PRES'})).toBeVisible()
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).toBe(before)
  await page.getByRole('button',{name:'记到小结'}).click()
  await expect(page.getByRole('button',{name:'保留疑问'})).toBeVisible()
})
