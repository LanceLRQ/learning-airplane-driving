import { expect, test, type Page } from '@playwright/test'

async function expectStep(page:Page,number:number,title:string) {
  const row=page.getByRole('list',{name:'本段操作步骤'}).getByRole('listitem').nth(number-1)
  await expect(row).toBeFocused()
  const heading=row.getByRole('heading')
  await expect(heading).toContainText(title)
  await expect(heading).toBeInViewport({ratio:1})
  const top=await heading.evaluate(el=>el.getBoundingClientRect().top)
  const bottom=await page.locator('.step-heading').evaluate(el=>el.getBoundingClientRect().bottom)
  expect(top).toBeGreaterThanOrEqual(bottom)
}

test('入门链接首次定位，同段换步和跨机返回不覆盖后续选择',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/companion/#3/5')
  await expectStep(page,5,'切断混合比')
  await expect(page).toHaveURL(/\/companion\/$/)
  await page.goto('/companion/#3/8')
  await expectStep(page,8,'点火即松手、推富')
  const current=page.getByRole('button',{name:/第 4 段，判读，未核对/})
  await current.click()
  await expect(page.getByText('已核对 0 / 5',{exact:true})).toBeVisible()
  await page.getByRole('link',{name:'A320neo 速查'}).click()
  await expect(page.getByRole('heading',{name:'A320neo 速查'})).toBeVisible()
  await page.goBack()
  await expect(current).toHaveAttribute('aria-current','step')
  await page.reload()
  await expect(page.getByText('上次在第 4 段')).toBeVisible()
  await expect(page.getByRole('list',{name:'本段操作步骤'})).toHaveCount(0)
})

test('综合和诊断步骤能直接定位，浏览器后退重新定位原卡，按段确认才进入下一段',async({page})=>{
  await page.setViewportSize({width:1024,height:768})
  await page.goto('/companion/#workshop/mfd-a/step/2')
  await expectStep(page,2,'恢复右屏供电')
  await page.goto('/companion/#workshop/mfd-a/step/3')
  await expectStep(page,3,'读回母线电压')
  await page.goBack()
  await expectStep(page,2,'恢复右屏供电')
  await expect(page.getByText('已核对 0 / 1',{exact:true})).toBeVisible()
  await page.goto('/companion/#workshop/turnaround/start/step/2')
  await expectStep(page,2,'确认备用供电')
  await expect(page.getByText('已核对 0 / 6',{exact:true})).toBeVisible()
  await page.getByRole('button',{name:'这段已核对'}).click()
  await expect(page).toHaveURL(/#workshop\/turnaround\/running$/)
  await page.reload()
  await expect(page.getByRole('heading',{name:'启动后判读'})).toBeVisible()
  await expect(page.getByText('已核对 1 / 6',{exact:true})).toBeVisible()
  await expect(page.getByRole('list',{name:'本段操作步骤'})).toHaveCount(0)
})

test('越界步只打开原段，未知综合任务显示目录',async({page})=>{
  await page.goto('/companion/#4/4')
  await expect(page.getByRole('button',{name:/第 4 段，判读，未核对/})).toHaveAttribute('aria-current','step')
  await expect(page.getByRole('button',{name:/展开详细步骤/})).toBeVisible()
  await page.goto('/companion/#workshop/mfd-a/step/4')
  await expect(page.getByRole('heading',{name:'右屏黑了 · A'})).toBeVisible()
  await expect(page.getByRole('button',{name:'展开详细步骤'})).toBeVisible()
  await page.goto('/companion/#workshop/unknown/step/1')
  await expect(page.getByRole('navigation',{name:'综合伴学任务'})).toBeVisible()
})

test('伴学工具分享当前步骤，切换到新段后不沿用原步号',async({page})=>{
  await page.route('http://companion.test/**',async route=>{
    await route.fulfill({response:await page.request.get(new URL(route.request().url()).pathname)})
  })
  const base='http://companion.test/companion/'
  async function share(path:string) {
    await page.getByRole('button',{name:'伴学工具'}).click()
    const dialog=page.getByRole('dialog',{name:'伴学工具'})
    await expect(dialog.getByRole('link')).toHaveAttribute('href',base+'#'+path)
    await page.keyboard.press('Escape')
  }
  await page.goto(base+'?score=3#3/5')
  await share('3/5')
  await page.getByRole('button',{name:'这段已核对'}).click()
  await share('4')
  await page.goto(base+'#workshop/turnaround/start/step/2')
  await share('workshop/turnaround/start/step/2')
  await page.getByRole('combobox',{name:'切换段落'}).selectOption('park')
  await share('workshop/turnaround/park')
  await page.goto('about:blank')
  await page.unrouteAll({behavior:'wait'})
})

test('重复打开本段旧链接时保留已选视图和展开状态',async({page})=>{
  await page.goto('/companion/#3')
  const key=page.getByRole('button',{name:'点火钥匙',exact:true})
  await key.click()
  await page.getByRole('button',{name:/展开详细步骤/}).click()
  await page.goto('/companion/#3')
  await expect(page).toHaveURL(/\/companion\/$/)
  await expect(key).toHaveAttribute('aria-pressed','true')
  await expect(page.getByRole('list',{name:'本段操作步骤'})).toBeVisible()
})

test('入门直达后概览和首次放大沿用当前步的图，换图后仍能回原步',async({page})=>{
  await page.setViewportSize({width:320,height:640})
  const button=(name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'})
  const images=(selector:string)=>page.locator(selector+' img').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('src')))
  for(const [path,step,title,files] of [
    ['5/5',5,'接通两路航电',['radio-on']],
    ['3/8',8,'点火即松手、推富',['both','rich']],
    ['3/6',6,'关掉电泵',['beacon-on']],
    ['2/2',2,'让备用电池待命',['battery-arm']]
  ] as const) {
    await page.goto('/companion/#'+path)
    await expectStep(page,step,title)
    await button('回概览').press('Enter')
    const expected=files.map(file=>'/companion/'+file+'.webp')
    expect.soft(await images('.expand'),path).toEqual(expected)
    const zoom=button('放大示例图')
    await zoom.press('Enter')
    const dialog=page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    expect.soft(await images('dialog[open]'),path).toEqual(expected)
    if(step!==5) await expect(dialog.getByLabel('查找步骤')).toHaveValue(title)
    await page.keyboard.press('Escape')
    await expect(zoom).toBeFocused()
    if(path==='3/6') {
      await button('点火钥匙').click()
      await expect(zoom.locator('img')).toHaveAttribute('src','/companion/start.webp')
      await button('第 6 步').click()
      expect(await images('.expand')).toEqual(expected)
    }
    await button(/展开详细步骤/).press('Enter')
    await expectStep(page,step,title)
  }
  await button('回概览').click()
  await button('看 RPM').click()
  await expect(button('放大示例图').locator('img')).toHaveAttribute('src','/companion/zero.webp')
  await button('夜读').click()
  await expect(button('看 RPM')).toHaveAttribute('aria-pressed','true')
  await expect(page.getByText('已核对 0 / 5',{exact:true})).toBeVisible()
})

test('手动改看备用电池或航电开关，概览和首次放大保持相同档位',async({page})=>{
  for(const [path,spot,file] of [['2/9','备用电池','test-lit'],['5/1','航电开关','radio-on']]){
    await page.goto('/companion/#'+path)
    await page.getByRole('button',{name:'回概览'}).click()
    await page.getByRole('button',{name:spot,exact:true}).click()
    const zoom=page.getByRole('button',{name:'放大示例图'})
    expect.soft(await zoom.locator('img').getAttribute('src')).toBe('/companion/'+file+'.webp')
    await zoom.click()
    await expect(page.getByRole('dialog').getByRole('img')).toHaveAttribute('src','/companion/'+file+'.webp')
    await page.keyboard.press('Escape')
  }
})

test('320 宽概览铭牌不截字，放大图标不盖住文字',async({page})=>{
  await page.setViewportSize({width:320,height:640})
  for(const path of ['1/9','1/11','1/17','3/5','5/1']){
    await page.goto('/companion/#'+path)
    await page.getByRole('button',{name:'回概览'}).press('Enter')
    const mark=page.locator('.expand .target b')
    await expect(mark).toBeInViewport({ratio:1})
    const label=(await mark.boundingBox())!
    const icon=(await page.locator('.expand > span').boundingBox())!
    expect(label.x+label.width<=icon.x || label.y+label.height<=icon.y).toBe(true)
  }
})

test('两条 B 组监听步骤分清收发，COM2 断网重开与控件卡依据一致',async({page,context})=>{
  await page.goto('/companion/#workshop/radio-b/step/3')
  await expectStep(page,3,'加听 COM1')
  const rows=page.getByRole('list',{name:'本段操作步骤'}).getByRole('listitem')
  // 图框中心应落在原图对应的右键，排除同排 MIC 和另一台监听键。
  const checkFrame=async(step:number,mark:string,file:string,x:number,y:number)=>{
    const row=rows.nth(step-1)
    const frame=row.locator('.target')
    await expect(frame).toHaveText(mark)
    const picture=row.locator('img')
    await expect(picture).toHaveAttribute('src','/companion/'+file+'.webp')
    await picture.evaluate(image=>(image as HTMLImageElement).decode())
    const box=(await frame.boundingBox())!
    const image=(await picture.boundingBox())!
    expect(Math.abs((box.x+box.width/2-image.x)/image.width-x)).toBeLessThan(.02)
    expect(Math.abs((box.y+box.height/2-image.y)/image.height-y)).toBeLessThan(.02)
  }
  const origin=page.getByRole('link',{name:'返回原课'})
  await expect(origin).toHaveAttribute('href','/#/cockpit/c172/exam/comB')
  await expect(rows.nth(2)).toContainText(/保留左列 MIC 2.*COM 1 灯灭才按.*两排右键都亮/)
  await checkFrame(3,'COM 1','c172-radio-b-swap',.895,.22)

  await page.goto('/companion/#workshop/com2-b/step/2')
  await expectStep(page,2,'加听第二台')
  const note=page.locator('.source-notes')
  await note.locator('summary').click()
  await expect(note).toContainText(/RX 表示收到信号.*COM2 无声和通信 A 卷保留 MIC 1.*190-02177-03/)
  const source=await note.textContent()
  await page.getByRole('button',{name:'伴学工具'}).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
  await context.setOffline(true)
  await page.reload()
  await expectStep(page,2,'加听第二台')
  await expect(origin).toHaveAttribute('href','/#/cockpit/diagnostics/com2-b')
  await expect(rows.first()).toContainText(/不要交换.*现用已是 120.825.*有 RX 也可能无声/)
  await expect(rows.nth(1)).toContainText(/保留 MIC 1.*COM 2 没亮才按.*COM 2 灯亮/)
  await checkFrame(2,'COM 2','audio-detail',.532,.333)
  await note.locator('summary').click()
  expect(await note.textContent()).toBe(source)

  await page.goto('/companion/#atlas')
  await page.getByRole('searchbox').fill('监听第二台')
  await page.getByRole('button',{name:'监听第二台 · COM 2'}).click()
  const card=page.getByRole('article',{name:'监听第二台'})
  await expect(card).toContainText(/COM 2.*右列加听.*RX 表示有信号/)
  await card.locator('summary').click()
  expect(await card.locator('.source-notes').textContent()).toBe(source)
})
