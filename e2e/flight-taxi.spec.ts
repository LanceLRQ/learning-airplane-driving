import { expect, test } from '@playwright/test'

test('完成冷舱五段后转入滑行，区分脚蹬和脚尖刹车，保留冷舱记录',async({page})=>{
  const b=(name:string)=>page.getByRole('button',{name,exact:true})
  await page.setViewportSize({width:390,height:844})
  await page.goto('/companion/')
  for (let i=0;i<4;i++) await b('这段已核对').click()
  await b('核对并小结').click()
  const startup=await page.evaluate(()=>Object.entries(localStorage))
  await page.getByRole('link',{name:'继续地面滑行'}).click()
  await expect(page).toHaveURL(/#flight\/taxi$/)
  await b('查看操作详解').click()
  const steps=page.getByRole('list',{name:'操作详解'})
  for (const mark of ['RUDDER','L BRAKE']) {
    const step=steps.getByRole('listitem').filter({has:page.getByText(mark,{exact:true})}).first()
    await step.getByRole('button',{name:'查看周围位置'}).click()
    await expect(step.getByRole('img')).toHaveAttribute('src','/companion/brake.webp')
    await expect(step.locator('.target b')).toHaveText(mark)
    await expect(step.locator('dd')).toHaveCount(3)
  }
  await b('回到简报').click()
  expect(await page.evaluate(()=>Object.entries(localStorage))).toEqual(startup)
  await b('去游戏练习').click()
  await page.reload()
  await expect(b('已暂停，去复盘')).toBeInViewport({ratio:1})
  await b('已暂停，去复盘').click()
  const symptom=page.locator('.fl-symptoms button').first()
  const title=await symptom.innerText()
  await symptom.click()
  await b('保留疑问').click()
  await page.reload()
  await expect(page.getByRole('heading',{name:title})).toBeVisible()
  await page.getByRole('link',{name:'返回任务中心'}).click()
  await expect(page.getByRole('link',{name:'冷舱启动'})).toContainText('5 / 5')
  await expect(page.getByRole('link',{name:'地面滑行'})).toContainText('待回看')
  expect(await page.evaluate(()=>Object.entries(localStorage))).toEqual(expect.arrayContaining(startup))
})

test('从任务中心进入俯视练习，判断修正方向、回中和等待位置，不记录网页练习为已飞',async({page})=>{
  await page.goto('/companion/#flight')
  await page.getByRole('link',{name:'地面滑行',exact:true}).click()
  await expect(page.getByRole('img',{name:/滑行俯视图/})).toBeVisible()
  const result=page.getByRole('status')
  await expect(result).toContainText('机头偏左')
  for (const [input,feedback] of [
    ['轻踩左舵','偏得更远'],['复位','机头偏左'],['轻踩右舵','机头对正'],
    ['脚蹬回中','接近等待线'],['双轮刹车','已停稳']
  ]) {
    await page.getByRole('button',{name:input,exact:true}).press('Enter')
    await expect(result).toContainText(feedback)
  }
  expect(await page.evaluate(()=>Object.keys(localStorage))).toEqual([])
})

test('短横屏和窄竖屏练习时，三条提示无需滚动就能看全',async({page})=>{
  for (const task of ['setup','taxi']) {
    await page.goto('/companion/#flight/'+task)
    await page.getByRole('button',{name:'去游戏练习'}).click()
    const cues=page.getByRole('listitem')
    await expect(cues).toHaveCount(3)
    for (const [width,height] of [
      [568,320],[640,360],[667,375],[844,390],[896,414],[915,412],[320,480],[320,568],
      [1280,500],[1280,501],[1280,520],[1366,520],[1440,538],[1920,540],[1920,670],[1920,671],[1920,1080]
    ]) {
      await page.setViewportSize({width,height})
      const label=task+' '+width+'×'+height
      await expect(page.getByRole('list'),label).toBeInViewport({ratio:1})
      const buttons=await page.locator('.fl-actions button').evaluateAll(items=>items.map(item=>item.getBoundingClientRect()))
      for (const box of buttons) {
        expect(box.height,label).toBeGreaterThanOrEqual(44)
        expect(box.bottom,label).toBeLessThanOrEqual(height)
      }
    }
  }
})
