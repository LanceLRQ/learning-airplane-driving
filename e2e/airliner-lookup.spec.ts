import { expect, test, type Page } from '@playwright/test'

for(const aircraft of ['a320','737']) {
  const airbus=aircraft==='a320'
  const label=airbus?'EXT PWR':'GRD PWR'
  const target=airbus?'SD':'TRANSFER BUS OFF'

  test(aircraft+' 查外电后对照显示、恢复查阅前机位，实物操作留在原练习',async({page})=>{
    await page.goto('/#/cockpit/'+aircraft)
    const canvas=page.locator('canvas[aria-label*="三维座舱"]')
    await expect(canvas).toBeVisible({timeout:15000})
    const button=(name:string)=>page.getByRole('button',{name,exact:true})
    const card=page.getByRole('article')
    if(airbus) await page.getByLabel('起始条件').selectOption('apu')
    await button('电源近看').click()
    await canvas.press(']')
    await button('辨认控件').click()
    await page.getByRole('searchbox').fill('外电')
    await page.locator('.air-item').first().click()
    await expect(card.getByRole('heading')).toHaveText(label)
    await expect(card.locator('.air-reading-state')).toContainText(airbus?'绿色 AVAIL':'中位')
    await button('定位实物').click()
    await canvas.press('Enter')
    await expect(card.getByRole('heading')).toHaveText(label)
    await button('查'+target).click()
    await expect(card.locator('.air-reading-state')).toContainText(airbus?'APU GEN':'不能判断')
    await button('定位实物').click()
    await canvas.press('Enter')
    await expect(card.getByRole('heading')).toHaveText(target)
    await button('上个视角').click()
    await canvas.press('Enter')
    await expect(card.getByRole('heading')).toHaveText(label)
    await button('回到练习').click()
    await expect(page.getByText('操作记录 · 0')).toBeVisible()
    await canvas.press('Enter')
    await expect(page.getByRole('status')).toContainText(airbus?'BAT 1':'护盖')
    await expect(page.getByText('操作记录 · 1')).toBeVisible()
  })

  for(const [width,height] of [[1280,800],[1920,1080]]) {
    async function power(page:Page) {
      await page.setViewportSize({width,height})
      await page.goto('/#/cockpit/'+aircraft)
      const canvas=page.locator('canvas[aria-label*="三维座舱"]')
      await expect(canvas).toBeVisible({timeout:15000})
      const button=(name:string)=>page.getByRole('button',{name,exact:true})
      async function locate() {
        await button('辨认控件').click()
        await page.getByRole('searchbox').fill('外电')
        await page.locator('.air-item').first().click()
        await button('定位实物').click()
      }
      return {button,canvas,locate}
    }

    test(aircraft+' '+width+' 查阅时用方括号瞄准，上个视角逐次返回刚才的位置',async({page})=>{
      const {button,canvas,locate}=await power(page)
      await button('电源近看').click()
      await locate()
      const external=await canvas.screenshot()
      await canvas.press(']')
      await page.keyboard.press('Enter')
      const heading=page.getByRole('article').getByRole('heading')
      await expect(heading).toHaveText(airbus?'BAT 1':'BAT GUARD')
      await button('上个视角').click()
      await expect.poll(async()=>external.equals(await canvas.screenshot())).toBe(true)
      await canvas.press('Enter')
      await expect(heading).toHaveText(label)
      await canvas.press(']')
      await page.keyboard.press('[')
      await button('上个视角').click()
      await canvas.press('Enter')
      await expect(heading).toHaveText(airbus?'BAT 1':'BAT GUARD')
      await canvas.press('Home')
      await button('上个视角').click()
      await canvas.press(']')
      await page.keyboard.press('Enter')
      await expect(heading).toHaveText(airbus?'BAT 2':'GRD PWR')
      await button('回到练习').click()
      await expect(canvas).toBeFocused()
      await expect(page.getByText('操作记录 · 0')).toBeVisible()
    })

    test(aircraft+' '+width+' 查阅卡按 Esc 还原机位并可直接按 Home 回正',async({page})=>{
      const {button,canvas,locate}=await power(page)
      await canvas.press('Home')
      const home=await canvas.screenshot()
      for(const name of ['定位实物','回到练习','上个视角']) {
        await button('电源近看').click()
        await canvas.press('ArrowRight')
        const seat=await canvas.screenshot()
        expect(seat.equals(home)).toBe(false)
        if(name==='定位实物') await locate()
        else {
          await button('辨认控件').click()
          if(name==='回到练习') await page.keyboard.press('Shift+Tab')
          else await button(name).click()
        }
        await expect(button(name)).toBeFocused()
        await page.keyboard.press('Escape')
        await expect(canvas).toBeFocused()
        await expect.poll(async()=>seat.equals(await canvas.screenshot())).toBe(true)
        await page.keyboard.press('Home')
        await expect.poll(async()=>home.equals(await canvas.screenshot())).toBe(true)
      }
      await expect(page.getByText('操作记录 · 0')).toBeVisible()
      await button('辨认控件').click()
      await button('电源近看').click()
      await page.keyboard.press('Escape')
      await expect(button('电源近看')).toBeFocused()
    })
  }

  test(aircraft+' 从机库反查，游戏检查单没有实物入口',async({page})=>{
    await page.setViewportSize({width:1280,height:800})
    await page.goto('/#/hangar/'+aircraft+'/reference')
    const search=page.getByRole('searchbox')
    await search.fill('游戏 EFB')
    const link=page.getByRole('link',{name:'在三维座舱查看'})
    await expect(link).toHaveCount(0)
    await search.fill('外电')
    await expect(link).toHaveAttribute('href','#/cockpit/'+aircraft+'/lookup/'+(airbus?'ext-pwr':'grd-pwr'))
    await link.click()
    await expect(page.getByRole('article').getByRole('heading')).toHaveText(label)
    await expect(page.locator('canvas[aria-label*="三维座舱"]')).toBeVisible({timeout:15000})
    await expect(page.getByRole('button',{name:'回到练习'})).toBeInViewport()
    await page.getByRole('button',{name:'定位实物'}).click()
    await page.getByRole('button',{name:'回到练习'}).click()
    await expect(page.getByText('操作记录 · 0')).toBeVisible()
  })

  test(aircraft+' 从音频控制面板查到实物，按本机范围进入换频或监听',async({page})=>{
    await page.goto('/#/hangar/'+aircraft+'/reference')
    await page.getByRole('searchbox').fill('音频控制面板')
    await page.getByRole('link',{name:'在三维座舱查看'}).click()
    const card=page.getByRole('article')
    await expect(card.getByRole('heading')).toHaveText('ACP')
    await expect(card).toContainText('网页课堂 · 有限演示')
    if(airbus) await expect(card).toContainText(/短练.*VHF 2.*接收.*试音文字/)
    await card.getByRole('button',{name:'定位实物'}).click()
    const lesson=card.getByRole('link',{name:/另开课堂/})
    if(airbus) {
      await expect(lesson).toHaveCount(0)
      await card.getByRole('button',{name:'查RMP'}).click()
    }
    await expect(lesson).toHaveAttribute('href','#/cockpit/'+aircraft+'/learn/avionics/radio-B')
    const [tab]=await Promise.all([page.waitForEvent('popup'),lesson.click()])
    if(airbus) {
      await expect(tab.getByLabel('航电任务')).toHaveValue('radio')
      await expect(tab.getByLabel('航电起点')).toHaveValue('B')
    } else await expect(tab.getByLabel('航电情景')).toHaveValue('radio-B')
    await tab.close()
    await page.getByRole('button',{name:'回到练习'}).click()
    await expect(page.getByText('操作记录 · 0')).toBeVisible()
  })

  test(aircraft+' 独立考核仍须先确认转带练，取消不提供查卡和关联提示',async({page})=>{
    await page.goto('/#/cockpit/'+aircraft+'/exam')
    await page.getByRole('button',{name:'辨认控件'}).click()
    await expect(page.getByRole('dialog',{name:'转为带练'})).toBeVisible()
    await page.getByRole('button',{name:'继续独立'}).click()
    await expect(page.getByRole('searchbox')).toHaveCount(0)
    await expect(page.locator('.air-reading-actions')).toHaveCount(0)
    await expect(page.getByRole('button',{name:'定位实物'})).toHaveCount(0)
  })
}

test('737 护盖挡住 BAT 时只看区域，Esc 回到原供电题',async({page})=>{
  await page.goto('/#/cockpit/737')
  await page.getByLabel('起始条件').selectOption('apu')
  await page.getByRole('button',{name:'辨认控件'}).click()
  await page.getByRole('searchbox').fill('电瓶拨杆')
  await page.getByRole('button',{name:'BAT · 电瓶开关'}).click()
  await expect(page.locator('.air-reading-state')).toContainText('护盖遮挡')
  await expect(page.getByRole('button',{name:'定位实物'})).toHaveCount(0)
  await page.getByRole('button',{name:'查看所在区域'}).click()
  await page.keyboard.press('Escape')
  await expect(page.getByText('操作记录 · 0')).toBeVisible()
  await expect(page.getByLabel('起始条件')).toHaveValue('apu')
})

for(const [model,term,card] of [['737','二号启动手柄','start-levers'],['a320','右电压窗','bat-2']]) {
  test(model+' 机库保留同卡不同实物的细分命中',async({page})=>{
    await page.goto('/#/hangar/'+model+'/reference')
    await page.getByRole('searchbox').fill(term)
    const link=page.getByRole('link',{name:'在三维座舱查看'})
    await expect(link).toHaveAttribute('href','#/cockpit/'+model+'/lookup/'+card+'?q='+encodeURIComponent(term))
    await link.click()
    await expect(page.getByRole('button',{name:'定位实物'})).toBeVisible({timeout:30000})
  })
}
