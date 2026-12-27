import { test,expect,type Page } from '@playwright/test'

test.use({viewport:{width:1024,height:768},reducedMotion:'reduce'})
async function setup(page:Page) {
  await page.goto('/#/cockpit')
  const tap=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await tap('航电带练');await tap('程序辨认')
  const left=page.getByRole('group',{name:'左屏操纵'}),right=page.getByRole('group',{name:'右屏操纵'})
  await expect(left.getByRole('button',{name:'PROC'})).toBeEnabled()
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

for (const alt of [false,true]) test(alt?'左屏夜间直接激活':'右屏仅加载，核对原航段后另行激活',async({page})=>{
  const {tap,left,right,hit,lesson}=await setup(page)
  if (alt) {await tap('换组初值');await tap('夜间')}
  const keys=alt?left:right
  await hit();await hit(2)
  await expect(keys).toContainText('Select Departure')
  await hit(-1)
  await expect(keys).toContainText('Select Arrival')
  await hit(-1);await hit();await hit()
  if (alt) await hit(1)
  await hit()
  if (alt) await hit(1)
  await hit();await hit()
  await expect(keys).toContainText('Load?')
  await hit()
  if (alt) await hit(1)
  await hit()
  if (!alt) {
    await expect(keys).toContainText('GPS SIMA → SIMC')
    await hit();await hit();await hit();await hit();await hit()
    await expect(keys).toContainText('Activate Approach')
    await hit()
  }
  await expect(keys).toContainText(alt?'GPS APR ABC':'GPS APR ACD')
  await hit()
  if (!alt) await hit()
  await hit()
  await expect(lesson).toContainText('程序辨认完成')
  await tap('重新开始')
  await expect(lesson.locator('.sample')).toHaveCount(0)
})

test('全景实体 PROC、关闭提示和双屏键盘，旧确认不能覆盖另一屏的计划修改',async({page})=>{
  const {tap,left,right,lesson}=await setup(page)
  const l=(name:string)=>left.getByRole('button',{name,exact:true}).press('Enter')
  const r=(name:string)=>right.getByRole('button',{name,exact:true}).press('Enter')
  await tap('关闭提示');await tap('驾驶位')
  await page.getByLabel('C172 三维座舱').click({position:{x:397,y:330}})
  await expect(left).toContainText('Select Approach')
  for (const name of ['FMS 外圈加','FMS 外圈加','FMS 外圈减','FMS 外圈减','ENT','ENT','ENT','ENT','ENT']) await l(name)
  await expect(left).toContainText('Load?')
  await tap('暂停练习');await tap('继续练习')
  await expect(left).toContainText('Load?')
  await expect(lesson.locator('h2,details,button,.sample')).toHaveCount(0)
  await r('右屏 FPL');await r('FMS PUSH CRSR');await r('右屏 FMS 内圈减');await r('ENT')
  await expect(left).toContainText('另一屏已修改')
  await l('ENT')
  await expect(right).not.toContainText('DEMO')
  await tap('显示提示');await tap('重新开始')
  await r('右屏 PROC')
  await expect(right).toContainText('Select Approach')
  await tap('列表直飞');await tap('程序辨认')
  await expect(right).not.toContainText('Select Approach')
  await expect(lesson).toContainText('打开程序菜单')
})

test('窄屏离线夜读与左右图鉴，按段勾选独立于其他课',async({page,context})=>{
  await page.setViewportSize({width:320,height:568})
  await page.goto('/companion/')
  await page.getByRole('button',{name:'夜读'}).click()
  await page.goto('/companion/#g1000')
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await context.setOffline(true);await page.reload()
  const book=page.getByRole('dialog',{name:'G1000 读屏'})
  const tab=(name:string)=>book.getByRole('button',{name,exact:true}).click()
  await tab('程序辨认')
  const parts=book.locator('.g-direct details')
  await expect(parts).toHaveCount(3)
  for (const part of await parts.all()) {
    await part.locator('summary').click()
    await part.getByRole('checkbox').check()
  }
  expect(await book.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  await tab('恢复航段')
  await expect(book.locator('input:checked')).toHaveCount(0)
  await tab('程序辨认')
  await expect(book.locator('input:checked')).toHaveCount(3)
  await page.goto('/companion/#atlas')
  const atlas=page.getByRole('dialog',{name:'控件图鉴'})
  await atlas.getByRole('searchbox').fill('PROC')
  await expect(atlas.getByRole('button',{name:/飞行程序/})).toHaveCount(2)
  await atlas.getByRole('button',{name:/右屏飞行程序/}).click()
  await expect(atlas.getByRole('article')).toContainText('Activate Approach')
  await expect(atlas.getByRole('article').getByRole('img')).toBeVisible()
})

test('全图和 NRST 切回 PROC、FPL 后都清除旧标题和第二个量程',async({page})=>{
  await page.addInitScript(()=>{
    const {fillText}=CanvasRenderingContext2D.prototype
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args) {
      if (text==='20 NM' && this.canvas.width===1024) Object.assign(window,{mfdTexture:this})
      fillText.call(this,text,x,y,...args)
    }
  })
  const {right}=await setup(page)
  const key=(name:string)=>right.getByRole('button',{name,exact:true}).press('Enter')
  const pixels=()=>page.evaluate(()=>{
    const g=(window as Window & {mfdTexture?:CanvasRenderingContext2D}).mfdTexture!
    const bright=(x:number,y:number,width:number,height:number)=>{
      const {data}=g.getImageData(x,y,width,height)
      let count=0
      for (let i=0;i<data.length;i+=4) if (data[i+1]>165 && data[i+2]>175) count++
      return count
    }
    return [bright(638,72,386,44),bright(638,681,386,39),bright(537,681,101,39)>0]
  })
  await page.waitForFunction(()=>'mfdTexture' in window)
  await key('右屏 PROC')
  await expect.poll(pixels).toEqual([0,0,true])
  for (let i=0;i<6;i++) await key('ENT')
  await expect(right).toContainText('LOADED')
  await expect.poll(pixels).toEqual([0,0,true])
  await key('右屏 FPL');await key('右屏 PROC')
  await expect.poll(pixels).toEqual([0,0,true])
  await key('CLR');await key('右屏 FMS 外圈加')
  await expect(right).toContainText('NRST')
  await key('右屏 PROC')
  await expect.poll(pixels).toEqual([0,0,true])
  await key('CLR');await key('右屏 FPL')
  await expect.poll(pixels).toEqual([0,0,true])
})
