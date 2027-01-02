import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test.use({actionTimeout:9000})

const exchange='learning-airplane-driving:exchange:v1:'
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true})
const snapshot=(p:Page)=>p.evaluate(prefix=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>!key.startsWith(prefix))),exchange)
async function download(page:Page,name:string) {
  const [result]=await Promise.all([page.waitForEvent('download'),button(page,name).click()])
  return readFile(await result.path())
}

for(const [id,issue,width,height,old] of [['c172','state',390,844],['a320','read',768,1024],['737','find',1024,768],['737','find',1024,768,true]] as const) {
  test(id+(old?' 旧考卷':' 空白档')+' 从真实错题导出、独立平板离线记疑问、电脑补练，保留原卷和自查',async({page,browser})=>{
    test.setTimeout(65000)
    page.on('dialog',dialog=>dialog.accept())
    const exam='learning-airplane-driving:737:exam:v1:modes-A:solo:42:historical'
    const legacy='{"id":"modes-A","kind":"solo","actions":[],"date":42}'
    if(old) {
      await page.goto('/')
      await page.evaluate(([k,v])=>localStorage.setItem(k,v),[exam,legacy])
    }
    if(id==='c172') {
      await page.goto('/#/cockpit/c172/exam/dual')
      await button(page,'提交考核').click()
      await button(page,'确认交卷').click()
      await expect(page.locator('.summary')).toContainText('未通过')
    } else {
      await page.goto('/#/cockpit/'+id+'/exam/ground-A')
      await page.locator('.air-question button').first().click()
      await button(page,'交卷复盘').click()
      await expect(page.locator('.exam-report')).toContainText('独立未通过')
    }
    await page.goto('/#/courses/mistakes/'+id)
    await page.getByRole('link',{name:'个人伴学清单'}).click()
    const item=page.getByRole('checkbox').first()
    await item.check()
    const before=await snapshot(page)
    const list=await download(page,'导出伴学清单')
    const lesson=JSON.parse(list.toString())
    expect(lesson).toMatchObject({aircraft:id,version:1,kind:'checklist'})
    expect(lesson.items.some((x:{issue?:string})=>x.issue)).toBe(true)
    expect(list.toString()).not.toMatch(/href|http|score|title|reason|paper|[\u4e00-\u9fff]/)
    const context=await browser.newContext({viewport:{width,height}})
    const models:string[]=[]
    context.on('request',r=>{if(/\.glb|\.hdr/.test(r.url())) models.push(r.url())})
    try {
      let pad=await context.newPage()
      const home=new URL('/companion/',page.url()).href
      await pad.goto(home+'?pack='+id+(id==='c172'?'':'#'+id+'/guide/seat'))
      if(old) await pad.evaluate(([k,v])=>localStorage.setItem(k,v),[exam,legacy])
      await button(pad,id==='c172'?'这段已核对':'确认本段').click()
      if(id==='c172') await expect(pad.getByText('已核对 1 / 5',{exact:true})).toBeVisible()
      else await expect(button(pad,'撤销本段确认')).toBeVisible()
      await button(pad,'伴学工具').click()
      await expect(pad.getByText('本任务可离线阅读')).toBeVisible({timeout:18000})
      await button(pad,'清单与疑问').click()
      await expect(pad).toHaveURL(new RegExp('#carry/'+id+'$'))
      await button(pad,'夜读').click()
      await button(pad,'大字').click()
      const tabletBefore=await snapshot(pad)
      const beforePreview=await pad.evaluate(()=>({...localStorage}))
      const incoming=pad.getByLabel('伴学清单文件')
      const file={name:'lesson.json',mimeType:'application/json',buffer:list}
      await incoming.setInputFiles({...file,buffer:Buffer.from(JSON.stringify({...lesson,aircraft:id==='737'?'a320':'737'}))})
      await expect(pad.getByText(/文件机型与当前机型不符/)).toBeVisible()
      await incoming.setInputFiles({...file,buffer:Buffer.from(JSON.stringify({...lesson,score:100}))})
      await expect(pad.getByText(/伴学文件格式有误/)).toBeVisible()
      await incoming.setInputFiles(file)
      await expect(button(pad,'取消导入')).toBeVisible()
      expect(await pad.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
      await button(pad,'取消导入').click()
      expect(await pad.evaluate(()=>({...localStorage}))).toEqual(beforePreview)
      if(old) {
        await incoming.setInputFiles({...file,buffer:Buffer.from(JSON.stringify({...lesson,items:[...lesson.items,{chapter:'retired'}]}))})
        await expect(pad.getByText(/跳过 1 项/)).toBeVisible()
      } else await incoming.setInputFiles(file)
      await button(pad,'确认导入').click()
      const open=pad.locator('.carry-group a').first()
      await expect(open).toBeVisible()
      await incoming.setInputFiles(file)
      await expect(pad.getByText('新增 0 项 · 重复 '+lesson.items.length+' 项 · 跳过 0 项')).toBeVisible()
      await expect(button(pad,'确认导入')).toBeDisabled()
      await button(pad,'取消导入').click()
      expect(await pad.evaluate(k=>localStorage.getItem(k),exchange+'checklist:'+id)).toBe(list.toString())
      expect(await snapshot(pad)).toEqual(tabletBefore)
      await open.click()
      if(id==='c172') {
        if(await button(pad,'展开详细步骤').isVisible()) await button(pad,'展开详细步骤').click()
        await expect(pad.getByRole('list',{name:'本段操作步骤'})).toBeVisible()
      } else {
        await pad.locator('.guide-step summary').nth(1).click()
        await expect(pad.locator('.guide-step[open]')).toBeVisible()
      }
      await pad.close()
      await context.setOffline(true)
      pad=await context.newPage()
      expect((await pad.goto(home+'#carry/'+id))?.fromServiceWorker()).toBe(true)
      await pad.locator('.carry-group a').first().click()
      if(id==='c172') await expect(pad.getByRole('link',{name:'返回原课'})).toHaveAttribute('title','三维座舱需联网')
      await button(pad,'我卡住了').click()
      const dialog=pad.getByRole('dialog',{name:'记录疑问'})
      await dialog.getByRole('combobox',{name:'步骤'}).selectOption('2')
      await dialog.getByRole('combobox',{name:'现象'}).selectOption(issue)
      await button(pad,'保存疑问').click()
      await pad.getByRole('link',{name:'查看清单与疑问'}).click()
      await pad.getByRole('checkbox').first().check()
      const question=await download(pad,'导出练习疑问')
      expect(JSON.parse(question.toString())).toEqual({kind:'questions',version:1,aircraft:id,
        items:[{chapter:id==='c172'?'workshop/mfd-a':'power',step:2,issue}]})
      expect(await pad.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
      expect(models).toEqual([])
      if(old) expect(await pad.evaluate(k=>localStorage.getItem(k),exam)).toBe(legacy)
      const received={name:'questions.json',mimeType:'application/json',buffer:question}
      const upload=page.getByLabel('练习疑问文件')
      await upload.setInputFiles(received)
      await button(page,'取消导入').click()
      expect(await page.evaluate(k=>localStorage.getItem(k),exchange+'questions:'+id)).toBeNull()
      await upload.setInputFiles(received)
      await button(page,'确认导入').click()
      const practice=page.locator('.returned-question a')
      await expect(practice).toHaveCount(1)
      await upload.setInputFiles(received)
      await expect(page.getByText(/重复 1 项/)).toBeVisible()
      await expect(button(page,'确认导入')).toBeDisabled()
      await button(page,'取消导入').click()
      expect(await snapshot(page)).toEqual(before)
      const href=await practice.getAttribute('href')
      expect(href).toBe({c172:'#/cockpit/diagnostics/mfd-a/practice',a320:'#/locate-training/a320/ext-pwr/single','737':'#/cockpit/737/lookup/ground-available'}[id])
      await practice.click()
      await expect(page).toHaveURL(new URL(href!,page.url()).href)
      await expect(page.locator('main')).toBeVisible()
      if(id==='c172') await expect(page.getByRole('complementary',{name:'按现象排查'})).toContainText('单题补练')
      if(id==='a320') await expect(page.getByRole('heading',{name:'控件定位训练'})).toBeVisible()
      if(id==='737') await expect(page.getByRole('button',{name:'带到游戏练'})).toBeVisible()
      if(old) expect(await page.evaluate(k=>localStorage.getItem(k),exam)).toBe(legacy)
    } finally {await context.close()}
  })
}

test('空清单、错机型、旧步骤、拒存和预览后变化均不覆盖本机疑问',async({page})=>{
  await page.goto('/#/courses/companion/c172')
  const key=exchange+'questions:c172'
  const pick=page.getByLabel('练习疑问文件')
  const file=(aircraft='c172')=>({name:'questions.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({
    kind:'questions',version:1,aircraft,items:[{chapter:'3',step:7},{chapter:'retired'}]}))})
  await expect(button(page,'导出伴学清单')).toBeDisabled({timeout:3000})
  await pick.setInputFiles(file('737'))
  await expect(page.getByText(/文件机型与当前机型不符/)).toBeVisible()
  await pick.setInputFiles(file())
  await expect(page.getByText(/跳过 1 项/)).toBeVisible()
  const prior=JSON.stringify({kind:'questions',version:1,aircraft:'c172',items:[{chapter:'2'}]})
  await page.evaluate(([key,prior])=>localStorage.setItem(key,prior),[key,prior])
  await button(page,'确认导入').click()
  await expect(page.getByText(/请重新预览/)).toBeVisible()
  await pick.setInputFiles(file())
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('denied')}})
  await button(page,'确认导入').click()
  await expect(page.getByText(/浏览器拒绝写入/)).toBeVisible()
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(prior)
})

test('通信两卷的旧错项同时存在，单选 B 卷带到副屏，缺图仍能按原方向练习',async({page})=>{
  const key='learning-airplane-driving:c172-radio:v1'
  const history=JSON.stringify({total:2,passed:0,attempts:['comA','comB'].map((paper,date)=>({
    paper,date,passed:false,duration:1000,mistakes:['监听与发话']
  }))})
  await page.goto('/')
  await page.evaluate(([key,value])=>localStorage.setItem(key,value),[key,history])
  await page.getByRole('link',{name:'个人伴学清单'}).click()
  const view=page.getByRole('link',{name:/查看 通信 · B.*监听与发话/})
  const [cockpit]=await Promise.all([page.waitForEvent('popup'),view.click()])
  await cockpit.locator('.selected').getByRole('button',{name:'带到游戏练'}).click()
  await expect(cockpit.getByRole('dialog',{name:'带到游戏练'}).getByRole('link')).toHaveAttribute('href','/companion/#workshop/radio-b/step/3')
  await cockpit.keyboard.press('Escape')
  await cockpit.locator('.selected').getByRole('button',{name:'看工作原理'}).click()
  await expect(cockpit.getByRole('region',{name:'工作原理'})).toContainText('COM1 有 RX')
  await cockpit.close()
  await page.getByRole('checkbox',{name:/通信 · B.*监听与发话/}).check()
  const list=await download(page,'导出伴学清单')
  expect(JSON.parse(list.toString()).items).toEqual([{chapter:'workshop/radio-b',step:3,issue:'check'}])
  await page.setViewportSize({width:390,height:844})
  await page.route('**/c172-radio-b-*.webp',route=>route.abort())
  await page.goto('/companion/#carry/c172')
  await page.getByLabel('伴学清单文件').setInputFiles({name:'lesson.json',mimeType:'application/json',buffer:list})
  await button(page,'确认导入').click()
  await page.getByRole('link',{name:/第 3 步/}).click()
  await expect(page).toHaveURL(/#workshop\/radio-b\/step\/3$/)
  const step=page.getByRole('list',{name:'本段操作步骤'}).getByRole('listitem').nth(2)
  await expect(step).toBeFocused()
  await expect(step.getByRole('region',{name:'本段要点'})).toContainText('目标已现用就跳过换频')
  await expect(step).toContainText('COM 1')
  await expect(step).toContainText('MIC 2')
  await step.getByRole('button').click()
  await button(page,'仪表反馈').click()
  await expect(page.getByRole('dialog')).toContainText('可按文字核对')
  await page.keyboard.press('Escape')
  await button(page,'这段已核对').click()
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(history)
})

test('通信 B 换频从预览直达第二步，断网重开按段核对，带回同一步疑问',async({page,browser})=>{
  test.setTimeout(55000)
  await page.goto('/')
  await page.evaluate(()=>localStorage.setItem('learning-airplane-driving:c172-radio:v1',JSON.stringify({
    total:1,passed:0,attempts:[{paper:'comB',date:1,passed:false,duration:1000,mistakes:['通信换频']}]
  })))
  await page.goto('/#/courses/companion/c172')
  await page.getByRole('checkbox',{name:/通信 · B.*通信换频/}).check()
  const before=await snapshot(page)
  const preview=page.getByRole('region',{name:'清单预览'})
  await expect(preview).toContainText('保留 COM2 发话，用 COM1 加听')
  const path='/companion/#workshop/radio-b/step/2'
  await expect(preview.getByRole('link',{name:/第 2 步.*交换 COM1 两栏/})).toHaveAttribute('href',path)
  const list=await download(page,'导出伴学清单')
  expect(JSON.parse(list.toString()).items).toEqual([{chapter:'workshop/radio-b',step:2,issue:'check'}])

  const pad=await browser.newPage({viewport:{width:1024,height:768}})
  try {
    await pad.addInitScript(()=>Object.defineProperty(window,'speechSynthesis',{value:undefined}))
    await pad.goto(new URL('/companion/?pack=c172#carry/c172',page.url()).href)
    await pad.getByLabel('伴学清单文件').setInputFiles({name:'lesson.json',mimeType:'application/json',buffer:list})
    await button(pad,'确认导入').click()
    await pad.getByRole('link',{name:/第 2 步.*交换 COM1 两栏/}).click()
    await expect(pad).toHaveURL(new URL(path,page.url()).href)
    const row=pad.getByRole('list',{name:'本段操作步骤'}).getByRole('listitem').nth(1)
    await expect(row).toBeFocused()
    const summary=row.getByRole('region',{name:'本段要点'})
    await expect(summary).toBeInViewport({ratio:1})
    await expect(summary).toContainText(/MIC 2.*COM2 原现用.*上排.*COM1.*交换.*松开后 TX 消失.*发话台不符就停/)
    await expect(summary).toContainText('120.825 MHz 是课堂示例')
    await expect(row.getByRole('heading')).toBeInViewport({ratio:1})
    await button(pad,'夜读').click()
    await button(pad,'伴学工具').click()
    await button(pad,'朗读本段').click()
    await expect(pad.getByText('本机中文语音不可用')).toBeVisible()
    await expect(pad.getByText('本任务可离线阅读')).toBeVisible({timeout:18000})
    await pad.context().setOffline(true)
    await pad.setViewportSize({width:768,height:1024})
    expect((await pad.reload())?.fromServiceWorker()).toBe(true)
    await expect(summary).toBeInViewport({ratio:1})
    await expect(button(pad,'夜读')).toHaveAttribute('aria-pressed','true')
    for(const name of ['找不到','没看清']) {
      await button(pad,name).click()
      await expect(pad.getByLabel('查找步骤')).toHaveValue('交换 COM1 两栏')
      await expect(pad.getByRole('dialog').getByRole('img')).toHaveAttribute('src',/c172-radio-b-/)
      await pad.keyboard.press('Escape')
    }
    await expect(pad.getByText('已核对 0 / 1')).toBeVisible()
    await button(pad,'这段已核对').click()
    await expect(pad.getByText('已核对 1 / 1')).toBeVisible()
    await button(pad,'撤销本段核对').click()
    await expect(pad.getByText('已核对 0 / 1')).toBeVisible()
    await button(pad,'我卡住了').click()
    const dialog=pad.getByRole('dialog',{name:'记录疑问'})
    await expect(dialog.getByLabel('步骤')).toHaveValue('2')
    await dialog.getByLabel('现象').selectOption('state')
    await button(pad,'保存疑问').click()
    await pad.getByRole('link',{name:'查看清单与疑问'}).click()
    await pad.getByRole('checkbox').check()
    const question=await download(pad,'导出练习疑问')
    expect(JSON.parse(question.toString())).toEqual({kind:'questions',version:1,aircraft:'c172',
      items:[{chapter:'workshop/radio-b',step:2,issue:'state'}]})
    await page.getByLabel('练习疑问文件').setInputFiles({name:'question.json',mimeType:'application/json',buffer:question})
    await button(page,'确认导入').click()
    await expect(page.locator('.returned-question a')).toHaveAttribute('href','#/cockpit/drill/comB/com')
    expect(await snapshot(page)).toEqual(before)
  } finally {await pad.close()}
})

for(const [id,control,chapter,step,title,choices] of [
  ['c172','10','5',6,'供电',[[/纯黑/,'contrast/mfd/a'],[/SYSTEM SELF TEST/,'contrast/mfd/b']]],
  ['737','rtp','radio',1,'调台、换频与监听',[[/STANDBY/,'737/learn/avionics/radio-A'],[/ACTIVE/,'737/learn/avionics/radio-B']]],
  ['a320','ext-pwr','power',3,'冷舱与外电',[[/冷舱.*AVAIL/,'a320/learn/power/available'],[/APU GEN/,'a320/learn/power/apu']]],
  ['a320','rmp','radio',2,'电台换频',[[/接收关闭/,'a320/listen'],[/音量为零/,'a320/listen/volume']]]
] as const) {
  const rmp=control==='rmp'
  test(rmp?'a320 RMP 收藏整段带去隔离副屏，离线记录换频第 2 步，回电脑对照加听起点':
    id+' 收藏步骤带去隔离副屏，离线记下状态不同，回电脑对照操作、保持与没看清',async({page,browser})=>{
    test.setTimeout(55000)
    if(rmp) {
      await page.goto('/companion/#a320/rmp')
      await button(page,'收藏').click()
    } else {
      await page.goto('/')
      await page.evaluate(([id,control])=>localStorage.setItem('learning-airplane-driving:favorites:v1:'+id,JSON.stringify([control])),[id,control])
    }
    await page.goto('/#/courses/companion/'+id)
    await page.getByRole('checkbox').check()
    const list=await download(page,'导出伴学清单')
    if(rmp) expect(JSON.parse(list.toString())).toEqual({version:1,kind:'checklist',aircraft:id,items:[{chapter}]})
    const home=new URL('/companion/',page.url()).href
    const segment='/companion/#'+(id==='c172'?'':id+'/guide/')+chapter
    const path=segment+'/'+step
    const carry=rmp?'.carry-group a':'.carry-step'
    const context=await browser.newContext({viewport:{width:768,height:1024}})
    try {
      const online=await context.newPage()
      await online.goto(home+'?pack='+id+(id==='c172'?'':'#'+id+'/guide/seat'))
      await button(online,'伴学工具').click()
      await expect(online.getByLabel('离线内容')).toHaveValue(id)
      await expect(online.getByText('本任务可离线阅读')).toBeVisible({timeout:18000})
      await button(online,'清单与疑问').click()
      await online.getByLabel('伴学清单文件').setInputFiles({name:'lesson.json',mimeType:'application/json',buffer:list})
      await button(online,'确认导入').click()
      await expect(online.locator(carry)).toHaveAttribute('href',rmp?segment:path)
      await online.close()
      await context.setOffline(true)
      const pad=await context.newPage()
      expect((await pad.goto(home+'#carry/'+id))?.fromServiceWorker()).toBe(true)
      await pad.locator(carry).click()
      if(rmp) await pad.locator('.guide-step summary').nth(step-1).click()
      const detail=id==='c172'?pad.getByRole('list',{name:'本段操作步骤'}).getByRole('listitem').nth(step-1):pad.locator('.guide-step[open]')
      await expect(detail.getByText('原理',{exact:true})).toBeVisible()
      if(rmp) {
        await expect(pad).toHaveURL(new URL(path,home).href)
        await detail.getByRole('button',{name:'仪表反馈'}).click()
        await expect(detail.getByRole('img')).toHaveAttribute('src','/companion/air-a320-tuned.webp')
      }
      await expect.poll(()=>detail.getByRole('img').evaluate(image=>(image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
      await button(pad,'我卡住了').click()
      if(id==='c172') await button(pad,'手动记录疑问').click()
      const dialog=pad.getByRole('dialog',{name:'记录疑问'})
      await expect(dialog.getByLabel('步骤')).toHaveValue(String(step))
      await dialog.getByLabel('现象').selectOption('state')
      await button(pad,'保存疑问').click()
      await pad.getByRole('link',{name:'查看清单与疑问'}).click()
      await pad.getByRole('checkbox').check()
      const question=await download(pad,'导出练习疑问')
      expect(JSON.parse(question.toString())).toEqual({version:1,kind:'questions',aircraft:id,items:[{chapter,step,issue:'state'}]})
      const upload=page.getByLabel('练习疑问文件')
      const file={name:'question.json',mimeType:'application/json',buffer:question}
      await upload.setInputFiles(file)
      const preview=page.getByRole('region',{name:'导入预览'})
      await expect(preview).toContainText('新增 1 项 · 重复 0 项 · 跳过 0 项')
      await expect(preview).toContainText(title+' → 第 '+step+' 步')
      await button(page,'确认导入').click()
      const row=page.locator('.returned-question')
      await expect(row).toContainText('状态不同')
      if(rmp) {
        await upload.setInputFiles(file)
        await expect(preview).toContainText('新增 0 项 · 重复 1 项 · 跳过 0 项')
        await expect(button(page,'确认导入')).toBeDisabled()
        await button(page,'取消导入').click()
      }
      await row.getByRole('button',{name:'对照起点'}).click()
      const start=row.getByRole('link',{name:rmp?'开始短练':/开始带练/})
      for(const [name,route] of choices) {
        await row.getByRole('radio',{name}).check()
        await expect(start).toHaveAttribute('target','_blank')
        await expect(start).toHaveAttribute('href','#/cockpit/'+route)
      }
      await row.getByRole('radio',{name:/没看清/}).check()
      await expect(start).toHaveCount(0)
      if(rmp) await expect(row.locator('.practice-starts').getByRole('link')).toHaveCount(1)
      const original=row.getByRole('link',{name:'回原步'})
      await expect(original).toHaveAttribute('href',path)
      await expect(original).toHaveAttribute('target','_blank')
      const [guide]=await Promise.all([page.waitForEvent('popup'),original.click()])
      const unchecked=id==='c172'?'已核对 0 / 5':/已确认 0 \//
      await expect(guide.getByText(unchecked)).toBeVisible()
      if(rmp) await expect(guide).toHaveURL(new URL(path,home).href)
      await guide.close()
      await pad.locator(carry).click()
      await expect(pad.getByText(unchecked)).toBeVisible()
      if(id==='c172') {
        await button(pad,'核对并小结').click()
        await expect(pad.getByRole('heading',{name:'已核对 1 / 5 段'})).toBeVisible()
        await pad.getByRole('button',{name:/第 5 段/}).click()
        await button(pad,'查看全部段落').click()
        await button(pad,'撤销本段标记').click()
      } else {
        await button(pad,'确认本段').click()
        await expect(pad.getByText(/已确认 1 \//)).toBeVisible()
        await button(pad,'撤销本段确认').click()
      }
      await expect(pad.getByText(unchecked)).toBeVisible()
    } finally {await context.close()}
  })
}
