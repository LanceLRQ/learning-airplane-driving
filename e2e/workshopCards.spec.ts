import { expect, test, type Page } from '@playwright/test'

const link=(page:Page,name:string)=>page.getByRole('link',{name,exact:true})
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const start='/companion/#workshop/'
const key='learning-airplane-driving:companion:c172-g1000:workshop:v1'

test('平板伴学入口',async({page})=>{
  await page.goto('/companion/')
  await expect(page.getByText('综合伴学',{exact:false}).first()).toBeVisible()
  await link(page,'综合伴学').click()
  await expect(page.getByRole('heading',{name:'哪里卡住了'})).toBeVisible()
  const tasks=page.getByRole('navigation',{name:'综合伴学任务'})
  const full=link(page,'从冷舱自己做一遍')
  const heading=tasks.getByRole('heading',{name:'哪里卡住了'})
  const first=link(page,'右屏黑了 · A')
  expect((await full.boundingBox())!.y).toBeLessThan((await heading.boundingBox())!.y)
  expect((await heading.boundingBox())!.y).toBeLessThan((await first.boundingBox())!.y)
  await full.focus()
  await page.keyboard.press('Tab')
  await expect(first).toBeFocused()
  await link(page,'COM2 无声 · A').click()
  await expect(page).toHaveURL(/#workshop\/com2-a$/)
  await expect(link(page,'返回原课')).toHaveAttribute('href','/#/cockpit/diagnostics/com2-a')
})

test('八题都有具体的起点与纠错，查看不代核对',async({page})=>{
  for (const [id,first,last] of [
    ['mfd-a','BAT','VOLTS'],['mfd-b','SYSTEM SELF TEST','VOLTS'],
    ['com2-a','待用','RX'],['com2-b','现用','COM 2'],
    ['route-a','VOR1','GPS'],['route-b','HDG','GPS'],
    ['altitude-a','PIT','+300'],['altitude-b','4200','−300']
  ]) {
    await page.goto(start+id)
    await expect(button(page,'这段已核对')).toBeVisible()
    await button(page,'展开详细步骤').click()
    const steps=page.getByRole('list',{name:'本段操作步骤'})
    await expect(steps).toContainText(first)
    await expect(steps).toContainText(last)
    if (!id.startsWith('mfd')) await expect(page.getByText(/本局替换/)).toBeVisible()
    await expect(link(page,'返回原课')).toHaveAttribute('href','/#/cockpit/diagnostics/'+id)
  }
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull()
  await button(page,'这段已核对').click()
  await page.reload()
  await expect(button(page,'撤销本段核对')).toBeVisible()
  await button(page,'撤销本段核对').click()
  await expect(button(page,'这段已核对')).toBeVisible()
})

for (const [width,height] of [[390,844],[820,1180],[1024,768]]) {
  test(width+' 逐段通读六段，保留自查状态，重新开始只清本卡',async({page})=>{
    await page.setViewportSize({width,height})
    await page.goto(start+'mfd-b')
    await button(page,'这段已核对').click()
    await link(page,'综合伴学').click()
    await link(page,'从冷舱自己做一遍').click()
    for (const [title,reading] of [['冷舱检查','BOTH'],['启动','FFLOW'],['启动后判读','AMPS'],
      ['航电准备','29.96'],['交叉检查','RX'],['停妥关车','RPM']]) {
      await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible()
      await expect(button(page,'这段已核对')).toBeInViewport({ratio:1})
      await button(page,'展开详细步骤').press('Enter')
      const steps=page.getByRole('list',{name:'本段操作步骤'})
      await expect(steps).toContainText(reading)
      const rows=steps.getByRole('listitem')
      expect(await rows.count()).toBeGreaterThan(1)
      for (const field of ['位置','操作','原理','反馈','排查'])
        await expect(steps.getByText(field,{exact:true})).toHaveCount(await rows.count())
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
      await button(page,'这段已核对').click()
    }
    await expect(page.getByText('已核对 6 / 6',{exact:true})).toBeVisible()
    await page.reload()
    await button(page,'重新开始').click()
    await button(page,'确认重来').click()
    await expect(page.getByText('已核对 0 / 6',{exact:true})).toBeVisible()
    await expect(page.getByRole('heading',{name:'冷舱检查'})).toBeVisible()
    await page.goto(start+'mfd-b')
    await expect(button(page,'撤销本段核对')).toBeVisible()
  })
}

test('窄屏触控与键盘可放大指定步骤，关掉求助仍在原处，跳段不勾选',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  await page.goto(start+'turnaround/setup')
  const size=()=>page.locator('.cue p').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))
  const old=await size()
  for (const name of ['夜读','大字']) await button(page,name).click()
  expect(await size()).toBeGreaterThan(old)
  await page.reload()
  for (const name of ['夜读','大字']) await expect(button(page,name)).toHaveAttribute('aria-pressed','true')
  for (const name of ['没看清','找不到']) {
    await button(page,name).press('Enter')
    await expect(page.getByRole('dialog')).toContainText(name==='没看清'?'反馈':'位置')
    await page.keyboard.press('Escape')
    await expect(button(page,name)).toBeFocused()
  }
  await button(page,'展开详细步骤').click()
  const last=page.getByRole('listitem').last().getByRole('button')
  await last.scrollIntoViewIfNeeded()
  const y=await page.evaluate(()=>scrollY)
  await last.press('Enter')
  await button(page,'查看周围位置').click()
  const sheet=page.getByRole('dialog')
  await expect(sheet).toContainText('SIMB')
  expect(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(last).toBeFocused()
  expect(await page.evaluate(()=>scrollY)).toBe(y)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360)
  await page.getByLabel('切换段落').selectOption('park')
  await button(page,'这段已核对').click()
  await expect(page.getByText('已核对 1 / 6',{exact:true})).toBeVisible()
  await link(page,'综合伴学').click()
  await link(page,'从冷舱自己做一遍').click()
  await expect(page.getByRole('heading',{name:'冷舱检查'})).toBeVisible()
})

test('原课疑问、现场和成绩不受自查影响，错误地址可退回目录',async({page})=>{
  await page.goto('/companion/')
  await button(page,'我卡住了').click()
  await button(page,'两个红钮分不清').click()
  await button(page,'记到小结').click()
  const saved=()=>page.evaluate(k=>Object.fromEntries(Object.entries(localStorage).filter(([name])=>name!==k)),key)
  const before=await saved()
  await link(page,'综合伴学').click()
  await link(page,'右屏黑了 · B').click()
  await button(page,'这段已核对').click()
  await page.goto(start+'turnaround/extra')
  await expect(page.getByText(/找不到这张任务卡/)).toBeVisible()
  await link(page,'冷舱启动').click()
  await expect(button(page,'保留疑问')).toBeVisible()
  expect(await saved()).toEqual(before)
})

test('禁存时本页可用，切换旧课后也能继续',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked')}}))
  await page.goto(start+'turnaround')
  await expect(page.getByRole('status')).toContainText('仅本次')
  await button(page,'这段已核对').click()
  await link(page,'综合伴学').click()
  await link(page,'冷舱启动').click()
  await link(page,'综合伴学').click()
  await link(page,'从冷舱自己做一遍').click()
  await expect(page.getByRole('heading',{name:'启动',exact:true})).toBeVisible()
})

test('旧标签页和损坏记录不会覆盖已保存的核对',async({page,context})=>{
  const other=await context.newPage()
  await page.goto(start+'com2-b')
  await other.goto(start+'com2-a')
  await expect(button(other,'这段已核对')).toBeVisible()
  await button(page,'这段已核对').click()
  await button(other,'这段已核对').click()
  await expect(other.getByRole('status')).toContainText('其他页面')
  await other.reload()
  await expect(button(other,'这段已核对')).toBeVisible()
  await page.reload()
  await expect(button(page,'撤销本段核对')).toBeVisible()
  await page.evaluate(k=>localStorage.setItem(k,'{'),key)
  await page.reload()
  await expect(page.getByRole('status')).toContainText('损坏')
  await button(page,'这段已核对').click()
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('{')
})

test('原课首次准备后断网打开未读卡片与定位图，不加载模型',async({page,context})=>{
  await page.goto('/companion/')
  await button(page,'伴学工具').click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible()
  await page.close()
  await context.setOffline(true)
  const offline=await context.newPage()
  const models:string[]=[]
  offline.on('request',r=>{if (/\.glb|three|cockpit/i.test(r.url())) models.push(r.url())})
  expect((await offline.goto(start+'turnaround/start'))?.fromServiceWorker()).toBe(true)
  await button(offline,'找不到').click()
  await expect(offline.getByRole('dialog').getByRole('img').first()).toHaveJSProperty('naturalWidth',1520)
  await offline.keyboard.press('Escape')
  await button(offline,'这段已核对').click()
  await offline.reload()
  await expect(offline.getByRole('heading',{name:'启动后判读'})).toBeVisible()
  await expect(offline.getByText('已核对 1 / 6',{exact:true})).toBeVisible()
  expect(models).toEqual([])
})

test('课程中心可达，独立练习需先打开带练才可直达当前卡片',async({page})=>{
  await page.goto('/#/courses/integrated')
  await link(page,'综合伴学').click()
  await link(page,'COM2 无声 · B').click()
  await link(page,'返回原课').click()
  for (const id of ['com2-b','turnaround/cold']) {
    if (id==='turnaround/cold') await page.goto('/#/cockpit/turnaround')
    await expect(button(page,'打开带练')).toBeVisible({timeout:15000})
    await expect(link(page,'综合伴学')).toHaveCount(0)
    await button(page,'打开带练').click()
    const dialog=page.getByRole('dialog',{name:'转为带练'})
    await expect(dialog).toContainText('不计独立成绩')
    await expect(link(page,'综合伴学')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
    await expect(button(page,'打开带练')).toBeFocused()
    await button(page,'打开带练').click()
    await button(page,'取消').click()
    await expect(page.locator('.coach-hint,.pin')).toHaveCount(0)
    await button(page,'打开带练').click()
    await button(page,'转为带练').click()
    await expect(link(page,'综合伴学')).toHaveAttribute('href',start+id)
    await expect(link(page,'综合伴学')).toHaveAttribute('target','_blank')
  }
})

test('断网时可清楚分辨第二台监听与发话键，缩略图取自音频板近景',async({page,context})=>{
  await page.goto(start+'com2-b')
  await button(page,'伴学工具').click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible()
  await page.keyboard.press('Escape')
  await context.setOffline(true)
  await button(page,'没看清').click()
  const picture=page.getByRole('dialog').getByRole('img',{name:/COM 2.*MIC 2/})
  await expect(picture).toHaveAttribute('src','/companion/audio-detail.webp')
  await expect(picture).toHaveJSProperty('naturalWidth',1520)
  await expect(picture).toHaveJSProperty('naturalHeight',962)
  await expect(page.getByRole('dialog')).toContainText('以本局为准')
})

test('大字下手机和横屏平板保留同屏核对与触摸空间',async({page})=>{
  await page.goto(start+'turnaround/setup')
  await button(page,'大字').click()
  for (const [width,height] of [[390,844],[1024,768]]) {
    await page.setViewportSize({width,height})
    for (const name of ['没看清','找不到','展开详细步骤','这段已核对']) {
      const target=button(page,name)
      await expect(target).toBeInViewport({ratio:1})
      expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
  }
})

test('分享仅包含本段定位，未知参数与进度都不出现在二维码链接中',async({page})=>{
  await page.route('http://companion.test/**',async route=>{
    await route.fulfill({response:await page.request.get(new URL(route.request().url()).pathname)})
  })
  await page.goto('http://companion.test/companion/?score=3#workshop/turnaround/setup')
  await button(page,'这段已核对').click()
  await expect(page.getByRole('heading',{name:'交叉检查'})).toBeVisible()
  await button(page,'伴学工具').click()
  const dialog=page.getByRole('dialog')
  await expect(dialog.getByRole('link')).toHaveAttribute('href','http://companion.test/companion/#workshop/turnaround/cross')
  await expect(dialog.getByRole('img')).toBeVisible()
  await expect(dialog).toContainText('综合伴学')
  await page.goto('about:blank')
  await page.unrouteAll({behavior:'wait'})
})

for (const path of ['com2-a','turnaround/setup']) {
  test(path+' 切行按实际青框判断，交换步骤图示选中下排待用',async({page})=>{
    await page.goto(start+path)
    await button(page,'展开详细步骤').click()
    const steps=page.getByRole('listitem')
    const swap=steps.filter({hasText:'交换现用与待用'})
    await expect(swap.getByRole('img')).toHaveAttribute('src','/companion/com2-detail.webp')
    await expect(swap).toContainText(/青框.*上排.*才按.*下排.*不.*按/)
    await swap.getByRole('button').click()
    const dialog=page.getByRole('dialog')
    await expect(dialog.getByRole('img')).toHaveJSProperty('naturalWidth',1520)
    await expect(dialog).toContainText(/下排右栏.*目标.*短按.*↔/)
    await page.keyboard.press('Escape')
    if (path==='turnaround/setup') {
      await expect(steps.first().getByRole('img')).toHaveAttribute('src','/companion/display-detail.webp')
      await expect(steps.first()).toContainText(/青框.*上排.*才按.*下排.*不.*按/)
    } else await expect(steps.first().getByRole('img')).toHaveAttribute('src','/companion/com2-detail.webp')
  })
}

test('快速切换求助时，上一弹窗的关闭事件不会清空新内容或抢走焦点',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  await page.goto(start+'turnaround/setup')
  await button(page,'没看清').press('Enter')
  await expect(page.getByRole('dialog',{name:'没看清'})).toContainText('SIMB')
  // 同一次事件循环里关掉旧帮助并打开新帮助，再等浏览器派发旧 close。
  await page.getByRole('button',{name:'找不到',includeHidden:true}).evaluate((next:HTMLButtonElement)=>new Promise<void>(resolve=>{
    const old=document.querySelector('dialog[open]')!
    old.addEventListener('close',()=>resolve(),{once:true})
    old.querySelector<HTMLButtonElement>('button[aria-label="关闭"]')!.click()
    next.focus()
    next.click()
  }))
  await expect(page.getByRole('dialog')).toContainText('位置')
  await expect(page.getByLabel('查找步骤')).toHaveValue('调第二台待用')
  await expect(button(page,'关闭')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(button(page,'找不到')).toBeFocused()
})

test('通信 A、B 与 COM2 排查按题分开，十步均可直达，原题和图片不会串卷',async({page})=>{
  for (const [key,paper,mic,rx,tx] of [['a','comA','MIC 1','COM2','COM1'],['b','comB','MIC 2','COM1','COM2']]) {
    for (let i=1;i<=5;i++) {
      await page.goto(start+'radio-'+key+'/step/'+i)
      const row=page.getByRole('list',{name:'本段操作步骤'}).getByRole('listitem').nth(i-1)
      await expect(row).toBeFocused()
      await expect(link(page,'返回原课')).toHaveAttribute('href','/#/cockpit/c172/exam/'+paper)
      await expect(page.getByRole('region',{name:'本段概览'})).toContainText(mic)
      await expect(page.locator('h1')).toContainText('保留 '+tx+' 发话，用 '+rx+' 加听')
      await row.getByRole('button').click()
      const sheet=page.getByRole('dialog')
      await button(page,'仪表反馈').click()
      const image=sheet.getByRole('img')
      await expect(image).toHaveAttribute('src',new RegExp('c172-radio-'+key+'-'))
      await expect(image).toHaveJSProperty('complete',true)
      expect(await image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
      await page.keyboard.press('Escape')
    }
    await button(page,'这段已核对').click()
  }
  await page.goto(start+'com2-b')
  await expect(page.getByRole('region',{name:'本段概览'})).toContainText('保留 MIC 1')
  await expect(button(page,'这段已核对')).toBeVisible()
  await expect(link(page,'返回原课')).toHaveAttribute('href','/#/cockpit/diagnostics/com2-b')
})
