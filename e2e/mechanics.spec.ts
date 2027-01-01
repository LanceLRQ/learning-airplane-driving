import { expect, test, type Page } from '@playwright/test'

async function holdFrames(page:Page){
  // 暂存绘制回调，逐帧放行。键鼠输入仍走真实拾取，无需猜测测试机器帧率。
  return page.evaluateHandle(()=>{
    const raf=window.requestAnimationFrame,queue:FrameRequestCallback[]=[]
    window.requestAnimationFrame=fn=>queue.push(fn)
    return (resume:boolean)=>new Promise<void>(resolve=>{
      if(resume) window.requestAnimationFrame=raf
      raf(t=>{
        for(const fn of queue.splice(0)) fn(t)
        raf(()=>resolve())
      })
    })
  })
}

test('正常动画下红盖绕铰链掀开，途中帧、开位和合位不同，按钮仍能实点',async({page})=>{
  await page.goto('/#/cockpit/a320')
  const c=page.getByLabel('A320neo 三维座舱'),status=page.getByRole('status')
  await expect(c).toBeVisible({timeout:15000})
  await page.getByRole('button',{name:'认识座舱',exact:true}).click()
  await page.getByLabel('俯身近看').selectOption({label:'电源近看'})
  await page.emulateMedia({reducedMotion:'no-preference'})
  const {x,y}=(await c.boundingBox())!
  const photo=()=>page.screenshot({clip:{x:x+90,y:y+500,width:140,height:180}})
  const closed=await photo()
  const next=await holdFrames(page)
  await page.mouse.click(x+161,y+631)
  await expect(status).toHaveText('IDG 1 · 翻开保护盖')
  await next.evaluate(fn=>fn(false))
  await next.evaluate(fn=>fn(false))
  const moving=await photo()
  await next.evaluate(fn=>fn(true))
  expect(moving.equals(closed)).toBe(false)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect.poll(async()=>(await photo()).equals(moving)).toBe(false)
  expect((await photo()).equals(closed)).toBe(false)
  await c.click({position:{x:161,y:631}})
  await expect(status).toHaveText('IDG 1 · 按下')
})

for(const plane of ['a320','737']){
  test(plane+' 开合护盖途中进入只读查阅，首帧停在已选择的档位',async({page})=>{
    await page.goto('/#/cockpit/'+plane)
    const c=page.getByLabel(plane==='737'?'737 MAX 8 三维座舱':'A320neo 三维座舱')
    await expect(c).toBeVisible({timeout:15000})
    const tap=(name:string)=>page.getByRole('button',{name,exact:true}).press('Enter')
    if(plane==='737') await tap('电源近看')
    else {
      await tap('认识座舱')
      await page.getByLabel('俯身近看').selectOption({label:'电源近看'})
    }
    await page.emulateMedia({reducedMotion:'no-preference'})
    const box=(await c.boundingBox())!
    const [x,y]=plane==='737'?[680,300]:[box.x+161,box.y+631]
    const snap=()=>page.screenshot({clip:{x:x-60,y:y-65,width:120,height:160}})
    const before=await snap()
    const next=await holdFrames(page)
    await page.mouse.click(x,y)
    await expect(page.getByRole('status')).toContainText(plane==='737'?'护盖已合上':'翻开保护盖')
    await next.evaluate(fn=>fn(false))
    await tap('辨认控件')
    await expect(page.getByText('只读 · 已暂停')).toBeVisible()
    await next.evaluate(fn=>fn(false))
    const paused=await snap()
    await next.evaluate(fn=>fn(false))
    await next.evaluate(fn=>fn(false))
    const later=await snap()
    await next.evaluate(fn=>fn(true))
    expect(paused.equals(before)).toBe(false)
    expect(later.equals(paused)).toBe(true)
  })
}

test('空客加听练习中 RMP 双箭头下压回弹，双窗只交换一次',async({page})=>{
  await page.goto('/#/cockpit/a320/listen')
  const canvas=page.getByLabel('A320neo 三维座舱')
  const panel=page.getByRole('complementary',{name:'加听 VHF 2'})
  await expect(canvas).toBeVisible({timeout:15000})
  await page.getByRole('button',{name:'RMP',exact:true}).click()
  await page.emulateMedia({reducedMotion:'no-preference'})
  const {x,y}=(await canvas.boundingBox())!
  // 只截键帽，避开两侧会换字的频率窗。
  const photo=()=>page.screenshot({clip:{x:x+725,y:y+264,width:80,height:60}})
  const before=await photo()
  const next=await holdFrames(page)
  await page.mouse.click(x+765,y+294)
  await expect(panel.getByRole('status')).toContainText('ACTIVE 125.700 · STBY/CRS 124.100 · 双窗已交换')
  await next.evaluate(fn=>fn(false))
  await next.evaluate(fn=>fn(false))
  const pressed=await photo()
  await next.evaluate(fn=>fn(true))
  expect(pressed.equals(before)).toBe(false)
  await expect.poll(async()=>(await photo()).equals(before)).toBe(true)
  await panel.getByRole('button',{name:'核对本段'}).click()
  await panel.getByText('操作记录').click()
  await expect(panel.getByRole('button',{name:/双窗已/})).toHaveCount(1)
})

test('冷舱没有操作记录时点按软键，重新开始的首帧复位键帽',async({page})=>{
  await page.setViewportSize({width:2000,height:1018})
  await page.goto('/#/cockpit')
  const c=page.getByLabel('C172 三维座舱')
  await expect(c).toBeVisible({timeout:15000})
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('冷舱练习').click()
  await page.emulateMedia({reducedMotion:'no-preference'})
  const {x,y}=(await c.boundingBox())!
  const photo=()=>page.screenshot({clip:{x:x+649,y:y+501,width:34,height:24}})
  const before=await photo()
  const next=await holdFrames(page)
  await page.mouse.click(x+666,y+514)
  await next.evaluate(fn=>fn(false))
  await next.evaluate(fn=>fn(false))
  await expect(button('操作回放')).toBeDisabled()
  const pressed=await photo()
  await button('重新开始').press('Enter')
  await next.evaluate(fn=>fn(false))
  const reset=await photo()
  await next.evaluate(fn=>fn(true))
  expect(pressed.equals(before)).toBe(false)
  expect(reset.equals(before)).toBe(true)
})

test('737 已有读回后快速点按 APU GEN，首帧前松手也看得到一次瞬拨',async({page})=>{
  await page.goto('/#/cockpit/737/source')
  await expect(page.getByLabel('737 MAX 8 三维座舱')).toBeVisible({timeout:15000})
  await page.getByRole('button',{name:'配电',exact:true}).click()
  await page.mouse.click(582,482)
  await expect(page.getByRole('status')).toContainText('左 SOURCE OFF · 亮')
  await page.emulateMedia({reducedMotion:'no-preference'})
  const cap=()=>page.screenshot({clip:{x:655,y:575,width:60,height:105}})
  const before=await cap()
  const next=await holdFrames(page)
  await page.mouse.click(685,634)
  await expect(page.getByRole('status')).toContainText('左 APU GEN · ON')
  await next.evaluate(fn=>fn(false))
  await next.evaluate(fn=>fn(false))
  const moving=await cap()
  await next.evaluate(fn=>fn(true))
  expect(moving.equals(before)).toBe(false)
  await expect.poll(async()=>(await cap()).equals(before)).toBe(true)
})
