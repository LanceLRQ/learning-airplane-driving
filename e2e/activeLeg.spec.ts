import { test,expect,type Page } from '@playwright/test'

test.use({viewport:{width:1024,height:768},reducedMotion:'reduce'})
async function setup(page:Page) {
  await page.goto('/#/cockpit')
  const tap=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await tap('航电带练');await tap('恢复航段')
  const left=page.getByRole('group',{name:'左屏操纵'}),right=page.getByRole('group',{name:'右屏操纵'})
  await expect(left.getByRole('button',{name:'FPL'})).toBeEnabled()
  async function hit(steps=0) {
    await tap('找位置')
    const pin=page.locator('.pin')
    await expect(pin).toBeVisible()
    const r=(await pin.boundingBox())!
    const x=r.x+r.width/2,y=r.y+r.height/2
    await page.mouse.move(x,y);await page.mouse.down()
    if (steps) await page.mouse.move(x,y-steps*9,{steps:3})
    await page.mouse.up()
  }
  return {tap,left,right,hit,lesson:page.locator('.ground')}
}

for (const alt of [false,true]) test(alt?'无计划独立练习，夜间右屏取消后无引导':'实点右屏 ACT Leg，放弃再激活，左屏核对新段',async({page})=>{
  const {tap,left,right,hit,lesson}=await setup(page)
  if (alt) {await tap('换组初值');await tap('夜间')}
  const keys=alt?right:left
  await hit();await hit();await hit(-1);await hit(1);await hit()
  await expect(keys).toContainText('Activate?')
  await hit();await hit();await hit();await hit()
  await expect(lesson.locator('.sample b')).toHaveText([alt?'NO LEG':'SIMC → ABC · 9.4 NM','D→ SIMB · 6.3 NM'])
  await hit();await hit()
  await expect(keys).toContainText('Cancel Direct-To NAV')
  await hit()
  if (!alt) {
    await hit()
    await expect(right).toContainText('GPS ABC → MABIX')
    for (let i=0;i<4;i++) await hit()
    await expect(lesson.locator('.sample b').last()).toHaveText('ABC → MABIX · 18.6 NM')
    await hit();await hit(1);await hit()
    await expect(right).toContainText('Activate?')
    await hit()
    await expect(right).toContainText('GPS ABC → MABIX')
    await hit();await hit()
    await expect(right).toContainText('GPS SIMC → ABC')
  }
  await hit()
  await expect(lesson).toContainText('恢复航段完成')
  await tap('重新开始')
  await expect(lesson.locator('.sample')).toHaveCount(0)
  await tap('飞行计划');await tap('恢复航段')
  await expect(lesson).toContainText('SIMC → ABC')
})

test('全景 FPL、无提示键盘菜单、同屏确认放弃及另一屏插入使确认失效',async({page})=>{
  const {tap,left,right,lesson}=await setup(page)
  const l=(name:string)=>left.getByRole('button',{name,exact:true}).press('Enter')
  const r=(name:string)=>right.getByRole('button',{name,exact:true}).press('Enter')
  await tap('关闭提示');await tap('驾驶位')
  await page.getByLabel('C172 三维座舱').click({position:{x:384,y:330}})
  await expect(left).toContainText('SIMC → ABC → MABIX')
  await l('FMS 外圈加');await l('FMS 外圈加');await l('MENU')
  await expect(left).toContainText('Activate Leg')
  await l('ENT');await l('CLR')
  await expect(left).toContainText('GPS SIMC → ABC')
  await l('MENU');await l('ENT')
  await tap('暂停练习');await tap('继续练习')
  await expect(left).toContainText('Activate?')
  await expect(lesson.locator('h2,details,button,.sample')).toHaveCount(0)
  await r('右屏 FPL');await r('FMS PUSH CRSR');await r('右屏 FMS 内圈减');await r('ENT')
  await expect(left).toContainText('另一屏已修改')
  await l('ENT')
  await expect(left).toContainText('GPS SIMA → SIMC')
  await tap('重新开始');await tap('显示提示')
  await expect(lesson).toContainText('SIMC → ABC')
})

test('窄屏离线夜读按段勾选，图鉴指向同一枚 ACT Leg 实物',async({page,context})=>{
  await page.setViewportSize({width:320,height:568})
  await page.goto('/companion/')
  await page.getByRole('button',{name:'夜读'}).click()
  await page.goto('/companion/#g1000')
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await context.setOffline(true);await page.reload()
  const book=page.getByRole('dialog',{name:'G1000 读屏'})
  const tab=(name:string)=>book.getByRole('button',{name,exact:true}).click()
  await tab('恢复航段')
  const parts=book.locator('.g-direct details')
  await expect(parts).toHaveCount(3)
  for (const part of await parts.all()) {
    await part.locator('summary').click()
    await part.getByRole('checkbox').check()
  }
  const note=book.locator('.source-notes')
  await note.locator('summary').click()
  await expect(note).toContainText(/CLR.*MENU/)
  await expect(book.locator('input:checked')).toHaveCount(3)
  expect(await book.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  await tab('飞行计划')
  await expect(book.locator('input:checked')).toHaveCount(0)
  await tab('恢复航段')
  await expect(book.locator('input:checked')).toHaveCount(3)
  await page.goto('/companion/#atlas')
  const atlas=page.getByRole('dialog',{name:'控件图鉴'})
  await atlas.getByRole('searchbox').fill('ACT Leg')
  await atlas.getByRole('button',{name:/激活航段/}).click()
  await expect(atlas.getByRole('article')).toContainText('第 10')
  await expect(atlas.getByRole('article').getByRole('img')).toBeVisible()
})

test('20 NM 分屏活动标签避开相邻文字，终点在停机位时避开飞机',async({page})=>{
  await page.addInitScript(()=>{
    const labels:Record<string,number>={}
    Object.assign(window,{labels})
    const {fillText}=CanvasRenderingContext2D.prototype
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args) {
      if (this.canvas.width===1024 && x===0 && (text==='ACD' || this.fillStyle==='#ff9af4'))
        labels[text]=this.getTransform().f+y
      fillText.call(this,text,x,y,...args)
    }
  })
  const {right}=await setup(page)
  const r=(name:string)=>right.getByRole('button',{name,exact:true}).press('Enter')
  for (const name of ['右屏 FPL','FMS PUSH CRSR','右屏 FMS 外圈加','右屏 FMS 外圈加','ACT Leg','ENT']) await r(name)
  await expect(right).toContainText('GPS ABC → MABIX')
  const read=()=>page.evaluate(()=>(window as Window & {labels?:Record<string,number>}).labels!)
  await expect.poll(async()=>{
    const split=await read()
    return Math.abs(split.MABIX-split.ACD)
  }).toBeGreaterThan(24)
  await r('右屏 FMS 外圈减');await r('右屏 FMS 内圈减');await r('ENT')
  await expect(right).toContainText('GPS SIMC → SIMA')
  await expect.poll(async()=>Math.abs((await read()).SIMA-415)).toBeGreaterThan(35)
})

test('新建计划组的 ACT Leg 灰显，有效终点可从右屏 MENU 进入并放弃确认',async({page})=>{
  const {tap,right}=await setup(page)
  await tap('飞行计划')
  await tap('换组初值')
  const key=(name:string)=>right.getByRole('button',{name,exact:true}).press('Enter')
  for (const name of ['右屏 FPL','FMS PUSH CRSR','右屏 FMS 内圈减','ENT','右屏 FMS 内圈减','右屏 FMS 内圈加','ENT'])
    await key(name)
  await key('右屏 FMS 外圈减')
  await expect(right.getByRole('button',{name:'ACT Leg',exact:true})).toBeDisabled()
  await key('MENU')
  await expect(right).toContainText('Activate Leg')
  await key('ENT')
  await expect(right).toContainText('Activate?')
  await key('CLR')
  await expect(right).toContainText('GPS SIMA → SIMB')
})
