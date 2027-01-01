import { readFile } from 'node:fs/promises'
import { expect, test, type Locator } from '@playwright/test'
import { sourceChecks } from '../src/companion/sourceChecks'

async function checkDownload(note:Locator,entry:string) {
  const item=sourceChecks.find(item=>item.aircraft+'-'+item.id===entry)!
  await expect(note.locator('summary')).toHaveText('依据与差异 · '+item.title)
  await expect(note.getByRole('list',{name:'本局核对单'}).getByRole('listitem')).toHaveText(item.pending)
  const page=note.page()
  const before=await page.evaluate(()=>JSON.stringify(localStorage))
  const [download]=await Promise.all([
    page.waitForEvent('download'),note.getByRole('button',{name:'下载核对单'}).click()
  ])
  expect(download.suggestedFilename()).toBe(entry+'-核对单.txt')
  const text=await readFile((await download.path())!,'utf8')
  const lines=text.split('\n')
  const model={c172:'默认轮式 C172 G1000',a320:'默认 iniBuilds A320neo','737':'默认客运型 737 MAX 8'}
  expect(lines[0]).toBe('MSFS 2024 模拟学习核对单 · '+model[item.aircraft]+' · '+item.title)
  expect(lines.filter(line=>line.startsWith('[ ] '))).toEqual(item.pending.map((q,i)=>'[ ] '+(i+1)+'. '+q))
  expect(lines).toContain('游戏核对状态：未实测')
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).toBe(before)
  return text
}

test('C172 对照四项各自的依据，切换后折叠，不改记录',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/companion/#coverage')
  const book=page.getByRole('dialog',{name:'控件与游戏对照'})
  const note=book.locator('.source-notes')
  await expect(book).toBeVisible()
  const before=await page.evaluate(()=>JSON.stringify(localStorage))
  for(const [title,entry,check,source] of [
    ['地面供电','c172-mfd-off',/BUS 2.*右屏启动.*ENT/,/PDF 28/],
    ['COM 换频','c172-com2',/COM ↔.*RX.*8.33/,/PDF 141/],
    ['取消临时直飞','c172-leg',/CLR.*MENU/,/PDF 217/],
    ['AP 断开','c172-disconnect',/AP DISC.*屏框 AP/,/PDF 451/]
  ] as const) {
    await book.getByRole('button',{name:title,exact:true}).click()
    await expect(note).not.toHaveAttribute('open')
    await note.locator('summary').click()
    await expect(note).toContainText(check)
    await expect(note.getByRole('link',{name:source})).toBeVisible()
    await expect(note).toContainText('同版本游戏尚待核实')
    await checkDownload(note,entry)
    expect(await book.locator('.topic-page').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true)
  }
  await book.getByRole('link',{name:'查自动驾驶断开键'}).click()
  const atlas=page.getByRole('dialog',{name:'控件图鉴'})
  await atlas.getByRole('button',{name:'自动驾驶断开键 · AP DISC'}).click()
  const card=atlas.locator('.source-notes')
  await card.locator('summary').click()
  await expect(card).toContainText('AP DISC')
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).toBe(before)
})

test('手机断网大字夜读，三机分段按本题展示依据和简化，不替用户确认',async({page,context})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/companion/#a320/guide/radio')
  await page.getByRole('button',{name:'伴学工具'}).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button',{name:'夜读'}).click()
  await page.getByRole('button',{name:'大字'}).click()
  for(const [path,cues,entry] of [
    ['a320/guide/radio',/ACP.*蓝灯.*白灯/,'a320-radio'],['a320/guide/code',/CLR.*旧码/,'a320-code'],
    ['a320/guide/power',/AVAIL.*ELEC/,'a320-power'],['a320/guide/apu',/AVAIL.*BLEED/,'a320-apu'],
    ['737/guide/power',/GRD POWER.*BAT/,'737-power'],['737/guide/apu',/APU GEN.*GEN OFF BUS/,'737-transfer'],
    ['737/guide/start',/CUTOFF.*GRD.*N2/,'737-start'],['737/guide/radio',/ACTIVE.*接收灯.*音量/,'737-radio'],
    ['workshop/mfd-b',/BUS 2.*ENT/],['workshop/com2-a',/MIC 1.*8.33/],
    ['workshop/radio-b',/通信 B 卷保留 MIC 2.*8.33/]
  ] as const) {
    await page.goto('/companion/#'+path)
    const note=page.locator(path.startsWith('workshop/')?'.source-notes':'.air-guide .source-notes')
    await note.locator('summary').click()
    await expect(note).toContainText(cues)
    await expect(note).toContainText(/网页已验证.*教学简化.*同版本游戏尚待核实/)
    await expect(note.getByRole('link').first()).toHaveAttribute('href',/^https:/)
    await expect(note).not.toContainText('游戏实测一致')
    if(entry) {
      await checkDownload(note,entry)
      await expect(page.getByRole('button',{name:'确认本段',exact:true})).toHaveAttribute('aria-pressed','false')
    } else await expect(page.getByRole('button',{name:'这段已核对'})).toBeVisible()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),path).toBe(0)
  }
})

for(const [aircraft,part,title] of [['a320','acp','ACP 收发提示'],['737','acp','VHF 2 收听']]) {
  test(aircraft+' 伴学卡片和座舱速查使用同一份 ACP 依据',async({page})=>{
    const note=page.locator('.source-notes')
    await page.goto('/companion/#'+aircraft+'/'+part)
    await note.locator('summary').click()
    await expect(note).toContainText(title)
    await expect(page.getByRole('heading',{name:'ACP',exact:true})).toBeVisible()
    const summary=await note.textContent()
    await page.goto('/companion/#'+aircraft+'/guide/radio')
    const airbus=aircraft==='a320'
    await expect(page.getByRole('heading',{name:airbus?'A320neo 伴学':'737 MAX 8 伴学'})).toBeVisible()
    const step=page.locator('.guide-step').nth(1)
    await step.locator('summary').click()
    await expect(step.locator('summary strong')).toHaveText(airbus?'RMP':'ACP')
    const picture=step.getByRole('img',{name:airbus?'RMP · 局部特写':'ACP · 局部特写'})
    await expect(picture).toHaveAttribute('src',airbus?'/companion/air-a320-radio.webp':'/companion/air-737-listen.webp')
    await picture.evaluate(image=>(image as HTMLImageElement).decode())
    await expect(step.locator('dl')).toContainText(airbus?/VHF2 左窗 124.100.*左 ACP.*保留 VHF 1/:/灯灭才按接收钮.*已开就保留.*发话仍在第一台/)
    const guide=page.locator('.air-guide .source-notes')
    await guide.locator('summary').click()
    expect(await guide.textContent()).toBe(summary)
    const text=await checkDownload(guide,aircraft+'-radio')
    expect(text).toMatch(airbus?/默认机 FAQ 写蓝灯，旧版 V2 手册写白灯/:/接收钮的按压和旋转.*VHF 1 MIC/)
    expect(text).not.toContain(airbus?'737 MAX':'A320neo')
    await page.goto('/#/cockpit/'+aircraft+'/lookup/'+part)
    await note.locator('summary').click()
    expect(await note.textContent()).toBe(summary)
  })
}

test('断网下载双屏供电核对单，保留原文、待核问题和空白记录，不确认段落',async({page,context})=>{
  await page.goto('/companion/#workshop/mfd-b')
  await page.getByRole('button',{name:'伴学工具'}).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
  await context.setOffline(true)
  await page.reload()
  const before=await page.evaluate(()=>JSON.stringify(localStorage))
  const note=page.locator('.source-notes')
  await note.locator('summary').click()
  await expect(note.getByRole('link').first()).toHaveAttribute('href',/^https:/)
  const text=await checkDownload(note,'c172-mfd-off')
  for(const part of ['右屏黑了','PDF 263 / 印刷 7-49','证据使用授权：\n','已验证范围与结论：\n']) expect(text).toContain(part)
  await expect(page.getByRole('button',{name:'这段已核对'})).toBeVisible()
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).toBe(before)
})
