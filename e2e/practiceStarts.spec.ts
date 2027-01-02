import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import type { Item } from '../src/companion/exchange'
import type { Aircraft } from '../src/homeStudy'

async function importQuestions(page:Page,aircraft:Aircraft,items:Item[]) {
  await page.goto('/#/courses/companion/'+aircraft)
  await page.getByLabel('练习疑问文件').setInputFiles({
    name:'questions.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({kind:'questions',version:1,aircraft,items}))
  })
  await page.getByRole('button',{name:'确认导入'}).click()
  const rows=page.locator('.returned-question')
  await expect(rows).toHaveCount(items.length)
  return rows
}

test('A320neo 仅换频第二步的状态疑问可对照加听，没看清时仍能查 RMP 和回原步',async({page})=>{
  const rows=await importQuestions(page,'a320',[
    {chapter:'radio',step:2,issue:'state'},{chapter:'radio',step:1,issue:'state'},
    {chapter:'radio',issue:'state'},{chapter:'radio',step:2,issue:'read'}
  ])
  const row=rows.first()
  await expect(rows.getByRole('button',{name:'对照起点'})).toHaveCount(1)
  const expand=row.getByRole('button',{name:'对照起点'})
  await expand.click()
  await expect(row.getByRole('radio',{checked:true})).toHaveCount(0)
  await expect(row.getByRole('group')).toHaveAccessibleName(/VHF 2.*ACTIVE/)
  const practice=row.getByRole('link',{name:'开始短练'})
  await expect(practice).toHaveCount(0)
  for(const width of [1280,390]) {
    await page.setViewportSize({width,height:800})
    await row.getByRole('radio',{name:/接收关闭/}).check()
    await expect(row).toContainText('VHF 1')
    await expect(row).toContainText('124.100 / 125.700')
    await expect(practice).toHaveAttribute('href','#/cockpit/a320/listen')
    await expect(practice).toHaveAttribute('target','_blank')
    await row.getByRole('radio',{name:/音量为零/}).check()
    await expect(practice).toHaveAttribute('href','#/cockpit/a320/listen/volume')
    await expect(row).toContainText('短练不改续学书签')
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await row.getByRole('radio',{name:/没看清/}).check()
    await expect(practice).toHaveCount(0)
    await expect(row).not.toContainText('短练不改续学书签')
    await expect(row.getByRole('link')).toHaveCount(2)
    await expect(row.getByRole('link',{name:/查卡.*RMP/})).toHaveAttribute('href','#/cockpit/a320/lookup/rmp')
    await expect(row.getByRole('link',{name:'回原步'})).toHaveAttribute('href','/companion/#a320/guide/radio/2')
  }
  const original=row.getByRole('link',{name:'回原步'})
  const [guide]=await Promise.all([page.waitForEvent('popup'),original.click()])
  await expect(guide).toHaveURL(/#a320\/guide\/radio\/2$/)
  await expect(guide.locator('.guide-step[open] summary')).toContainText('2')
  await expect(guide.getByRole('button',{name:'确认本段'})).toHaveAttribute('aria-pressed','false')
  await guide.close()
  await expect(original).toBeFocused()
  await expect(row.getByRole('radio',{name:/没看清/})).toBeChecked()
  await expand.click()
  await expand.click()
  await expect(row.getByRole('radio',{checked:true})).toHaveCount(0)
})

test('A320neo 加听短练完成、重试和关闭后保留原行选择、暂停的换频现场与最新书签',async({page,context})=>{
  test.setTimeout(60000)
  await page.goto('/#/cockpit/a320/exam/ground-A')
  await page.locator('.air-question button').first().click()
  await page.getByRole('button',{name:'交卷复盘'}).click()
  await expect(page.locator('.exam-report')).toContainText('独立未通过')
  const papers=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)
    .filter(([key])=>key.startsWith('learning-airplane-driving:a320:exam:v1:'))))
  const before=await papers()
  expect(Object.keys(before)).toHaveLength(1)

  await page.goto('/#/cockpit/a320/learn/avionics/radio-B')
  const canvas=page.getByLabel('A320neo 三维座舱')
  const status=page.getByRole('status')
  await expect(canvas).toBeVisible({timeout:15000})
  await page.getByRole('button',{name:'RMP',exact:true}).click()
  await canvas.click({position:{x:470,y:439}})
  await page.getByRole('button',{name:'左转'}).click()
  await canvas.click({position:{x:928,y:531}})
  const reading='VHF2 · 125.700 / 124.125'
  await expect(status).toContainText(reading)
  await page.getByRole('button',{name:'暂停'}).click()
  await expect(status).toContainText('已暂停')
  const key='learning-airplane-driving:task:v1:a320'
  const bookmark=()=>page.evaluate(key=>localStorage.getItem(key),key)
  let saved=await bookmark()
  expect(saved).toContain('/avionics/radio-B')

  const list=await context.newPage()
  const row=await importQuestions(list,'a320',[{chapter:'radio',step:2,issue:'state'}])
  await row.getByRole('button',{name:'对照起点'}).click()
  const start=row.getByRole('link',{name:'开始短练'})
  for(const [name,initial,action] of [
    [/接收关闭/,'接收关闭 · 机内音量 1','切换接收'],
    [/音量为零/,'接收已开 · 机内音量 0','调高音量']
  ] as const) {
    const choice=row.getByRole('radio',{name})
    await choice.check()
    const [deck]=await Promise.all([list.waitForEvent('popup'),start.click()])
    const seat=deck.getByLabel('A320neo 三维座舱')
    const result=deck.getByRole('complementary',{name:'加听 VHF 2'}).getByRole('status')
    await expect(seat).toBeVisible({timeout:15000})
    for(const text of ['ACTIVE 124.100','STBY/CRS 125.700',initial]) {
      await seat.press(']')
      await seat.press('Enter')
      await expect(result).toContainText(text)
    }
    expect(await bookmark()).toBe(saved)
    if(action==='调高音量') {
      saved=JSON.stringify({href:'#/cockpit/a320/exam/modes-B',label:'模式纠错 B',date:Date.now()})
      await list.evaluate(([key,value])=>localStorage.setItem(key,value),[key,saved])
    }
    await deck.getByRole('button',{name:action}).click()
    await seat.press('Enter')
    await expect(result).toContainText('接收已开 · 机内音量 1')
    // 复读当前接收旋钮、VHF 1 发射键和 ACTIVE 窗。
    for(const key of ['Enter',']','Enter','[','[','[','Enter']) await seat.press(key)
    await deck.getByRole('button',{name:'核对本段'}).click()
    await expect(result).toContainText('自己完成')
    await expect(status).toContainText('已暂停')
    expect(await bookmark()).toBe(saved)
    await deck.getByRole('button',{name:'本段再来'}).click()
    await expect(deck.getByRole('button',{name:'核对本段'})).toBeVisible()
    await deck.close()
    await expect(start).toBeFocused()
    await expect(choice).toBeChecked()
    await expect(status).toContainText('已暂停')
    expect(await bookmark()).toBe(saved)
    expect(await papers()).toEqual(before)
  }
  await page.getByRole('button',{name:'继续练习'}).click()
  await canvas.click({position:{x:985,y:313}})
  await expect(status).toHaveText('STBY/CRS · '+reading)
  expect(await bookmark()).toBe(saved)
})

test('737 同一条调台疑问可重选三种起点，进舱手选 VHF 2 再按两窗与接收状态完成',async({page})=>{
  test.setTimeout(75000)
  const rows=await importQuestions(page,'737',[1,2,undefined].map(step=>({chapter:'radio',step,issue:'state'})))
  const row=rows.first()
  const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true})
  const start=row.getByRole('link',{name:'开始带练'})
  const bookmark=()=>page.evaluate(()=>localStorage.getItem('learning-airplane-driving:task:v1:737'))
  await expect(row.getByRole('link')).toHaveAttribute('href','#/cockpit/737/learn/avionics/radio-A')
  await expect(rows.nth(1).getByRole('link')).toHaveAttribute('href','#/cockpit/737/learn/avionics/radio-B')
  await expect(rows.last().getByRole('link')).toHaveAttribute('href','#/cockpit/737/lookup/rtp')
  await expect(row.getByRole('button',{name:'对照起点'})).toBeVisible()
  await row.getByRole('button',{name:'对照起点'}).click()
  await expect(start).toHaveCount(0)
  for(const [name,id,active,standby,target,answer,next] of [
    ['STANDBY','radio-A','121.900','124.250','124.250','121.900','radio-B'],
    ['ACTIVE','radio-B','123.850','121.900','123.850','接收钮未选','radio-C'],
    ['两窗','radio-C','121.900','123.225','124.250','STANDBY','atc-A']
  ]) {
    const saved=await bookmark()
    await row.getByRole('radio',{name}).check()
    await expect(row).toContainText(target)
    await expect(row).toContainText('VHF 1')
    await expect(row).toContainText('书签')
    const href='#/cockpit/737/learn/avionics/'+id
    await expect(start).toHaveAttribute('href',href)
    expect(await bookmark()).toBe(saved)
    const [deck]=await Promise.all([page.waitForEvent('popup'),start.click()])
    const canvas=deck.getByLabel('737 MAX 8 三维座舱')
    const tap=async(x:number,y:number,value:string)=>{
      await canvas.click({position:{x,y}})
      await expect(deck.getByRole('status')).toContainText(value)
    }
    const click=(label:string)=>button(deck,label).click()
    await expect(deck.getByLabel('航电情景')).toHaveValue(id,{timeout:15000})
    await expect.poll(bookmark).toContain(href)
    await click('RTP')
    await tap(416,343,'118.100')
    await tap(1104,343,'119.450')
    await tap(760,456,'灭')
    await tap(760,507,'VHF 2')
    await tap(760,456,'亮')
    await tap(416,343,active)
    await tap(1104,343,standby)
    await click('ACP')
    await click('点读')
    await tap(482,364,id==='radio-C'?'监听':'接收关闭')
    await click('自动')
    await click('RTP')
    if(id==='radio-C') {
      await tap(1090,597,'124.225')
      await tap(1212,603,target)
    }
    if(id!=='radio-B') await tap(760,342,'换频')
    await tap(416,343,target)
    await click('ACP')
    if(id!=='radio-C') await tap(482,364,'监听')
    await click('点读')
    await tap(482,364,'音量')
    await click(answer)
    await expect(deck.getByRole('status')).toContainText('核对通过')
    await expect.poll(bookmark).toContain('/avionics/'+next)
    await deck.close()
    await expect(start).toBeFocused()
  }
  await row.getByRole('radio',{name:/没看清/}).check()
  await expect(start).toHaveCount(0)
  await expect(row.getByRole('link',{name:'回原步'})).toHaveAttribute('href','/companion/#737/guide/radio/1')
  await rows.nth(1).getByRole('button',{name:'对照起点'}).click()
  await expect(row.getByRole('radio')).toHaveCount(0)
  await expect(page.getByRole('radio',{checked:true})).toHaveCount(0)
})

test('C172 供电只对照右屏，黑屏与自检从不同机况开始，专项换组后仍回原步',async({page})=>{
  const rows=await importQuestions(page,'c172',[
    {chapter:'5',step:6,issue:'state'},{chapter:'5',issue:'state'},
    {chapter:'workshop/mfd-b',step:2,issue:'state'},{chapter:'5',step:7,issue:'state'}
  ])
  const row=rows.first()
  await expect(rows.last().getByRole('button')).toHaveCount(0)
  await expect(rows.last().getByRole('link')).toHaveAttribute('href','#/cockpit/drill/cold/5')
  await expect(rows.nth(1).getByRole('button',{name:/右屏/})).toBeVisible()
  const before=await page.evaluate(()=>({...localStorage}))
  await row.getByRole('button',{name:/对照起点/}).click()
  await expect(row).toContainText('停机')
  const lesson=row.getByRole('link',{name:/开始/})
  for(const [label,side,title] of [[/纯黑/,'a',/指认.*BAT/],[/SYSTEM SELF TEST/,'b',/点读右屏/]] as const) {
    await row.getByRole('radio',{name:label}).check()
    await expect(lesson).toHaveAttribute('href','#/cockpit/contrast/mfd/'+side)
    const [deck]=await Promise.all([page.waitForEvent('popup'),lesson.click()])
    await expect(deck.getByRole('complementary',{name:'按现象对照'}).locator('.ground h3')).toHaveText(title,{timeout:15000})
    await deck.close()
  }
  for(const name of [/确认提示/,/没看清/]) {
    await row.getByRole('radio',{name}).check()
    await expect(lesson).toHaveCount(0)
    await expect(row.getByRole('link',{name:'回原步'})).toHaveAttribute('href','/companion/#5/6')
  }
  const original=rows.nth(2)
  await original.getByRole('button',{name:/对照起点/}).click()
  await original.getByRole('radio',{name:/纯黑/}).check()
  await expect(original.getByRole('link').first()).toHaveAttribute('href','#/cockpit/diagnostics/mfd-b/practice')
  const [other]=await Promise.all([page.waitForEvent('popup'),original.getByRole('link',{name:/换个起点练/}).click()])
  await expect(other).toHaveURL(/contrast\/mfd\/a$/)
  await expect(other.getByRole('complementary',{name:'按现象对照'})).toContainText('A 组',{timeout:15000})
  await other.close()
  expect(await page.evaluate(()=>({...localStorage}))).toEqual(before)
  const [guide]=await Promise.all([page.waitForEvent('popup'),original.getByRole('link',{name:'回原步'}).click()])
  await expect(guide).toHaveURL(/#workshop\/mfd-b\/step\/2$/)
  await expect(guide.getByRole('list',{name:'本段操作步骤'}).getByRole('listitem').nth(1)).toBeFocused()
  await guide.close()
})

test('A320neo 外电同一步分清冷舱、地勤未接与 APU 供电，读灯和查卡不切源',async({page})=>{
  test.setTimeout(60000)
  const rows=await importQuestions(page,'a320',[3,2,1,undefined].map(step=>({chapter:'power',step,issue:'state'})))
  await expect(rows.nth(2).getByRole('button')).toHaveCount(0)
  const row=rows.first()
  await row.getByRole('button',{name:'对照起点'}).click()
  const start=row.getByRole('link',{name:'开始带练'})
  for(const [name,id] of [[/冷舱.*AVAIL/,'available'],[/地面电源/,'absent'],[/APU GEN/,'apu']] as const) {
    await row.getByRole('radio',{name}).check()
    await expect(start).toHaveAttribute('href','#/cockpit/a320/learn/power/'+id)
    const [deck]=await Promise.all([page.waitForEvent('popup'),start.click()])
    const click=(label:string)=>deck.getByRole('button',{name:label,exact:true}).click()
    const tap=async(x:number,y:number,value:string)=>{
      await deck.getByLabel('A320neo 三维座舱').click({position:{x,y}})
      await expect(deck.getByRole('status')).toContainText(value)
    }
    await expect(deck.getByLabel('起始条件')).toHaveValue(id,{timeout:15000})
    await click('电源近看')
    await click('辨认控件')
    await deck.getByRole('searchbox').fill('EXT PWR')
    await click('EXT PWR · 外接电源')
    await click('回到练习')
    await expect(deck.getByText('操作记录 · 0')).toBeVisible()
    await tap(931,555,id==='absent'?'灯灭':'AVAIL')
    await click('PFD')
    await tap(760,481,id==='apu'?'SELF TEST':'无可读显示')
    await click('电源近看')
    if(id!=='apu') {
      await tap(715,360,'BAT 1 · AUTO')
      await tap(811,361,'BAT 2 · AUTO')
      if(id==='absent') {
        await click('请求 GPU')
        await tap(931,555,'AVAIL')
      }
      await tap(935,621,'EXT PWR · ON')
    }
    await tap(571,359,'26.5 V')
    await tap(947,363,'26.4 V')
    await tap(931,555,id==='apu'?'AVAIL':'ON')
    await click('PFD')
    await tap(760,481,'SELF TEST')
    await click('SD')
    await tap(760,481,'SD · ELEC')
    await click(id==='apu'?'AVAIL · APU GEN':'ON · EXT PWR')
    await expect(deck.getByRole('status')).toHaveText('核对通过')
    await deck.close()
  }
  await row.getByRole('radio',{name:/没看清/}).check()
  await expect(start).toHaveCount(0)
  await expect(row.getByRole('link',{name:'回原步'})).toHaveAttribute('href','/companion/#a320/guide/power/3')
})

const firstRadio:Item={chapter:'radio',step:1,issue:'state'}
const secondRadio:Item={chapter:'radio',step:2,issue:'state'}
const radioFile=(items:Item[])=>JSON.stringify({kind:'questions',version:1,aircraft:'737',items})
const replaceRadio=(page:Page,items:Item[])=>page.evaluate(raw=>
  localStorage.setItem('learning-airplane-driving:exchange:v1:questions:737',raw),radioFile(items))

test('737 拒存时从原带练后退，重排仍回同一步同一类别，原项移除后回清单',async({page,context})=>{
  const legacy={chapter:'radio',step:1}
  const rows=await importQuestions(page,'737',[legacy,firstRadio,secondRadio])
  const origin=rows.filter({hasText:/状态不同.*第 1 步/}).getByRole('link')
  await expect(rows.first().getByRole('link')).toHaveAttribute('href','#/cockpit/737/learn/avionics/radio-A')
  await expect(rows.first().getByRole('button')).toHaveCount(0)
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('拒存')}})
  await origin.press('Enter')
  await expect(page.getByLabel('航电情景')).toHaveValue('radio-A',{timeout:15000})
  const other=await context.newPage()
  await other.goto('/')
  await replaceRadio(other,[legacy,secondRadio,firstRadio])
  await page.goBack()
  await expect(origin).toBeFocused()
  await page.goForward()
  await expect(page.getByLabel('航电情景')).toHaveValue('radio-A',{timeout:15000})
  await replaceRadio(other,[legacy,secondRadio])
  await page.goBack()
  await expect(rows).toHaveCount(2)
  await expect(page.getByRole('heading',{name:'从游戏带回的疑问'})).toBeFocused()
})

test('737 另一页导入时保留待确认的预览，移除展开项后焦点回清单',async({page,context})=>{
  const rows=await importQuestions(page,'737',[firstRadio])
  await page.getByLabel('练习疑问文件').setInputFiles({
    name:'questions.json',mimeType:'application/json',buffer:Buffer.from(radioFile([secondRadio]))
  })
  const confirm=page.getByRole('button',{name:'确认导入'})
  await expect(confirm).toBeEnabled()
  const other=await context.newPage()
  await importQuestions(other,'737',[firstRadio,secondRadio])
  await expect(rows).toHaveCount(2)
  await confirm.click()
  await expect(page.getByText(/本机伴学记录已更改，请重新预览/)).toBeVisible()
  await rows.first().getByRole('button',{name:'对照起点'}).click()
  await rows.first().getByRole('radio',{name:'两窗'}).check()
  await replaceRadio(other,[secondRadio])
  await expect(rows).toHaveCount(1)
  await expect(rows).toContainText('第 2 步')
  await expect(page.getByRole('heading',{name:'从游戏带回的疑问'})).toBeFocused()
  await replaceRadio(other,[secondRadio,firstRadio])
  await expect(rows).toHaveCount(2)
  await expect(page.getByRole('radio')).toHaveCount(0)
})

test('737 整段与单步分别换组、收起和切机，回原段不补步号，续学仍指向原考题',async({page})=>{
  const rows=await importQuestions(page,'737',[{chapter:'radio',issue:'state'},secondRadio])
  const key='learning-airplane-driving:task:v1:737'
  const mark=JSON.stringify({href:'#/cockpit/737/exam/modes-B',label:'模式纠错 B',date:7})
  await page.evaluate(([key,mark])=>localStorage.setItem(key,mark),[key,mark])
  const toggle=rows.getByRole('button',{name:'对照起点'})
  await toggle.first().click()
  await rows.first().getByRole('radio',{name:'ACTIVE'}).check()
  await rows.first().getByRole('radio',{name:'两窗'}).check()
  await expect(rows.first()).toContainText(/新标签页.*共用.*书签/)
  const [guide]=await Promise.all([page.waitForEvent('popup'),rows.first().getByRole('link',{name:'回原段'}).click()])
  await expect(guide).toHaveURL(/#737\/guide\/radio$/)
  await expect(guide.getByLabel('伴学段落')).toHaveValue('radio')
  await guide.close()
  await toggle.last().click()
  await rows.last().getByRole('radio',{name:'STANDBY'}).check()
  await rows.last().getByRole('radio',{name:'ACTIVE'}).check()
  await toggle.last().click()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await toggle.last().click()
  await expect(page.getByRole('radio',{checked:true})).toHaveCount(0)
  await rows.last().getByRole('radio',{name:'两窗'}).check()
  await page.getByLabel('机型').selectOption('a320')
  await expect(rows).toHaveCount(0)
  await page.goBack()
  await expect(rows).toHaveCount(2)
  await expect(page.getByRole('radio')).toHaveCount(0)
  expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(mark)
})

test('座舱资源不可用时原步仍可查，下载的核对单不能作为练习疑问导入',async({page,context})=>{
  const row=await importQuestions(page,'737',[firstRadio])
  await row.getByRole('button',{name:'对照起点'}).click()
  await row.getByRole('radio',{name:'两窗'}).check()
  await context.route('**/*.glb*',route=>route.abort())
  const start=row.getByRole('link',{name:'开始带练'})
  const [lesson]=await Promise.all([page.waitForEvent('popup'),start.click()])
  await expect(lesson.getByRole('alert').first()).toBeVisible({timeout:15000})
  await lesson.close()
  await expect(start).toBeFocused()
  const [guide]=await Promise.all([page.waitForEvent('popup'),row.getByRole('link',{name:'回原步'}).click()])
  await expect(guide).toHaveURL(/#737\/guide\/radio\/1$/)
  const note=guide.locator('.air-guide .source-notes')
  await note.locator('summary').click()
  await expect(note).toContainText('同版本游戏尚待核实')
  const [file]=await Promise.all([guide.waitForEvent('download'),note.getByRole('button',{name:'下载核对单'}).click()])
  await page.getByLabel('练习疑问文件').setInputFiles({name:file.suggestedFilename(),mimeType:'text/plain',buffer:await readFile(await file.path())})
  await expect(page.getByText(/无法解析伴学文件/)).toBeVisible()
  await expect(page.getByRole('button',{name:'确认导入'})).toHaveCount(0)
  await expect(start).toHaveAttribute('href','#/cockpit/737/learn/avionics/radio-C')
  await guide.close()
})
