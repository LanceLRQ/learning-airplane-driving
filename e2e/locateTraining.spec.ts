import { expect, test } from '@playwright/test'

test.use({viewport:{width:2000,height:1018},reducedMotion:'reduce'})

test('C172 从课程中心进座舱，在三维开关、旋钮、读数与备用表完成一轮',async({page})=>{
  await page.goto('/#/courses')
  await page.getByRole('navigation',{name:'控件定位训练'}).getByRole('link',{name:'C172 G1000'}).click()
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const canvas=page.getByLabel('C172 三维座舱')
  await expect(canvas).toBeVisible({timeout:20000})
  await expect(page.getByText('初态　发动机停转，主电池与双屏已接通')).toBeVisible()
  await button('隐藏驾驶盘').click()
  // 模型表面在 1600 × 900 视区中的投影。纵向视角固定，按实测画布宽高平移、缩放。
  const hit=async(view:string,x:number,y:number)=>{
    await button(view).click()
    const box=(await canvas.boundingBox())!
    await canvas.click({position:{x:box.width/2+(x-800)*box.height/900,y:y*box.height/900}})
  }
  const status=page.getByRole('status')
  await hit('电源面板',1000,542)
  await expect(status).toContainText('BCN · 信标已接通。已核对')
  await button('下一个目标').click()
  await hit('主飞行显示器',355,387)
  await expect(status).toContainText('再试一次')
  await button('右转一格').click()
  await hit('主飞行显示器',355,387)
  await expect(status).toContainText('已核对')
  await button('下一个目标').click()
  await hit('多功能显示器',506,293)
  await expect(status).toContainText('0 RPM。已核对')
  await button('下一个目标').click()
  await hit('发动机控制',413,197)
  await expect(status).toContainText('KNOTS。已核对')
  await button('完成本轮').click()
  await expect(page.getByRole('heading',{name:'本轮已完成'})).toBeVisible()
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-airplane-driving:locate-training:c172')!))
  expect(log.map((r:{correct:boolean})=>r.correct)).toEqual([true,true,true,false,true])
})

for(const [aircraft,model,aims,heading,read,identify] of [
  ['a320','A320neo',[1,3,2,2],'HDG · 241','26.5 V','机长方向舵脚蹬'],
  ['737','737 MAX 8',[1,2,2,1],'HEADING · 089','DC 28 V','机长前轮转向手轮']
] as const) {
  test(model+' 独立找实物，键盘准星操作与改正',async({page})=>{
    await page.goto('/#/locate-training/'+aircraft+'/'+(aircraft==='a320'?'bat-1':'bat-guard'))
    await page.getByLabel('提示等级').selectOption('independent')
    await expect(page.getByRole('heading',{name:'根据现象找控件'})).toBeVisible()
    await expect(page.locator('.locate-region')).toHaveCount(0)
    const canvas=page.getByLabel(model+' 三维座舱')
    await expect(canvas).toBeVisible({timeout:20000})
    const button=(name:string)=>page.getByRole('button',{name,exact:true})
    const status=page.getByRole('status')
    const aim=async(count:number)=>{
      for(let i=0;i<count;i++) await canvas.press(']')
      await canvas.press('Enter')
    }
    await aim(aims[0])
    await expect(status).toContainText('已核对')
    await button('下一个目标').click()
    await aim(aims[1])
    await expect(status).toContainText('再试一次')
    await button('右转一格').click()
    await canvas.press('Enter')
    await expect(status).toContainText(heading)
    await button('下一个目标').click()
    await aim(aims[2])
    await expect(status).toContainText(read)
    await button('下一个目标').click()
    await aim(aims[3])
    await expect(status).toContainText(identify)
    await button('完成本轮').click()
    await expect(page.getByRole('heading',{name:'本轮已完成'})).toBeVisible()
    const stores=await page.evaluate(()=>Object.keys(localStorage))
    expect(stores.filter(key=>key.includes('locate-training'))).toEqual(['learning-airplane-driving:locate-training:'+aircraft])
    expect(stores.filter(key=>key.includes('exam'))).toEqual([])
  })
}

test('只读题误按电瓶不动作，新目标从 OFF 开始，保留上一题的实物准星',async({page})=>{
  await page.goto('/#/locate-training/a320/pedals')
  const canvas=page.getByLabel('A320neo 三维座舱'),status=page.getByRole('status')
  await expect(canvas).toBeVisible({timeout:20000})
  const original=await canvas.elementHandle()
  await canvas.press(']')
  await canvas.press('Enter')
  await expect(status).toContainText('BAT 1 · AUTO 操作未执行')
  await expect(status).toContainText('再试一次')
  await canvas.press('[')
  await canvas.press('Enter')
  await expect(status).toContainText('机长方向舵脚蹬。已核对')
  await page.getByRole('button',{name:'下一个目标'}).click()
  expect(await canvas.evaluate((c,start)=>c===start,original)).toBe(true)
  await canvas.press('Enter')
  await expect(status).toContainText('机长方向舵脚蹬。请核对')
  await canvas.press(']')
  await canvas.press('Enter')
  await expect(status).toContainText('BAT 1 · AUTO，白色 OFF 熄灭。已核对')
})

test('错题本的位置错项可按同一目标无提示重做',async({page})=>{
  await page.goto('/')
  await page.evaluate(()=>localStorage.setItem('learning-airplane-driving:locate-training:a320',JSON.stringify([
    {aircraft:'a320',target:'bat-1',level:'beginner',correct:false,at:Date.now()}
  ])))
  await page.goto('/#/courses/mistakes/a320')
  await page.getByRole('link',{name:'原题无提示重做'}).click()
  await expect(page.getByLabel('提示等级')).toHaveValue('independent')
  const canvas=page.getByLabel('A320neo 三维座舱')
  await canvas.press(']')
  await canvas.press('Enter')
  await expect(page.getByRole('status')).toContainText('已核对')
  await page.goBack()
  await page.getByRole('button',{name:'已解决 · 1'}).click()
  await expect(page.locator('.mistake-card')).toContainText('一号电瓶')
})
