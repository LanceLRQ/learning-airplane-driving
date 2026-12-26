import { test, expect, type Page } from '@playwright/test'

test.use({viewport:{width:1024,height:768},reducedMotion:'reduce'})
async function setup(page:Page) {
  await page.goto('/#/cockpit')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const tap=(name:string)=>button(name).click()
  await tap('航电带练')
  await tap('输入航点')
  const left=page.getByRole('group',{name:'左屏操纵'})
  const right=page.getByRole('group',{name:'右屏操纵'})
  await expect(left.getByRole('button',{name:'D→'})).toBeEnabled()
  const drag=async(x:number,y:number,steps:number)=>{
    await page.mouse.move(x,y)
    await page.mouse.down()
    if (steps) await page.mouse.move(x,y-9*steps,{steps:3})
    await page.mouse.up()
  }
  const hit=async(steps=0)=>{
    await tap('找位置')
    const pin=page.locator('.pin')
    await expect(pin).toBeVisible()
    const r=(await pin.boundingBox())!
    await drag(r.x+r.width/2,r.y+r.height/2,steps)
  }
  return {hit,drag,tap,left,right,lesson:page.locator('.ground')}
}

for (const alt of [false,true]) test('靠近实物完成'+(alt?'城市 ADA 核对同名地点':'标识 ABD 改回 ABC')+'和双屏取样',async({page})=>{
  const {hit,tap,left,right,lesson}=await setup(page)
  if (alt) await tap('换组初值')
  const keys=alt?right:left
  await expect(lesson).toContainText(alt?'SIMC':'SIMB')
  await hit()
  if (alt) {
    await hit(2)
    await expect(keys).toContainText('CITY')
  }
  await hit(1);await hit(1);await hit(alt?4:2);await hit(1);await hit(alt?1:4)
  await expect(keys).toContainText(alt?'ABC · WEST':'NO MATCH')
  await hit(alt?1:-1)
  await expect(keys).toContainText(alt?'ACD · EAST':'ABC · WEST')
  await hit()
  await expect(keys).toContainText('Activate?')
  await hit()
  await expect(lesson).toContainText('读回左屏目标')
  await hit();await hit()
  await expect(lesson).toContainText('输入航点完成')
  await expect(lesson.locator('.sample')).toHaveCount(2)
  await tap('重新开始')
  await expect(lesson.locator('.sample')).toHaveCount(0)
  await expect(lesson).toContainText(alt?'SIMC':'SIMB')
})

test('双屏键盘输入、候选、光标、切换提示与暂停，保留各自草稿',async({page})=>{
  const {tap,left,right,lesson}=await setup(page)
  const key=(name:string)=>left.getByRole('button',{name,exact:true}).press('Enter')
  await key('D→');await key('FMS 内圈减')
  await expect(left).toContainText('WPT')
  await key('CLR');await key('FMS 内圈加');await key('FMS PUSH CRSR')
  await key('FMS 外圈加');await key('ENT')
  await expect(left).toContainText('CRSR OFF')
  await tap('关闭提示')
  await expect(lesson.locator('h2,button,details')).toHaveCount(0)
  await tap('暂停练习');await tap('继续练习')
  await right.getByRole('button',{name:'右屏 D→'}).press('Enter')
  await right.getByRole('button',{name:'右屏 FMS 内圈加'}).press('Enter')
  await expect(right).toContainText('A 第 1 位')
  await key('FMS PUSH CRSR')
  for (const count of [2,3]) {
    await key('FMS 外圈加')
    for (let i=0;i<count;i++) await key('FMS 内圈加')
  }
  await key('ENT');await key('ENT')
  await expect(right).toContainText('A 第 1 位')
  await tap('显示提示')
  await expect(lesson).toContainText('退出直飞窗口')
  await right.getByRole('button',{name:'CLR',exact:true}).press('Enter')
  await expect(lesson).toContainText('读回左屏目标')
})

test('双屏直飞状态随开窗、长短按 CLR 和失电更新',async({page})=>{
  const {tap,left,right,lesson}=await setup(page)
  const pair=lesson.locator('.ground-pair span')
  const r=(name:string)=>right.getByRole('button',{name,exact:true}).press('Enter')
  await r('右屏 FMS 外圈加');await r('FMS PUSH CRSR');await r('右屏 D→')
  await left.getByRole('button',{name:'D→'}).press('Enter')
  await expect(pair).toHaveText(['PFD · D→','MFD · D→'])
  await r('CLR')
  await expect(pair).toHaveText(['PFD · D→','MFD · NRST'])
  await r('右屏 D→');await r('右屏长按 CLR')
  await expect(pair).toHaveText(['PFD · D→','MFD · 地图'])
  await r('右屏 D→')
  await page.getByLabel('控件分区').selectOption({label:'供电与航电'})
  await tap('BAT')
  await expect(pair).toHaveText(['PFD · 无电','MFD · 无电'])
})

test('输入窗底栏只在可确认时提示 ENT，当前位置可插入计划但不能直飞',async({page})=>{
  await page.addInitScript(()=>{
    const {fillText}=CanvasRenderingContext2D.prototype
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args) {
      if (this.canvas.width===1024 && x===738 && y===562) Object.assign(window,{hint:text})
      fillText.call(this,text,x,y,...args)
    }
  })
  const {left,right}=await setup(page)
  const hint=(enabled:boolean)=>expect.poll(()=>page.evaluate(()=>{
    const text=(window as Window & {hint?:string}).hint
    return text && /ENT\s+Select/.test(text)
  })).toBe(enabled)
  for (const keys of [left,right]) {
    const prefix=keys===left?'':'右屏 '
    const press=(name:string)=>keys.getByRole('button',{name,exact:true}).press('Enter')
    const turn=(ring:string)=>press(prefix+'FMS '+ring)
    const enter=async(text:string)=>{
      for (const [i,letter] of [...text].entries()) {
        if (i) await turn('外圈加')
        for (let n=0;n<letter.charCodeAt(0)-64;n++) await turn('内圈加')
      }
    }
    await press(prefix+'D→')
    await hint(true)
    await enter('ABD');await hint(false)
    await turn('内圈减');await hint(true)
    await press('FMS PUSH CRSR');await hint(false)
    await press('FMS PUSH CRSR');await hint(true)
    await press('CLR');await press(prefix+'D→');await turn('内圈减');await press('ENT')
    await hint(false)
    await press('ENT');await expect(keys).toContainText('Present Position')
    await press('MENU');await hint(true);await press('CLR')
    await press(prefix+'FPL')
    if (keys===right) await press('FMS PUSH CRSR')
    await turn('内圈加');await hint(false)
    await enter('SIMA');await hint(true)
    await press('FMS PUSH CRSR');await hint(false)
    await press('FMS PUSH CRSR');await hint(true)
    await press('ENT')
    await expect(keys).toContainText(keys===left?'FPL · SIMA':'FPL · SIMA → SIMA')
    await press(prefix+'FPL')
  }
})

test('夜间驾驶位全景可点左屏内外圈，核对光标与误转恢复',async({page})=>{
  const {tap,drag,left}=await setup(page)
  await tap('关闭提示');await tap('夜间');await tap('驾驶位')
  const canvas=page.getByLabel('C172 三维座舱')
  const box=(await canvas.boundingBox())!
  await canvas.click({position:{x:384,y:320}})
  await drag(box.x+392,box.y+363,1)
  await expect(left).toContainText('A 第 1 位')
  await drag(box.x+385,box.y+363,1)
  await expect(left).toContainText('A_ 第 2 位')
  await drag(box.x+392,box.y+363,3)
  await expect(left).toContainText('AC 第 2 位')
  await drag(box.x+392,box.y+363,-1)
  await expect(left).toContainText('AB 第 2 位')
  await drag(box.x+392,box.y+363,0)
  await expect(left).toContainText('CRSR OFF')
})

test('320 宽夜读离线按段核对，切换相邻主题不串勾选',async({page,context})=>{
  await page.setViewportSize({width:320,height:568})
  await page.goto('/companion/')
  await page.getByRole('button',{name:'夜读'}).click()
  await page.goto('/companion/#g1000')
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await context.setOffline(true)
  await page.reload()
  const book=page.getByRole('dialog',{name:'G1000 读屏'})
  await book.getByRole('button',{name:'输入航点'}).click()
  await expect(book.locator('.g-direct details')).toHaveCount(3)
  for (const part of await book.locator('.g-direct details').all()) {
    await part.locator('summary').click()
    await part.getByRole('checkbox').check()
  }
  await expect(book.getByText(/ACD 在东南/)).toBeVisible()
  expect(await book.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  await book.getByRole('button',{name:'列表直飞'}).click()
  await expect(book.locator('input:checked')).toHaveCount(0)
  await book.getByRole('button',{name:'输入航点'}).click()
  await expect(book.locator('input:checked')).toHaveCount(3)
  await page.goto('/companion/#atlas')
  const atlas=page.getByRole('dialog',{name:'控件图鉴'})
  await atlas.getByRole('searchbox').fill('输入航点')
  await atlas.getByRole('button',{name:/右屏飞行管理旋钮/}).click()
  await expect(atlas.getByRole('article')).toContainText('同名城市')
  await expect(atlas.getByRole('article').getByRole('img')).toBeVisible()
})
