import { test, expect, type Page } from '@playwright/test'

test.use({viewport:{width:1024,height:768},reducedMotion:'reduce'})
async function setup(page:Page) {
  await page.goto('/#/cockpit')
  const tap=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await tap('航电带练')
  await tap('飞行计划')
  const left=page.getByRole('group',{name:'左屏操纵'})
  const right=page.getByRole('group',{name:'右屏操纵'})
  await expect(left.getByRole('button',{name:'FPL'})).toBeEnabled()
  const hit=async(steps=0)=>{
    await tap('找位置')
    const pin=page.locator('.pin')
    await expect(pin).toBeVisible()
    const r=(await pin.boundingBox())!
    const x=r.x+r.width/2,y=r.y+r.height/2
    await page.mouse.move(x,y)
    await page.mouse.down()
    if (steps) await page.mouse.move(x,y-9*steps,{steps:3})
    await page.mouse.up()
  }
  return {hit,tap,left,right,lesson:page.locator('.ground')}
}

for (const alt of [false,true]) test(alt?'右屏从空计划建两点，插入 ABC 并试删':'左屏已有两点，插入 SILON 并试删',async({page})=>{
  const {tap,hit,left,right,lesson}=await setup(page)
  if (alt) {
    await tap('换组初值');await tap('夜间');await tap('关闭提示')
    await expect(lesson).toContainText('从空计划建立 SIMA → SIMB')
    await tap('显示提示')
  }
  const keys=alt?right:left
  const via=alt?'ABC':'SILON',end=alt?'SIMB':'SIMC'
  await hit()
  if (alt) {
    await expect(keys).toContainText('CRSR OFF')
    await hit()
    await hit(-1);await hit()
    await expect(keys).toContainText('SIMA')
    await hit(-1);await hit(1);await hit()
  }
  await expect(keys).toContainText('SIMA → '+end)
  await hit(alt?-1:1)
  await expect(keys).toContainText('插入位置 · '+end)
  await hit(-1);await hit(alt?3:6)
  await expect(keys).toContainText('WPT · '+via)
  await hit()
  await expect(keys).toContainText('SIMA → '+via+' → '+end)
  for (let i=1;i<=4;i++) {
    await hit()
    await expect(lesson.locator('.sample')).toHaveCount(i)
  }
  await expect(lesson.locator('.sample b')).toHaveText(['SIMA',via,end,'SIMA → '+via+' · '+(alt?'9.4':'4.6')+' NM'])
  await hit(-1);await hit()
  await expect(keys).toContainText('Remove '+via+'?')
  await hit()
  await expect(keys).toContainText('SIMA → '+via+' → '+end)
  await hit();await hit()
  await expect(lesson).toContainText('飞行计划完成')
  await expect(keys).toContainText('SIMA → '+end)
  await tap('重新开始')
  await expect(lesson.locator('.sample')).toHaveCount(0)
  await expect(lesson).toContainText('打开飞行计划')
})

test('双屏 CRSR 行数计入一条追加行，随增删和加载进近更新',async({page})=>{
  await page.addInitScript(()=>{
    const {fillText}=CanvasRenderingContext2D.prototype
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args) {
      if (this.canvas.width===1024 && /^CRSR\s+\d/.test(text)) Object.assign(window,{row:text.replace(/\s/g,'')})
      fillText.call(this,text,x,y,...args)
    }
  })
  const {tap,left,right}=await setup(page)
  const row=(label:string)=>expect.poll(()=>page.evaluate(()=>(window as Window & {row?:string}).row)).toBe('CRSR'+label)
  for (const keys of [left,right]) {
    const prefix=keys===left?'':'右屏 '
    const press=(name:string)=>keys.getByRole('button',{name,exact:true}).press('Enter')
    const cursor=async()=>{if (keys===right) await press('FMS PUSH CRSR')}
    await press(prefix+'FPL');await cursor();await row('1/3')
    await tap('换组初值')
    await press(prefix+'FPL');await cursor();await row('1/1')
    await press(prefix+'FMS 内圈减');await press('ENT');await row('2/2')
    await press(prefix+'FMS 外圈减');await press('CLR');await press('ENT');await row('1/1')
    await press(prefix+'FPL');await press(prefix+'PROC')
    for (let i=0;i<6;i++) await press('ENT')
    await cursor();await row('1/4')
    await tap('换组初值')
  }
})

test('双屏键盘独立，提示、暂停不写入，确认过期删除只回到新计划',async({page})=>{
  const {tap,left,right,lesson}=await setup(page)
  const l=(name:string)=>left.getByRole('button',{name,exact:true}).press('Enter')
  const r=(name:string)=>right.getByRole('button',{name,exact:true}).press('Enter')
  await l('FPL');await l('FMS 外圈加');await l('CLR')
  await r('右屏 FPL');await r('FMS PUSH CRSR');await r('右屏 FMS 内圈减')
  await tap('关闭提示')
  await expect(lesson.locator('h2,button,details')).toHaveCount(0)
  await tap('暂停练习');await tap('继续练习')
  await expect(left).toContainText('Remove SIMC?')
  await expect(right).toContainText('WPT · SIMA')
  await r('右屏 FMS 内圈加');await r('ENT')
  await expect(left).toContainText('另一屏已修改')
  await l('ENT')
  for (const screen of [left,right]) await expect(screen).toContainText('SIMB → SIMA → SIMC')
  await tap('显示提示')
  await expect(lesson).toContainText('选中 SIMB')
  await l('FMS 外圈减');await l('FMS 外圈减');await l('CLR');await l('ENT')
  await expect(right).toContainText('SIMA → SIMC')
})

test('全景可点实体 FPL，按键落在左屏 D→ 与 CLR 之间',async({page})=>{
  const {tap,left}=await setup(page)
  await tap('关闭提示');await tap('驾驶位')
  await page.getByLabel('C172 三维座舱').click({position:{x:384,y:330}})
  await expect(left).toContainText('SIMA → SIMC')
})

test('离线夜读飞行计划，分段勾选与其它课独立，图鉴双屏可查',async({page,context})=>{
  await page.setViewportSize({width:320,height:568})
  await page.goto('/companion/')
  await page.getByRole('button',{name:'夜读'}).click()
  await page.goto('/companion/#g1000')
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await context.setOffline(true);await page.reload()
  const book=page.getByRole('dialog',{name:'G1000 读屏'})
  const tab=(name:string)=>book.getByRole('button',{name,exact:true}).click()
  await tab('飞行计划')
  await expect(book.locator('.g-direct details')).toHaveCount(3)
  for (const part of await book.locator('.g-direct details').all()) {
    await part.locator('summary').click()
    await part.getByRole('checkbox').check()
  }
  expect(await book.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  await tab('输入航点')
  await expect(book.locator('input:checked')).toHaveCount(0)
  await tab('飞行计划')
  await expect(book.locator('input:checked')).toHaveCount(3)
  await page.goto('/companion/#atlas')
  const atlas=page.getByRole('dialog',{name:'控件图鉴'})
  await atlas.getByRole('searchbox').fill('FPL')
  await atlas.getByRole('button',{name:/右屏飞行计划/}).click()
  await expect(atlas.getByRole('article')).toContainText('插入位置')
  await expect(atlas.getByRole('article').getByRole('img')).toBeVisible()
})

test('关提示后只用键盘，逐行读回后收起 FPL 仍能取样左屏活动段',async({page})=>{
  const {tap,left,lesson}=await setup(page)
  await tap('关闭提示')
  const press=(name:string)=>left.getByRole('button',{name,exact:true}).press('Enter')
  await press('FPL');await press('FMS 外圈加');await press('FMS 内圈减')
  for (let i=0;i<6;i++) await press('FMS 内圈加')
  await press('ENT')
  const view=page.getByLabel('左座视区')
  for (const [x,y] of [[19,-11],[0,4],[0,4],[-24,-22]]) {
    if (x===-24) await press('FPL')
    for (const [delta,negative,positive] of [[x,'Left','Right'],[y,'Up','Down']] as const) {
      const key='Arrow'+(delta<0?negative:positive)
      for (let i=0;i<Math.floor(Math.abs(delta)/10);i++) await view.press(key)
      for (let i=0;i<Math.abs(delta)%10;i++) await view.press('Shift+'+key)
    }
    await view.press('Enter')
  }
  await expect(lesson.locator('.sample,h2,button')).toHaveCount(0)
  for (const name of ['FPL','FMS 外圈加','CLR','CLR','CLR','ENT']) await press(name)
  await expect(lesson).toContainText('飞行计划完成')
})

test('左侧显示过期通知，找位置仍能读回右侧列表和左屏顶栏',async({page})=>{
  const {tap,hit,left,right,lesson}=await setup(page)
  const l=(name:string)=>left.getByRole('button',{name,exact:true}).press('Enter')
  const r=(name:string)=>right.getByRole('button',{name,exact:true}).press('Enter')
  await tap('换组初值')
  for (const name of ['右屏 FPL','FMS PUSH CRSR','右屏 FMS 内圈减','ENT','右屏 FMS 内圈减','右屏 FMS 内圈加','ENT']) await r(name)
  await l('FPL');await l('FMS 内圈加')
  await r('右屏 FMS 外圈减');await r('右屏 FMS 内圈减')
  for (let i=0;i<3;i++) await r('右屏 FMS 内圈加')
  await r('ENT')
  await expect(left).toContainText('另一屏已修改')
  for (let i=0;i<4;i++) await hit()
  await expect(lesson.locator('.sample b')).toHaveText(['SIMA','ABC','SIMB','SIMA → ABC · 9.4 NM'])
  await l('ENT');await l('FPL')
  for (const name of ['右屏 FMS 外圈减','CLR','CLR','CLR','ENT']) await r(name)
  await expect(lesson).toContainText('飞行计划完成')
})
