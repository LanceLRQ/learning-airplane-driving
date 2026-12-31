import { expect, test, type Page } from '@playwright/test'

async function practice(page:Page,model:'a320'|'737',side:number,blocked=false) {
  const boeing=model==='737',name=boeing?'737 MAX 8':'A320neo'
  const causes=boeing?['右管无压','2 号未选 GRD']:['缺少 APU 引气','右发尚未请求']
  const initial=boeing?['L 38 / R 0 PSI','L 38 / R 34 PSI']:['APU AVAIL','APU BLEED']
  const saved=()=>page.evaluate(()=>({...localStorage}))
  const canvas=page.getByLabel(name+' 三维座舱')
  const panel=page.locator('aside')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const click=(name:string)=>button(name).click()
  const start=()=>click(name+' · 不看组别练')
  const status=page.getByRole('status')
  const select=async(index:number)=>{
    await expect(canvas).toBeVisible({timeout:15000})
    await canvas.press('Home')
    for(let i=0;i<=index;i++) await canvas.press(']')
  }
  const point=async(index:number)=>{
    await select(index)
    await canvas.press('Enter')
  }
  const inspect=async()=>{
    for(const index of [0,1,2,3]) await point(index)
    await expect(panel).toContainText(initial[side])
    await click('结束初查')
    await expect(panel.locator('.air-question button')).toHaveText(causes)
  }
  const fix=async()=>{
    if(boeing) {
      await select(2)
      await expect(status).toHaveText('选位 · ENGINE START 2 · '+(side?'OFF':'GRD'))
    }
    if(!side) await point(4)
    if(!boeing) {
      if(!side) {
        await point(2)
        await expect(status).toContainText('0.0% · FF 0')
        await select(3)
        await expect(status).toHaveText('选位 · ENG 2 MASTER · ON · 已请求')
        await canvas.press('Enter')
        await expect(status).toContainText('ENG 2 MASTER · OFF')
      }
      await point(3)
    } else if(side) await point(2)
  }
  const pressure=boeing?0:1
  const n2=boeing?3:2
  const final=boeing?'10.3 · START VALVE OPEN · MOTORING':'12.0% · FF 0'
  const reread=async()=>{
    await point(pressure)
    await expect(status).toContainText(boeing?'L 38 / R 34 PSI':'35 PSI')
    await point(n2)
    await expect(status).toContainText(final)
  }
  await page.addInitScript(index=>{
    const random=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=buffer=>buffer instanceof Uint8Array&&buffer.length===1?buffer.fill(index):random(buffer)
  },side)
  await page.setViewportSize({width:1280,height:800})
  if(!blocked) {
    await page.goto('/#/cockpit/'+model+'/learn/engines/'+(boeing?'right':'air'))
    await expect(canvas).toBeVisible({timeout:15000})
  }
  const before=blocked?undefined:await saved()
  await page.goto('/#/courses/integrated')
  await start()
  await expect(canvas).toBeVisible({timeout:15000})
  await expect(page).toHaveURL(new RegExp('#/cockpit/'+model+'/contrast/practice$'))
  await expect(page).toHaveTitle(name+' 启动排查 · 左座课堂')
  await expect(panel).not.toContainText(/[AB] 组|定位|再核对|供气恢复|左管有压/)
  await expect(page.getByRole('button',{name:/定位/})).toHaveCount(0)
  await expect(button('声音')).toHaveAttribute('aria-pressed','false')
  return {point,inspect,fix,reread,click,button,causes,panel,status,saved,start,pressure,final,initial,before,select,n2}
}

for(const model of ['a320','737'] as const) {
  for(const side of [0,1]) test(model+' 启动盲练 '+side+' · 误判、误点另一侧、漏复读及自行纠正',async({page})=>{
    test.setTimeout(60000)
    const {point,inspect,fix,reread,click,button,causes,panel,status,saved,pressure,final,before,select,n2}=await practice(page,model,side)
    await select(3)
    await expect(status).toHaveText(model==='737'?'选位 · 2 号 N2 · 0.0 · 无启动活门提示':
      '选位 · ENG 2 MASTER · '+(side?'OFF':'ON · 已请求'))
    await click('结束初查')
    await expect(status).toContainText('初查读数不足')
    await expect(button(causes[0])).toHaveCount(0)
    await inspect()
    await click(causes[1-side])
    await expect(status).toHaveText('判断 · '+causes[1-side])
    await fix()
    await reread()
    await click('核对本段')
    await expect(status).toHaveText('还需重练')
    await expect(panel).toContainText('所选原因和初查读数不符')
    await expect(button(causes[side])).toHaveCount(0)
    await click('本段再来')
    await inspect()
    await click(causes[side])
    await point(model==='737'?1:5)
    await expect(status).toContainText('当前没有相应变化')
    await point(pressure)
    await click('核对本段')
    await expect(panel).toContainText('右发仍未带转')
    await panel.locator('summary').click()
    await expect(panel).toContainText((model==='737'?'ENGINE START 1':'ENG 1 MASTER')+' · 当前没有相应变化')
    await click('本段再来')
    await inspect()
    await click(causes[side])
    await fix()
    await point(pressure)
    await select(n2)
    await expect(status).toContainText(final)
    await click('核对本段')
    await expect(panel).not.toContainText('选位 ·')
    await expect(panel).toContainText(/带转后未复读 · .*N2/)
    await click('本段再来')
    await inspect()
    await click(causes[1-side])
    await click(causes[side])
    await click('请求帮助')
    await click('取消')
    await fix()
    await reread()
    expect(await panel.innerText()).not.toMatch(/自己完成|已确认带转|已求助/)
    await click('核对本段')
    await expect(status).toHaveText('自己完成')
    await expect(panel).toContainText('首次判断 · '+causes[1-side])
    await expect(panel).toContainText(final)
    await click('回看本轮起点')
    await point(4)
    await expect(status).toHaveText('本轮起点 · 只读')
    await click('返回本轮结果')
    await expect(panel).toContainText(final)
    expect(await saved()).toEqual(before)
    await page.getByRole('link',{name:'哪里卡住了'}).click()
    await expect(page).toHaveURL(/#\/courses\/integrated$/)
    await expect(button((model==='737'?'737 MAX 8':'A320neo')+' · 不看组别练')).toBeFocused()
  })

  test(model+' 启动盲练 · 失焦与求助保留现场，换条件、刷新及正式重做互相隔离',async({page})=>{
    await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked')}}))
    const {point,inspect,fix,reread,click,button,causes,panel,status,start,initial}=await practice(page,model,0,true)
    await inspect()
    await click(causes[0])
    await fix()
    await click('暂停')
    await expect(page.getByRole('dialog',{name:'练习已暂停'})).toBeVisible()
    await click('继续练习')
    await page.evaluate(()=>{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'))})
    await click('请求帮助')
    await click('转为带练')
    await expect(panel).toContainText('已求助')
    await expect(page.getByRole('button',{name:/定位/})).toHaveCount(2)
    await click('关闭提示')
    await expect(page.getByRole('button',{name:/定位/})).toHaveCount(0)
    await expect(panel).toContainText('已求助')
    await click('显示提示')
    await expect(page.getByRole('button',{name:/定位/})).toHaveCount(2)
    await click('关闭提示')
    await reread()
    await click('核对本段')
    await expect(status).toHaveText('求助后完成')
    await click('换个起点')
    await expect(button('请求帮助')).toBeVisible()
    await point(0)
    await expect(status).toContainText(initial[1])
    await page.reload()
    await expect(page).toHaveURL(/#\/courses\/integrated$/)
    await expect(button((model==='737'?'737 MAX 8':'A320neo')+' · 不看组别练')).toBeFocused()
    await start()
    await click('核对本段')
    await expect(panel).toContainText('初查未取得读数')
    await page.getByRole('link',{name:'离开并去独立重做'}).click()
    await expect(page).toHaveURL(new RegExp('#/cockpit/'+model+'/exam$'))
    await expect(page.getByRole('heading',{name:'独立重做'})).toBeVisible()
  })
}

for(const model of ['737','a320'] as const) {
  test(model+' 启动排查结束可取消切卷，确认后从原 B 卷开头重做',async({page})=>{
    const href='#/cockpit/'+model+'/exam/ground-B'
    const key='learning-airplane-driving:task:v1:'+model
    await page.goto('/'+href)
    await expect(page.getByRole('heading',{name:'独立重做'})).toBeVisible({timeout:15000})
    const mark=()=>page.evaluate(key=>localStorage.getItem(key),key)
    await expect.poll(mark).toContain(href)
    const original=await mark()
    await page.goto('/#/courses/integrated')
    await page.getByRole('button',{name:(model==='737'?'737 MAX 8':'A320neo')+' · 不看组别练'}).click()
    await page.getByRole('button',{name:'核对本段'}).click()
    const exam=page.getByRole('link',{name:'离开并去独立重做'})
    page.once('dialog',dialog=>dialog.dismiss())
    await exam.click()
    await expect(exam).toBeVisible()
    expect(await mark()).toBe(original)
    page.once('dialog',dialog=>dialog.accept())
    await exam.click()
    await expect(page).toHaveURL(new RegExp(href+'$'))
    await expect(page.getByRole('heading',{name:'独立重做'})).toBeVisible()
    expect(await mark()).toContain(href)
  })
}
