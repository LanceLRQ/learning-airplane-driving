import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

const prefix='learning-airplane-driving:'
const home=prefix+'home-aircraft'
const ground=prefix+'c172-ground:v1'
const quality=prefix+'display:c172:quality'
const exam=prefix+'737:exam:v1:modes-A:solo:42:historical'
const legacy='{"id":"modes-A","kind":"solo","actions":[],"date":42}'
const grade='{"total":1,"passed":0,"attempts":[{"paper":"stop","passed":false,"duration":15,"date":30,"mistakes":["停转"]}]}'

async function openBackup(page:Page,tablet=false) {
  await page.getByRole('button',{name:tablet?'伴学工具':'学习记录',exact:true}).click()
  await page.getByRole('button',{name:'本机备份与恢复',exact:true}).click()
  return page.getByRole('region',{name:'本机备份与恢复'})
}
async function choose(page:Page,entries:[string,string][]) {
  const buffer=Buffer.from(JSON.stringify({app:'learning-airplane-driving',version:1,entries}))
  await page.getByLabel('备份文件',{exact:true}).setInputFiles({name:'学院备份.json',mimeType:'application/json',buffer})
}

for(const old of [false,true]) test((old?'旧考卷':'空白档')+' 平板下载文件，桌面预览、取消、拒绝损坏文件，再恢复三机原始学习记录',async({page,browser})=>{
  await page.setViewportSize({width:820,height:1180})
  await page.goto('/companion/#flight')
  await page.evaluate(({home,ground,grade,exam,legacy,prefix})=>{
    localStorage.setItem(home,'737')
    localStorage.setItem(ground,grade)
    localStorage.setItem(exam,legacy)
    localStorage.setItem(prefix+'a320:power:apu','guided')
    localStorage.setItem(prefix+'737:companion:seat','1')
    localStorage.setItem('other-app','不可导出')
  },{home,ground,grade,exam,legacy,prefix})
  const tools=await openBackup(page,true)
  const [download]=await Promise.all([page.waitForEvent('download'),tools.getByRole('button',{name:'导出备份'}).click()])
  const content=await readFile((await download.path())!)
  expect(download.suggestedFilename()).toMatch(/\.json$/)
  expect(content.toString()).not.toContain('other-app')

  const clean=await browser.newContext()
  try {
    const dest=await clean.newPage()
    await dest.goto(new URL('/',page.url()).href)
    if(old) await dest.evaluate(({home,exam,legacy,quality})=>{
      localStorage.setItem(home,'c172')
      localStorage.setItem(exam,legacy)
      localStorage.setItem(quality,'standard')
      localStorage.setItem('other-app','保留')
    },{home,exam,legacy,quality})
    const before=await dest.evaluate(()=>({...localStorage}))
    const panel=await openBackup(dest)
    const file={name:'平板备份.json',mimeType:'application/json',buffer:content}
    const input=dest.getByLabel('备份文件',{exact:true})
    await input.setInputFiles(file)
    await expect(panel).toContainText(old?'新增 3 项，覆盖 1 项，相同 1 项':'新增 5 项，覆盖 0 项，相同 0 项')
    await expect(panel).toContainText('A320neo')
    await panel.getByRole('button',{name:'取消恢复'}).click()
    await expect(panel).toContainText('已取消恢复')
    expect(await dest.evaluate(()=>({...localStorage}))).toEqual(before)
    await input.setInputFiles(file)
    await expect(panel.getByRole('button',{name:'确认恢复'})).toBeEnabled()
    await input.setInputFiles({...file,buffer:content.subarray(0,-1)})
    await expect(panel).toContainText('无法解析备份 JSON 文件')
    await expect(panel.getByRole('button',{name:'确认恢复'})).toHaveCount(0)
    expect(await dest.evaluate(()=>({...localStorage}))).toEqual(before)
    await input.setInputFiles(file)
    await Promise.all([dest.waitForEvent('load'),panel.getByRole('button',{name:'确认恢复'}).click()])
    await expect(dest.getByRole('radio',{name:'737 MAX 8'})).toBeChecked()
    await dest.getByRole('button',{name:'学习记录',exact:true}).click()
    await expect(dest.getByRole('dialog',{name:'学习记录'})).toContainText('停转')
    expect(await dest.evaluate(()=>({...localStorage}))).toEqual({...before,...Object.fromEntries(JSON.parse(content.toString()).entries)})
    expect(await dest.evaluate(({exam,ground})=>[localStorage.getItem(exam),localStorage.getItem(ground)],{exam,ground})).toEqual([legacy,grade])
    await dest.goto(new URL('/#/courses/mistakes/737',page.url()).href)
    await expect(dest.locator('main')).toContainText('模式')
  } finally {await clean.close()}
})

test('新旧评分规则与旧书签混合恢复后，重开再导出保留逐键原文',async({page,context})=>{
  const entries:[string,string][]=[
    [exam,legacy],
    [prefix+'737:exam:v1:ground-B:retry:456:xyz','{ "id":"ground-B", "kind":"retry", "date":456, "actions":[], "rules":2 }'],
    [prefix+'task:v1:a320','{"href":"#/cockpit/a320/exam/modes-A","date":21,"label":"继续"}']
  ]
  await page.goto('/')
  await page.evaluate(({ground,grade})=>localStorage.setItem(ground,grade),{ground,grade})
  const panel=await openBackup(page)
  await choose(page,entries)
  await Promise.all([page.waitForEvent('load'),panel.getByRole('button',{name:'确认恢复'}).click()])
  await page.close()
  const next=await context.newPage()
  await next.goto('/')
  const tools=await openBackup(next)
  const [download]=await Promise.all([next.waitForEvent('download'),tools.getByRole('button',{name:'导出备份'}).click()])
  const saved=JSON.parse(await readFile(await download.path(),'utf8'))
  expect(saved.entries).toHaveLength(entries.length+1)
  expect(Object.fromEntries(saved.entries)).toEqual({...Object.fromEntries(entries),[ground]:grade})
})

test('拒绝未知键、预览期间的其他标签更新和第二项写入失败均保留原记录',async({page,context})=>{
  await page.goto('/')
  await page.evaluate(({home,quality,exam,legacy})=>{
    localStorage.setItem(home,'737')
    localStorage.setItem(quality,'standard')
    localStorage.setItem(exam,legacy)
  },{home,quality,exam,legacy})
  const panel=await openBackup(page)
  await choose(page,[[home,'c172'],[prefix+'a320:power:fake','solo']])
  await expect(panel).toContainText('未知记录键')
  const rows:[string,string][]=[[quality,'high'],[home,'a320'],[ground,grade]]
  await choose(page,rows)
  await expect(panel.getByRole('heading',{name:'恢复预览'})).toBeVisible()
  const other=await context.newPage()
  await other.goto('/')
  await other.evaluate(key=>localStorage.setItem(key,'c172'),home)
  await panel.getByRole('button',{name:'确认恢复'}).click()
  await expect(panel).toContainText('其他页面已更改记录')
  expect(await other.evaluate(({home,quality})=>[localStorage.getItem(home),localStorage.getItem(quality)],{home,quality})).toEqual(['c172','standard'])

  await choose(page,rows)
  await expect(panel.getByRole('heading',{name:'恢复预览'})).toBeVisible()
  await page.evaluate(key=>{
    const write=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){if(k===key) throw new DOMException('存储已满','QuotaExceededError');write.call(this,k,v)}
  },ground)
  await panel.getByRole('button',{name:'确认恢复'}).click()
  await expect(panel).toContainText('已撤回本次恢复')
  expect(await other.evaluate(({home,quality,ground})=>[localStorage.getItem(home),localStorage.getItem(quality),localStorage.getItem(ground)],{home,quality,ground})).toEqual(['c172','standard',null])
  expect(await other.evaluate(k=>localStorage.getItem(k),exam)).toBe(legacy)
})

test('Chrome 实际填满存储后仍能预览，恢复失败时保留覆盖前的值',async({page})=>{
  await page.goto('/')
  await page.evaluate(key=>{
    localStorage.setItem(key,'a320')
    for(let i=0;;i++) {
      try {localStorage.setItem('quota-'+i,'x'.repeat(65536))}
      catch(error){if(error instanceof DOMException && error.name==='QuotaExceededError') break;throw error}
    }
  },home)
  const count=await page.evaluate(()=>localStorage.length)
  const panel=await openBackup(page)
  const task=prefix+'task:v1:737'
  await choose(page,[[home,'737'],[task,JSON.stringify({href:'#/cockpit/737/exam/ground-A',label:'学'.repeat(131072),date:10})]])
  await expect(panel).toContainText('新增 1 项，覆盖 1 项')
  await panel.getByRole('button',{name:'确认恢复'}).click()
  await expect(panel).toContainText('已撤回本次恢复')
  expect(await page.evaluate(({home,task})=>[localStorage.length,localStorage.getItem(home),localStorage.getItem(task)],{home,task})).toEqual([count,'a320',null])
})

for(const model of ['a320','737']) {
  test(model+' 平板恢复到导入的阅读位置，另一标签能独立切换阅读偏好',async({page,context})=>{
    const last=prefix+model+':companion:last',pref=prefix+'companion:'+model+':reading'
    const path='/companion/#'+model+'/guide/power/1'
    await page.goto(path)
    const other=await context.newPage()
    await other.goto(path)
    const tool=await openBackup(page,true)
    await choose(page,[[last,'guide/power/3'],[pref,'nightlarge']])
    await Promise.all([page.waitForEvent('load'),tool.getByRole('button',{name:'确认恢复'}).click()])
    await expect(page).toHaveURL(new RegExp(model+'/guide/power/3$'))
    expect(await page.evaluate(k=>localStorage.getItem(k),last)).toBe('guide/power/3')
    await expect(other.getByRole('button',{name:'夜读'})).toHaveAttribute('aria-pressed','true')
    const large=other.getByRole('button',{name:'大字'})
    await expect(large).toHaveAttribute('aria-pressed','true')
    await large.click()
    await expect(page.getByRole('button',{name:'大字'})).toHaveAttribute('aria-pressed','false')
    expect(await other.evaluate(k=>localStorage.getItem(k),pref)).toBe('night')
  })
}

test('在其他机型毕业页恢复，重新打开后保留备份中的首页机型',async({page})=>{
  await page.goto('/#/path/graduation/a320')
  const panel=await openBackup(page)
  await choose(page,[[home,'737']])
  await Promise.all([page.waitForEvent('load'),panel.getByRole('button',{name:'确认恢复'}).click()])
  await expect(page.getByRole('heading',{name:'737 MAX 8 复习与毕业考核'})).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('radio',{name:'737 MAX 8'})).toBeChecked({timeout:2500})
})

test('三机收藏从备份恢复，不动本机已存在的考核记录',async({page})=>{
  await page.goto('/')
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[ground,grade])
  const panel=await openBackup(page)
  const entries:[string,string][]=[['c172','Alt'],['a320','ext-pwr'],['737','grd-pwr']].map(([model,id])=>[prefix+'favorites:v1:'+model,JSON.stringify([id])])
  await choose(page,entries)
  await expect(panel).toContainText('新增 3 项')
  await Promise.all([page.waitForEvent('load'),panel.getByRole('button',{name:'确认恢复'}).click()])
  for(const [key,raw] of [...entries,[ground,grade]]) expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(raw)
})
