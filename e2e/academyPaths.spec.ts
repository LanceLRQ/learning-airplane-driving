import { expect, test } from '@playwright/test'

test('空档只有一个主动作，按用途找入口，键盘进入第一课，后退回首页',async({page})=>{
  await page.goto('/')
  const main=page.locator('.ac-home .ac-action')
  await expect(main).toHaveAccessibleName('开始第一课')
  const paths=page.getByRole('group',{name:'学习方式'})
  await paths.getByText('自由探索').click()
  await expect(page.getByRole('link',{name:'整机结构'})).toHaveAttribute('href','#/hangar/c172/3d')
  await paths.getByText('专项训练').click()
  await expect(page.getByRole('link',{name:'按现象排查'})).toHaveAttribute('href','#/courses/integrated')
  await expect(page.getByRole('link',{name:'游戏伴学',exact:true})).toHaveAttribute('href','/companion/')
  await paths.getByText('新手学院').click()
  await main.press('Enter')
  await expect(page.getByRole('heading',{name:'点选主飞行显示器'})).toBeVisible({timeout:15000})
  page.once('dialog',d=>d.accept())
  await page.getByRole('button',{name:'返回学习首页'}).press('Enter')
  await expect(page.getByRole('group',{name:'学习方式'})).toBeVisible()
})

test('课程中心和首页共用机型、续学与错项，390 宽不溢出，明确指定的旧课不受影响',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.addInitScript(()=>{
    localStorage.setItem('learning-airplane-driving:a320:exam:v1:last',JSON.stringify({id:'ground-B',date:90,kind:'solo',actions:[]}))
    localStorage.setItem('learning-airplane-driving:task:v1:a320',JSON.stringify({href:'#/cockpit/a320/learn/engines/cold/dual',date:100,label:'双发启动'}))
  })
  await page.goto('/#/courses')
  await page.getByRole('radio',{name:'A320neo'}).check()
  const current=page.getByRole('region',{name:'当前任务'})
  await expect(current.locator('.ac-action')).toHaveAttribute('href','#/cockpit/a320/learn/engines/cold/dual')
  await expect(current).toContainText('双发启动')
  await expect(page.getByRole('link',{name:'针对补练'})).toHaveAttribute('href',/^#\/cockpit\/a320\/learn\//)
  await expect(page.getByRole('link',{name:'独立重做',exact:true})).toHaveAttribute('href','#/cockpit/a320/exam')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.goto('/')
  await expect(page.getByRole('radio',{name:'A320neo'})).toBeChecked()
  await expect(page.locator('.ac-home .ac-action')).toHaveAttribute('href','#/cockpit/a320/learn/engines/cold/dual')
  await page.goto('/#/courses/4')
  await expect(page.getByRole('article')).toContainText('完成第 03 课后解锁')
})

test('旧摘要只提供可用补练，航电任务比旧错项更新时优先续学',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('learning-airplane-driving:c172-ground:v1',JSON.stringify({total:1,passed:0,attempts:[
      {paper:'charge',date:15,duration:7,passed:false,mistakes:['操作错误 · ALT']}
    ]}))
    localStorage.setItem('learning-airplane-driving:task:v1:c172',JSON.stringify({href:'#/cockpit/practice/cdi',date:20,label:'导航源'}))
  })
  await page.goto('/#/courses')
  const current=page.getByRole('region',{name:'当前任务'})
  await expect(current.locator('.ac-action')).toHaveAttribute('href','#/cockpit/practice/cdi')
  await expect(current).toContainText('仅有摘要')
  await expect(current.getByRole('link',{name:/补练/})).toHaveAttribute('href','#/cockpit/drill/charge/Alt')
  await expect(current).not.toContainText('回看现场')
})

test('切换机型立即查看错题本，C172 机库与专项仍能打开指定冷舱课', async({page})=>{
  await page.goto('/#/courses')
  await page.getByRole('radio',{name:'737 MAX 8'}).check()
  await page.getByRole('button',{name:'学习记录'}).click()
  await page.getByRole('dialog',{name:'学习记录'}).getByRole('link',{name:'座舱操作错题本'}).click()
  await expect(page.getByRole('combobox',{name:'机型',exact:true})).toHaveValue('737')
  await page.goto('/#/hangar/c172')
  await page.getByRole('link',{name:'查看课程'}).click()
  await expect(page.getByRole('navigation',{name:'小课和考核'})).toBeVisible()
  await page.goto('/#/courses/ground')
  await page.getByRole('link',{name:'冷舱',exact:true}).click()
  await expect(page.getByRole('navigation',{name:'小课和考核'})).toBeVisible()
})

for(const [id,name] of [['737','737 MAX 8'],['a320','A320neo']]) {
  test(name+' 自由探索直接认识座舱，不写入供电课书签',async({page})=>{
    await page.goto('/')
    await page.getByRole('radio',{name}).check()
    await page.getByRole('group',{name:'学习方式'}).getByText('自由探索').click()
    await page.getByRole('link',{name:'认识座舱'}).click()
    await expect(page.getByRole('heading',{name:'认识座舱'})).toBeVisible({timeout:15000})
    expect(await page.evaluate(id=>localStorage.getItem('learning-airplane-driving:task:v1:'+id),id)).toBeNull()
  })
}
