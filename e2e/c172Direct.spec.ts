import { expect, test, type Page } from '@playwright/test'

test.use({viewport:{width:2000,height:1018}})

async function cockpit(page:Page) {
  await page.goto('/#/cockpit')
  const canvas=page.getByLabel('C172 三维座舱')
  await expect(canvas).toBeVisible({timeout:15000})
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const tap=(name:string)=>button(name).click()
  const pressed=(name:string,on=true)=>expect(button(name)).toHaveAttribute('aria-pressed',String(on))
  const slider=(name:string)=>page.getByRole('slider',{name,exact:true})
  // 沿用 1600×900 投影。收起侧栏后保持垂直视角，中心向右平移。
  const move=async(x:number,y:number,steps=1)=>{
    const box=(await canvas.boundingBox())!
    await page.mouse.move(box.x+x+(box.width-1600)/2,box.y+y,{steps})
  }
  return {canvas,button,tap,pressed,slider,move}
}

const bus1='航电汇流条 1 BUS 1',bus2='航电汇流条 2 BUS 2'

test('MASTER 和 BUS 点两端指定开关，点中间切换，沿行程拖动到位后松手不反跳',async({page})=>{
  const {tap,button,canvas,pressed,move}=await cockpit(page)
  await tap('冷舱练习')
  await tap('电源面板')
  const switches=[['BAT',816,354],['ALT',789,352],[bus1,901,360],[bus2,930,362]] as const
  for (const [,x,y] of switches) await canvas.click({position:{x,y:y+26}})
  await expect(button('操作回放')).toBeDisabled()
  for (const [name,x,y] of switches) {
    for (const dy of [-26,-26,26,26,0]) {
      await canvas.click({position:{x,y:y+dy}})
      await pressed(name,dy<=0)
    }
    for (const dy of [48,-48]) {
      await move(x,y)
      await page.mouse.down()
      await move(x,y+dy,8)
      await pressed(name,dy<0)
      await page.mouse.up()
      await pressed(name,dy<0)
    }
  }
})

test('收起侧栏调电源与两根推杆，Shift 精调和键盘操作在回放前后读数一致',async({page})=>{
  await page.clock.install()
  const {canvas,button,tap,move,pressed,slider}=await cockpit(page)
  const zone=(label:string)=>page.getByLabel('控件分区').selectOption({label})
  const verify=async()=>{
    await zone('供电与航电')
    await pressed('ALT')
    await pressed('BAT')
    await pressed(bus1)
    await pressed(bus2,false)
    await expect(page.locator('[data-reading="volts"]')).toHaveText('24.5')
    await zone('发动机')
    for (const name of ['油门','混合比']) await expect(slider(name)).toHaveValue('0.2')
  }
  for (const direct of [true,false]) {
    if (direct) {
      await tap('收起侧栏')
      await expect(canvas).toHaveCSS('width','2000px')
      await tap('电源面板')
      await canvas.click({position:{x:989,y:326}})
      await canvas.click({position:{x:1130,y:388}})
      await page.clock.runFor(500)
      await tap('更多视角')
      await tap('发动机控制')
      await page.keyboard.down('Shift')
      for (const [mark,x,y] of [['THROTTLE',686,625],['MIXTURE',865,608]] as const) {
        await move(x,y)
        await page.mouse.down()
        await move(x,y-140,8)
        await expect(page.locator('.knob-layer')).toContainText(mark==='THROTTLE'?'黑杆 ↑ 推入':'红杆 ↑ 推入')
        await expect(page.locator('.notice')).toContainText(mark)
        await expect(page.locator('.notice')).toContainText('20%')
        await page.mouse.up()
      }
      await page.keyboard.up('Shift')
      await tap('展开侧栏')
    } else {
      await tap('重新开始')
      await button('ALT').press('Space')
      await button(bus2).press('Space')
      await page.clock.runFor(500)
      await zone('发动机')
      for (const name of ['油门','混合比']) {
        await slider(name).press('PageUp')
        await slider(name).press('PageUp')
      }
    }
    await verify()
    await tap('操作回放')
    await expect(button('停止回放')).toBeVisible()
    await expect(button('操作回放')).toBeVisible({timeout:10000})
    await verify()
  }
})

test('按住 HDG 滚轮每格一度，松手不追加同步，短按仍可同步',async({page})=>{
  const {tap,move,slider,pressed}=await cockpit(page)
  await tap('G1000')
  const heading=slider('预选航向')
  await move(354,387)
  await page.mouse.down()
  await page.mouse.wheel(0,-100)
  await expect(heading).toHaveValue('1')
  await page.mouse.up()
  await expect(heading).toHaveValue('1')
  await pressed('G1000')
  await page.mouse.down()
  await page.mouse.up()
  await expect(heading).toHaveValue('0')
})

test('按住 TEST 或 START 离开画布，未松鼠标就回到 OFF 或 BOTH',async({page})=>{
  const {tap,move,pressed,canvas,button}=await cockpit(page)
  await tap('电源面板')
  await tap('隐藏驾驶盘')
  for (const [name,rest,x,y] of [['TEST','OFF',787,204],['START','BOTH',800,857]] as const) {
    if (name==='TEST') await page.keyboard.down('Shift')
    else for (let i=0;i<3;i++) await canvas.click({position:{x,y}})
    await move(x,y)
    await page.mouse.down()
    await pressed(name)
    await page.mouse.move(1755,210)
    await expect.soft(button(rest)).toHaveAttribute('aria-pressed','true',{timeout:1000})
    await move(x,y)
    await page.mouse.up()
    await page.keyboard.up('Shift')
    await pressed(rest)
  }
})

for(const cause of ['越界','Tab 离开视区']) test('实物 START '+cause+'中断不把自动回位记成主动松手',async({page})=>{
  const {tap,canvas,move,pressed}=await cockpit(page)
  await tap('独立考核')
  await tap('开始考核')
  if(cause!=='越界') await tap('操纵面板')
  await tap('更多视角')
  await tap('点火与断路器')
  for(let i=0;i<3;i++) await canvas.click({position:{x:812,y:440}})
  await move(812,440)
  await page.mouse.down()
  if(cause==='越界') await page.mouse.move(1755,210)
  else {
    await pressed('START')
    await page.keyboard.press('Tab')
    await expect(page.getByLabel('左座视区')).not.toBeFocused()
    await pressed('BOTH')
    expect(await canvas.evaluate(el=>el.hasPointerCapture(1))).toBe(false)
  }
  await page.mouse.up()
  for(const name of ['提交考核','确认交卷','时间线','全部操作']) await tap(name)
  await expect(page.locator('.moments')).toContainText('按住点火')
  await expect(page.locator('.moments li').filter({hasText:'按住点火'})).toHaveCount(1)
  await expect(page.locator('.moments')).not.toContainText('松开点火')
})
