import { expect, test, type Page } from '@playwright/test'

async function open(page:Page,aircraft:'a320'|'737') {
  const path='/#/cockpit/'+aircraft
  await page.goto(path+'/learn/engines/'+(aircraft==='737'?'right':'air'))
  const canvas=page.getByLabel(aircraft==='737'?'737 MAX 8 三维座舱':'A320neo 三维座舱')
  await expect(canvas).toBeVisible({timeout:15000})
  const saved=()=>page.evaluate(()=>({...localStorage}))
  const before=await saved()
  await page.goto(path+'/contrast/a')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const click=(name:string)=>button(name).click()
  const point=async(name:string)=>{
    await expect(canvas).toBeVisible({timeout:15000})
    await click('定位 '+name)
    await expect(canvas).toBeFocused()
    await page.keyboard.press('Enter')
  }
  const status=page.getByRole('status')
  const done=page.getByRole('heading',{name:'已确认带转'})
  await expect(page.getByRole('heading',{name:'初查 · 只读'})).toBeVisible()
  return {canvas,point,click,status,done,async finish(){
    await click('回看本轮起点')
    await expect(page.getByRole('heading',{name:'本轮起点 · 只读'})).toBeVisible()
    const original=aircraft==='737'?'0.0 · 无启动活门提示':'0.0% · FF 0'
    await expect(page.locator('aside')).toContainText(original)
    await point(aircraft==='737'?'ENGINE START 2':'ENG 2 MASTER')
    await expect(page.locator('aside')).toContainText(original)
    await click('返回本轮结果')
    await expect(done).toBeVisible()
    await expect(page.locator('aside')).toContainText(aircraft==='737'?'10.3 · START VALVE OPEN':'12.0% · FF 0')
    await click('重新开始')
    await expect(page.getByRole('heading',{name:'初查 · 只读'})).toBeVisible()
    expect(await saved()).toEqual(before)
    await page.getByRole('link',{name:'哪里卡住了'}).click()
    await expect(page).toHaveURL(/#\/courses\/integrated$/)
  }}
}

test('空客对照从上屏备忘、下屏引气与右发读数判断，必须重读，恢复供气不会自动重试',async({page})=>{
  const {canvas,point,click,status,done,finish}=await open(page,'a320')
  for(const gas of [false,true]) {
    if(gas) {
      await click('换组对照')
      await expect(page).toHaveURL(/#\/cockpit\/a320\/contrast\/b$/)
      await page.reload()
    }
    await point('E/WD · 备忘')
    await point('SD · BLEED')
    await point('ENG 2 MASTER')
    await click('E/WD')
    await canvas.press('Enter')
    await expect(page.getByRole('heading',{name:'缺少哪项条件？'})).toHaveCount(0)
    await point('E/WD · 右发 N2')
    await expect(page.locator('aside')).toContainText('0.0% · FF 0')
    const choices=['缺少 APU 引气','右发尚未请求']
    await click(choices[gas?0:1])
    await expect(status).toContainText('再核对')
    await click(choices[gas?1:0])
    if(!gas) {
      await point('APU BLEED')
      await expect(status).toContainText('APU BLEED · ON')
      await point('ENG 2 MASTER')
      await expect(status).toContainText('ENG 2 MASTER · OFF')
    }
    await point('ENG 2 MASTER')
    await expect(page.getByRole('heading',{name:'复读 · 只读'})).toBeVisible()
    await point('E/WD · 右发 N2')
    await expect(page.locator('aside')).toContainText('12.0% · FF 0')
    await expect(done).toHaveCount(0)
    await point('SD · BLEED')
    await expect(done).toBeVisible()
    await expect(page.locator('aside')).toContainText('35 PSI')
  }
  await finish()
})

test('波音对照先查双针、两个选择器和 2 号 N2，分组恢复并核实启动活门与预转',async({page})=>{
  await page.setViewportSize({width:1280,height:800})
  const {canvas,point,click,status,done,finish}=await open(page,'737')
  for(const gas of [false,true]) {
    if(gas) {
      await click('换组对照')
      await expect(page.getByText('B 组 · 课后补练')).toBeVisible()
    }
    await point('DUCT PRESS')
    await expect(page.locator('aside')).toContainText(gas?'L 38 / R 34 PSI':'L 38 / R 0 PSI')
    await point('ENGINE START 2')
    await point('2 号 N2')
    await expect(page.getByRole('heading',{name:'缺少哪项条件？'})).toHaveCount(0)
    await point('ENGINE START 1')
    const choices=['右管无压','2 号未选 GRD']
    await click(choices[gas?0:1])
    await expect(status).toContainText('再核对')
    await click(choices[gas?1:0])
    if(gas) {
      await click('定位 ENGINE START 2')
      const box=(await page.locator('canvas').boundingBox())!
      const x=box.x+box.width/2,y=box.y+box.height/2
      await page.mouse.move(x,y)
      await page.mouse.down()
      await page.mouse.move(x,y+40,{steps:4})
      await page.mouse.up()
    } else await point('ISOLATION VALVE')
    await point('DUCT PRESS')
    await expect(done).toHaveCount(0)
    if(gas) {
      await click('机长内屏')
      // 948 × 682 画布上两列 N2 数字，1 号不能代替右发读数。
      await canvas.click({position:{x:552,y:346}})
      await expect(status).toContainText('请点读列出的实物或对应的 N2 数字')
      await expect(done).toHaveCount(0)
      await canvas.click({position:{x:712,y:346}})
    } else await point('2 号 N2')
    await expect(done).toBeVisible()
    await expect(page.locator('aside')).toContainText('10.3 · START VALVE OPEN')
    await expect(page.locator('aside')).toContainText('MOTORING')
  }
  await finish()
})
