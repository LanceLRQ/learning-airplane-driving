import {expect,test,type Locator,type Page} from '@playwright/test'

async function interrupt(page:Page,canvas:Locator) {
  const extension=await canvas.evaluateHandle((node:HTMLCanvasElement)=>node.getContext('webgl2')!.getExtension('WEBGL_lose_context')!)
  await extension.evaluate(ext=>ext.loseContext())
  const dialog=page.getByRole('dialog',{name:'三维画面中断'})
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('link',{name:'返回学习首页'})).toBeVisible()
  await expect(dialog.getByRole('button',{name:'继续练习'})).toBeDisabled()
  return async()=>{
    await extension.evaluate(ext=>ext.restoreContext())
    await dialog.getByRole('button',{name:'继续练习'}).click()
    await expect(dialog).toHaveCount(0)
    await extension.dispose()
  }
}

for(const [plane,label] of [['a320','A320neo'],['737','737 MAX 8']] as const) {
  test(label+' 中断前的操作和交卷后的复盘各自保留',async({page})=>{
    await page.goto('/#/cockpit/'+plane+'/exam')
    const canvas=page.getByLabel(label+' 三维座舱')
    await expect(canvas).toBeVisible({timeout:25000})
    const original=await canvas.elementHandle()
    const gpu=page.getByRole('button',{name:/^(请求|撤去) GPU$/})
    await gpu.click()
    const next=await gpu.innerText()
    const records=()=>page.evaluate(id=>Object.keys(localStorage).filter(k=>k.startsWith('learning-airplane-driving:'+id+':exam:v1:')),plane)
    const resume=await interrupt(page,canvas)
    await page.keyboard.press(']')
    await page.keyboard.press('Enter')
    expect(await records()).toEqual([])
    await resume()
    expect(await canvas.evaluate((el,first)=>el===first,original)).toBe(true)
    await expect(gpu).toHaveText(next)
    await page.getByRole('button',{name:'交卷复盘',exact:true}).click()
    await expect(page.getByRole('status')).toContainText('1 步')
    const saved=await records()
    expect(saved).toHaveLength(1)
    const resumeReview=await interrupt(page,canvas)
    await resumeReview()
    await expect(page.getByRole('heading',{name:'交卷复盘',exact:true})).toBeVisible()
    expect(await records()).toEqual(saved)
  })
}
for(const [plane,label] of [['c172','C172'],['a320','A320neo'],['737','737 MAX 8']] as const) {
  test(label+' 定位中断锁住输入并允许退出',async({page})=>{
    await page.goto('/#/locate-training/'+plane)
    const canvas=page.getByLabel(label+' 三维座舱')
    await expect(canvas).toBeVisible({timeout:25000})
    await page.getByLabel('提示等级').selectOption('independent')
    if(plane==='c172') {
      await page.getByRole('button',{name:'隐藏驾驶盘'}).click()
      await page.getByRole('button',{name:'电源面板'}).click()
    } else await canvas.press(']')
    const resume=await interrupt(page,canvas)
    await page.keyboard.press('Enter')
    expect(await page.evaluate(id=>localStorage.getItem('learning-airplane-driving:locate-training:'+id),plane)).toBeNull()
    await resume()
    await expect(page.getByLabel('提示等级')).toHaveValue('independent')
    if(plane==='c172') {
      const box=(await canvas.boundingBox())!
      await canvas.click({position:{x:box.width/2+200*box.height/900,y:542*box.height/900}})
    } else await canvas.press('Enter')
    await expect(page.getByRole('status')).toContainText('已核对')
    await interrupt(page,canvas)
    await page.getByRole('link',{name:'返回学习首页'}).click()
    await expect(page).toHaveURL(/#\/$/)
    await expect(canvas).toHaveCount(0)
  })
}

test('C172 已打开的交卷确认框在恢复后仍需手动确认',async({page})=>{
  await page.goto('/#/cockpit')
  const canvas=page.getByLabel('C172 三维座舱')
  await expect(canvas).toBeVisible({timeout:25000})
  await page.getByRole('button',{name:'独立考核',exact:true}).click()
  await page.getByRole('button',{name:'开始考核',exact:true}).click()
  await page.getByRole('button',{name:'提交考核',exact:true}).click()
  const resume=await interrupt(page,canvas)
  await resume()
  await expect(page.getByRole('dialog',{name:'提交本次考核？'})).toBeVisible()
  await page.getByRole('button',{name:'确认交卷'}).click()
  await expect(page.locator('.summary')).toBeVisible()
})

for(const exam of [false,true]) test('A320 '+(exam?'考核':'带练')+' 仪表在图形中断期间不推进，继续后再取样',async({page})=>{
  await page.clock.install()
  await page.goto('/#/cockpit/a320/'+(exam?'exam':'nav'))
  const canvas=page.getByLabel('A320neo 三维座舱')
  await expect(canvas).toBeVisible({timeout:25000})
  if(exam) await page.getByLabel('考核情景').selectOption('modes-A')
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+500))
  const steps=page.getByText(exam?/^已记录 \d+ 步$/:/^查看回放 · \d+$/)
  const before=await steps.innerText()
  await page.getByRole('button',{name:'播放仪表'}).click()
  const resume=await interrupt(page,canvas)
  await page.clock.runFor(1500)
  await expect(steps).toHaveText(before)
  await resume()
  await page.clock.runFor(600)
  await expect(steps).not.toHaveText(before)
})

test('C172 转头拖动中丢失画面会释放鼠标捕获',async({page})=>{
  await page.goto('/#/locate-training/c172')
  const canvas=page.getByLabel('C172 三维座舱')
  await expect(canvas).toBeVisible({timeout:25000})
  const seat=page.getByLabel('左座视区')
  const point=(await canvas.boundingBox())!
  await page.mouse.move(point.x+100,point.y+100)
  await page.mouse.down({button:'right'})
  expect(await seat.evaluate(el=>el.hasPointerCapture(1))).toBe(true)
  const resume=await interrupt(page,canvas)
  expect(await seat.evaluate(el=>el.hasPointerCapture(1))).toBe(false)
  await page.mouse.up({button:'right'})
  await resume()
})
