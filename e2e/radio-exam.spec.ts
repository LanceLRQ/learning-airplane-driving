import { initialPanel } from '../src/panelState'
import { expect, test, type Page } from '@playwright/test'

async function open(page:Page) {
  await page.goto('/#/cockpit')
  await expect(page.getByLabel('C172 三维座舱')).toBeVisible({timeout:15000})
  const tap=(name:string)=>page.getByRole('button',{name,exact:true}).click({timeout:4000})
  const exam=page.locator('.ground-exam')
  const start=async(name:string,b=false)=>{
    await tap('无线电考核')
    await tap(name)
    if (b) await tap('B 组')
    await tap('开始无线电考核')
    await expect(exam).toHaveAccessibleName('无线电考核')
  }
  const submit=async()=>{
    await tap('提交考核')
    await tap('确认交卷')
    await expect(exam).toHaveAccessibleName('无线电复盘')
  }
  return {tap,exam,start,submit}
}

test('主屏实体软键逐步录入、纠错、暂停、识别并读回，重播和重开',async({page})=>{
  await page.setViewportSize({width:1024,height:768})
  const {tap}=await open(page)
  await tap('无线电带练')
  await tap('XPDR 应答机')
  const ground=page.locator('.ground')
  async function hit(mark:string) {
    await tap('找位置')
    const pin=page.locator('.pin')
    await expect(pin).toBeVisible()
    await expect(pin).toHaveText(mark)
    const box=(await pin.boundingBox())!
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
  }
  await expect(page.getByRole('button',{name:'Ident',exact:true})).toBeDisabled()
  await hit('XPDR')
  await hit('Code')
  await hit('0')
  await tap('3')
  await hit('BKSP')
  for (const d of '421') await hit(d)
  await tap('暂停练习')
  await tap('继续练习')
  await expect(ground).toContainText('等待 0421 生效')
  await expect(ground).toContainText('找到 XPDR',{timeout:8000})
  for (const label of ['XPDR','ALT','Ident','XPDR']) await hit(label)
  await expect(ground).toContainText('应答机核对完成')
  await tap('操作回放')
  await tap('停止回放')
  await tap('重新开始')
  await expect(ground).toContainText('找到 XPDR')
})

test('通信键盘操作，错误交卷、补练和复考，记录隔离',async({page})=>{
  await page.setViewportSize({width:1280,height:720})
  const {tap,exam,start,submit}=await open(page)
  await start('通信')
  await expect(exam).not.toContainText('找位置')
  await exam.locator('summary').click()
  await exam.getByRole('button',{name:'左座 PTT'}).press('Space')
  await expect(exam).toContainText('已松开')
  await submit()
  await expect(exam).toContainText('未通过')
  await tap('补练监听与发话')
  await tap('返回原题重考')
  await exam.locator('summary').click()
  for (const key of ['COM PUSH 1–2','COM 外圈加','COM 内圈加','COM ↔','COM 2'])
    await exam.getByRole('button',{name:key,exact:true}).press('Enter')
  await exam.getByRole('button',{name:'左座 PTT'}).press('Space')
  await submit()
  await expect(exam.locator('.summary span')).toHaveText('通过')
  await tap('自由练习')
  await page.reload()
  await tap('学习记录')
  await expect(page.getByRole('dialog')).toContainText('无线电考核 · 2 次交卷 · 1 次通过')
  page.once('dialog',d=>d.accept())
  await tap('清除无线电考核记录')
  await expect(page.getByRole('dialog')).toContainText('无线电考核 · 0 次交卷')
})

test('导航两组必须选现用行再判断，退考、取消和改答',async({page})=>{
  await page.setViewportSize({width:2000,height:1018})
  const {tap,exam,start,submit}=await open(page)
  const canvas=page.getByLabel('C172 三维座舱')
  await start('导航')
  await tap('退出考核')
  await tap('取消')
  await expect(page.locator('.pin,.ground,.notice,.jump')).toHaveCount(0)
  for (const b of [false,true]) {
    if (b) {
      await tap('重考或换题')
      await tap('B 组')
      await tap('开始无线电考核')
    }
    await exam.locator('summary').click()
    await expect(exam).not.toContainText('无信号')
    if (b) await tap('NAV PUSH 1–2')
    for (const key of [b?'NAV 内圈减':'NAV 内圈加','NAV ↔',b?'NAV 2':'NAV 1','NAV VOL/ID']) await tap(key)
    await canvas.click({position:{x:615,y:b?216:193}})
    await expect(exam.locator('.sample strong')).toHaveText(b?'112.20':'112.25')
    await tap('LAB')
    await tap(b?'无台标':'EDU')
    await submit()
    await expect(exam.locator('.summary span')).toHaveText('通过')
    await expect(page.locator('.broadcast')).toHaveCount(0)
  }
})

test('应答机 B 组有效码与编辑码分离，键盘录码，主屏读回应答',async({page})=>{
  await page.setViewportSize({width:2000,height:1018})
  const {tap,exam,start,submit}=await open(page)
  await start('应答机',true)
  await exam.locator('summary').click()
  const read=()=>page.getByLabel('C172 三维座舱').click({position:{x:1060,y:661}})
  for (const name of ['XPDR','ON','Code']) await exam.getByRole('button',{name,exact:true}).press('Enter')
  const status=exam.locator('.xpdr output')
  for (const key of ['8','9','3','6','2','Backspace','1']) await page.keyboard.press(key)
  await expect(status).toContainText('4520 ON · Code 361_')
  await page.keyboard.press('4')
  await expect(status).toHaveText('XPDR 3614 ON')
  await expect(exam.getByRole('button',{name:'ON',exact:true})).toBeVisible()
  await expect(exam.locator('.sample')).toHaveCount(0)
  await read()
  await expect(exam.locator('.sample strong')).toHaveText('3614 ON')
  await submit()
  await expect(exam.locator('.summary span')).toHaveText('通过')
})

test('课程中心进入，无线电拒存与旧档共存，损坏保留原文，可单独清除',async({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('/#/courses')
  const key='learning-airplane-driving:c172-radio:v1'
  const old='learning-airplane-driving:c172-g1000:v1'
  const checkpoint=initialPanel('cold')
  checkpoint.controls.COM=123875
  checkpoint.nav.active2=11225
  const point={p:checkpoint,checks:{tested:false,primed:false,startReady:false}}
  const data=JSON.stringify({completed:1,current:2,starts:{2:point},attempts:[{date:1,duration:42,passed:true,mistakes:[]}],
    total:1,passed:1,night:true,sound:false},(name,value)=>name==='xpdr'?undefined:value)
  await page.evaluate(({key,old,data})=>{localStorage.setItem(key,'bad');localStorage.setItem(old,data)},{key,old,data})
  await page.reload()
  const tap=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await tap('无线电考核')
  await tap('开始无线电考核')
  await expect(page.getByRole('button',{name:'夜间'})).toHaveAttribute('aria-pressed','true')
  const submit=async()=>{
    await tap('提交考核')
    await tap('确认交卷')
  }
  await submit()
  await expect(page.locator('.ground-exam')).toContainText('无线电考核记录损坏')
  expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe('bad')
  await tap('学习记录')
  await expect(page.getByRole('dialog')).toContainText('1 次考核 · 1 次通过')
  page.once('dialog',d=>d.accept())
  await tap('清除无线电考核记录')
  await tap('关闭')
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('拒存')}})
  await tap('重考或换题')
  await tap('开始无线电考核')
  await submit()
  await expect(page.locator('.ground-exam')).toContainText('本机保存失败')
  expect(await page.evaluate(old=>localStorage.getItem(old),old)).toBe(data)
})

test('常用桌面尺寸下题目、主屏与操作栏可见',async({page})=>{
  const {tap,start,exam}=await open(page)
  await start('应答机')
  await exam.locator('summary').click()
  await tap('XPDR')
  await tap('Code')
  for (const [width,height] of [[1024,768],[1280,720],[1440,900],[2000,1018]]) {
    await page.setViewportSize({width,height})
    await expect(page.getByRole('button',{name:'提交考核'})).toBeInViewport({ratio:1})
    const bar=page.locator('header')
    expect(await bar.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
    expect(await exam.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  }
})

test('通信考核区分主动松手、失焦、指针取消与丢失捕获',async({page})=>{
  await page.setViewportSize({width:1280,height:720})
  const {tap,exam,start,submit}=await open(page)
  await start('通信')
  await exam.locator('summary').click()
  for (const key of ['COM PUSH 1–2','COM 外圈加','COM 内圈加','COM ↔','COM 2']) await tap(key)
  const left=exam.getByRole('button',{name:'左座 PTT'}),right=exam.getByRole('button',{name:'右座 PTT'})
  const feedback=exam.locator('p[role=status]')
  await left.focus()
  await page.keyboard.down('Space')
  await expect(feedback).toContainText('发话中')
  await page.keyboard.press('Tab')
  await page.keyboard.up('Space')
  expect.soft(await feedback.innerText()).not.toContain('已松开')
  const canvas=page.getByLabel('C172 三维座舱')
  for (const [button,target,event] of [[left,left,'pointercancel'],[right,right,'lostpointercapture'],
    [left,canvas,'pointercancel'],[right,canvas,'pointercancel']] as const) {
    if (target===canvas) {
      if (button===left) await tap('驾驶位')
      else { await tap('更多视角'); await tap('副驾驶位') }
      const box=(await canvas.boundingBox())!
      await page.mouse.move(box.x+(button===left?483:734),box.y+(button===left?447:476))
    } else await button.hover()
    await page.mouse.down()
    await expect(button).toHaveAttribute('aria-pressed','true')
    await target.dispatchEvent(event,{pointerId:1,pointerType:'mouse',button:0,bubbles:true})
    await expect(button).toHaveAttribute('aria-pressed','false')
    await page.mouse.up()
    expect.soft(await feedback.innerText()).not.toContain('已松开')
  }
  await submit()
  await expect.soft(exam.locator('.summary span')).toHaveText('未通过')
  await tap('重考或换题')
  await tap('开始无线电考核')
  await exam.locator('summary').click()
  for (const key of ['COM PUSH 1–2','COM 外圈加','COM 内圈加','COM ↔','COM 2','右座 PTT']) await tap(key)
  await submit()
  await expect(exam.locator('.summary span')).toHaveText('通过')
})

test('两组台标补练均可直接按指定 NAV 监听、VOL/ID 后读回',async({page})=>{
  await page.setViewportSize({width:2000,height:1018})
  const {tap,exam,start,submit}=await open(page)
  await start('导航')
  for (const b of [false,true]) {
    if (b) {
      await tap('重考或换题')
      await tap('B 组')
      await tap('开始无线电考核')
    }
    await submit()
    await tap('补练台标识别')
    await exam.locator('summary').click()
    await tap(b?'NAV 2':'NAV 1')
    await tap('NAV VOL/ID')
    await page.getByLabel('C172 三维座舱').click({position:{x:615,y:b?216:193}})
    await tap(b?'无台标':'EDU')
    await expect(exam).toContainText('补练完成')
    await tap('返回原题重考')
    await expect(exam).toContainText(b?'导航 · B 组':'导航 · A 组')
    await expect(exam).not.toContainText('补练完成')
    if (!b) await submit()
  }
})

test('通信 B 卷照搬 MIC 1 可见实错，复盘、补练和重考都保留 COM2 发话',async({page})=>{
  const {tap,exam,start,submit}=await open(page)
  await start('通信',true)
  const tune=async()=>{
    await exam.locator('summary').click()
    for(const key of ['COM 外圈减','COM 内圈减','COM ↔','COM 1']) await tap(key)
  }
  await tune()
  await tap('MIC 1')
  await tap('左座 PTT')
  await expect(exam).toContainText('COM1 TX')
  await submit()
  await expect(exam).toContainText('指定 COM2 发话，当前 MIC 1')
  await expect(exam.locator('.primary')).toHaveText('补练监听与发话')
  await tap('带到游戏练')
  const guide=page.getByRole('dialog',{name:'带到游戏练'}).getByRole('link')
  await expect(guide).toHaveAttribute('href','/companion/#workshop/radio-b/step/3')
  await page.keyboard.press('Escape')
  await tap('看工作原理')
  const principle=exam.getByRole('region',{name:'工作原理'})
  await expect(principle).toContainText('COM1 现用')
  await expect(principle).not.toContainText('选回 MIC 1')
  await tap('补练监听与发话')
  await exam.locator('summary').click()
  await tap('COM 1')
  await tap('左座 PTT')
  await expect(exam).toContainText('补练完成')
  await tap('返回原题重考')
  await tune()
  await tap('右座 PTT')
  await expect(exam).toContainText(/COM2 TX.*已松开/)
  await submit()
  await expect(exam.locator('.summary span')).toHaveText('通过')
  await expect(exam).toContainText('COM1 120.825 · COM2 123.450 · MIC 2')
  await expect(exam.locator('.primary')).toHaveText('带到游戏练')
  await tap('看工作原理')
  await expect(principle).toContainText('MIC 2 保留 COM2 发话')
  await tap('带到游戏练')
  await expect(guide).toHaveAttribute('href','/companion/#workshop/radio-b')
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-airplane-driving:c172-radio:v1')!))
  expect(log.attempts).toEqual([
    expect.objectContaining({paper:'comB',mistakes:[],passed:true}),
    expect.objectContaining({paper:'comB',mistakes:['监听与发话'],passed:false})])
})
