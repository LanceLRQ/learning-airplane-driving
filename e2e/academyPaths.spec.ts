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

test('窄窗课程先看到当前任务，选课表仍能直达课卡',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/#/courses')
  const start=page.getByRole('button',{name:'开始第一课'})
  await expect(start).toBeInViewport({ratio:1})
  await start.focus()
  for(const [width,height] of [[1280,720],[390,844]]){
    await page.setViewportSize({width,height})
    await expect(page.getByRole('article').getByRole('button',{name:'开始第一课'})).toHaveCount(width===1280?1:0)
    await expect(page.locator('.ac-action')).toHaveCount(1)
    await expect(start).toBeFocused()
    await expect(start).toBeInViewport({ratio:1})
  }
  await page.getByRole('navigation',{name:'小课和考核'}).getByRole('link',{name:/找到自己/}).press('Enter')
  await expect(page.getByRole('article').getByRole('button',{name:'开始学习'})).toBeVisible()
})

test('从首页主动作进舱后退，键盘回到读档后的任务',async({page})=>{
  await page.goto('/')
  await page.getByRole('button',{name:'开始第一课'}).press('Enter')
  await expect(page.getByRole('heading',{name:'点选主飞行显示器'})).toBeVisible({timeout:15000})
  page.once('dialog',d=>d.accept())
  await page.goBack()
  await expect(page.getByRole('button',{name:'继续第 1 课'})).toBeFocused()
})

test('客机自由探索只显示一个本机型面板入口，后退回原分类和入口',async({page})=>{
  for(const path of ['/', '/#/courses']){
    await page.goto(path)
    for(const [name,id] of [['A320neo','a320'],['737 MAX 8','737']]){
      await page.getByRole('radio',{name}).check()
      await page.getByRole('button',{name:'自由探索'}).press('Enter')
      const panel=page.locator('a[href="#/hangar/'+id+'/reference"]')
      await expect(panel).toHaveCount(1)
      await panel.press('Enter')
      await expect(page.getByRole('searchbox')).toBeVisible()
      await page.goBack()
      await expect(page.getByRole('button',{name:'自由探索'})).toHaveAttribute('aria-pressed','true')
      await expect(panel).toBeFocused()
    }
  }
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

for(const [name,goal,href] of [
  ['C172','第二台收不到声音','#/cockpit/observe/com2'],
  ['A320neo','顶板上电','#/cockpit/a320/learn/power/available'],
  ['737 MAX 8','分侧启动','#/cockpit/737/learn/engines/ready']
]) test(name+' 专项训练可用中文找到操作，键盘后退回到原分类和入口',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/#/courses')
  await page.getByRole('radio',{name,exact:true}).check()
  const path=page.getByRole('button',{name:'专项训练'})
  await path.press('Enter')
  for(const action of ['上电与启动','调台和输入','判读模式','哪里卡住了'])
    await expect(page.getByRole('heading',{name:action,exact:true})).toBeVisible()
  if(name==='C172') await expect(page.getByRole('button',{name:'冷舱独立考核'})).toBeVisible()
  else await expect(page.getByRole('link',{name:'独立重做',exact:true})).toBeVisible()
  const start=page.getByRole('link',{name:new RegExp(goal)})
  await expect(start).toHaveAttribute('href',href)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await start.press('Enter')
  await expect(page.locator('canvas').first()).toBeVisible({timeout:15000})
  if(name==='737 MAX 8') await expect(page.getByLabel('双发情景')).toHaveValue('ready')
  page.once('dialog',d=>d.accept())
  await page.goBack()
  await expect(path).toHaveAttribute('aria-pressed','true')
  await expect(start).toBeFocused()
  await expect(page.getByRole('radio',{name,exact:true})).toBeChecked()
  await page.goForward()
  await expect(page.locator('canvas').first()).toBeVisible({timeout:15000})
  await page.goBack()
  await expect(start).toBeFocused()
  await start.press('Enter')
  if(name==='C172') {
    await expect(page.getByRole('link',{name:'回到专项训练'})).toHaveAttribute('href','#/courses')
    await page.getByRole('button',{name:'返回专项训练'}).click()
  }
  else await page.getByRole('link',{name:'课程中心'}).click()
  await expect(path).toHaveAttribute('aria-pressed','true')
  await expect(start).toBeFocused()
})

test('专项取消冷舱独立考核和离开自由探索后聚焦原按钮',async({page})=>{
  await page.goto('/#/courses')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('专项训练').click()
  await button('冷舱独立考核').press('Enter')
  const exam=page.getByRole('dialog',{name:'独立考核'})
  await exam.getByRole('button',{name:'取消'}).click({timeout:15000})
  await expect(button('冷舱独立考核')).toBeFocused()
  await button('自由探索').click()
  await button('通电座舱').press('Enter')
  await button('返回自由探索').click()
  await expect(button('通电座舱')).toBeFocused()
})

test('窄窗取消无线电考核回到专项入口，另一标签换机不改变本页机型',async({page,context})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/#/courses')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('专项训练').click()
  await button('无线电考核').press('Enter')
  await page.getByRole('dialog').getByRole('button',{name:'取消'}).click({timeout:15000})
  await expect(button('专项训练')).toHaveAttribute('aria-pressed','true')
  await expect(button('无线电考核')).toBeFocused()
  const other=await context.newPage()
  await other.goto('/')
  await other.getByRole('radio',{name:'737 MAX 8'}).check()
  await page.bringToFront()
  const entry=page.getByRole('link',{name:/第二台收不到声音/})
  await entry.press('Enter')
  await expect(page.getByRole('button',{name:'返回专项训练'})).toBeVisible({timeout:15000})
  await page.goBack()
  await expect(entry).toBeFocused()
  await page.getByRole('link',{name:'学习首页',exact:true}).click()
  await expect(page.getByRole('radio',{name:'C172'})).toBeChecked()
  await expect(other.getByRole('radio',{name:'737 MAX 8'})).toBeChecked()
})
