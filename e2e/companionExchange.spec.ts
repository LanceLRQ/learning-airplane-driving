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

for(const [id,issue,width,height] of [['c172','state',390,844],['a320','read',768,1024],['737','find',1024,768]] as const) {
  test(id+' 从真实错题导出、独立平板离线记疑问、电脑补练，保留原卷和自查',async({page,browser})=>{
    test.setTimeout(65000)
    page.on('dialog',dialog=>dialog.accept())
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
      const incoming=pad.getByLabel('伴学清单文件')
      const file={name:'lesson.json',mimeType:'application/json',buffer:list}
      await incoming.setInputFiles(file)
      await expect(button(pad,'取消导入')).toBeVisible()
      expect(await pad.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
      await button(pad,'取消导入').click()
      expect(await pad.evaluate(k=>localStorage.getItem(k),exchange+'checklist:'+id)).toBeNull()
      await incoming.setInputFiles(file)
      await button(pad,'确认导入').click()
      const open=pad.locator('.carry-group a').first()
      await expect(open).toBeVisible()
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
