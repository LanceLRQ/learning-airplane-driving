import { expect, test, type Page } from '@playwright/test'

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const card=(page:Page,model:string)=>page.getByRole('article').filter({hasText:model})

for(const [model,steps,answer] of [
  ['A320neo',[
    [']','BAT 1 · AUTO'],[']','BAT 2 · AUTO'],[']]','EXT PWR · AVAIL'],
    ['[','EXT PWR · ON'],[']','EXT PWR · ON'],[']','BAT 1 · 26.5 V'],[']','BAT 2 · 26.4 V'],[']','PFD · SELF TEST'],[']','SD · ELEC']
  ],'ON · EXT PWR'],
  ['737 MAX 8',[
    [']','护盖已合上 · BAT ON'],[']]','蓝灯亮'],['[','ON 请求'],
    [']]','左 TRANSFER BUS OFF · 灭'],[']','右 TRANSFER BUS OFF · 灭'],[']','机长 PFD · 姿态']
  ],'GRD PWR']
] as const) test(model+' 外电对照从未选用开始，按提示操作后点读设备与供电证据',async({page})=>{
  await page.goto('/#/hangar/compare')
  const panel=card(page,model)
  const action=await panel.locator('dd').nth(1).innerText()
  if(model==='A320neo') {
    expect.soft(action).toMatch(/BAT 1.*BAT 2.*AUTO.*AVAIL.*EXT PWR.*点读.*PFD.*SD.*预选.*ELEC/)
    expect.soft(action).not.toContain('中央台')
  } else expect.soft(action).toMatch(/BAT.*护盖.*点读.*GRD POWER AVAILABLE.*GRD PWR/)
  await panel.getByRole('link',{name:/进入/}).click()
  await expect(page.getByLabel('起始条件')).toHaveValue('available')
  const canvas=page.getByLabel(model+' 三维座舱')
  await expect(canvas).toBeVisible({timeout:15000})
  for(const [keys,result] of steps) {
    for(const key of keys) await canvas.press(key)
    await canvas.press('Enter')
    await expect(page.getByRole('status')).toContainText(result)
  }
  await button(page,answer).click()
  await expect(page.getByRole('status')).toContainText('核对通过')
  const aircraft=model==='A320neo'?'a320':'737'
  await expect.poll(()=>page.evaluate(id=>JSON.parse(localStorage.getItem('learning-airplane-driving:task:v1:'+id)!).href,aircraft))
    .toBe('#/cockpit/'+aircraft+'/learn/power/absent')
})

test('伴学断开对照直达空客 A 组，从两侧指引开始，分次核对 AP 和自动推力',async({page})=>{
  await page.goto('/companion/#compare/disconnect')
  const panel=card(page,'A320neo')
  expect.soft(await panel.locator('dd').nth(1).innerText()).toMatch(/点读.*右列.*接通.*AP1.*A\/THR.*点读.*侧杆.*复读.*推力.*机长 FD.*复读/)
  await panel.getByRole('link',{name:/进入/}).click()
  await expect(page.getByLabel('模式任务')).toHaveValue('manual')
  await expect(page.getByLabel('模式起点')).toHaveValue('A')
  const canvas=page.getByLabel('A320neo 三维座舱')
  await expect(canvas).toBeVisible({timeout:15000})
  for(const [view,x,y,reading] of [
    ['PFD',1080,158,'— · 1 FD 2 · —'],
    ['FCU',695,529,'AP1 · 按下'],['FCU',755,649,'A/THR · 按下'],
    ['PFD',1080,158,'AP1 · 1 FD 2 · A/THR 白'],
    ['侧杆',721,396,'AP DISC'],['PFD',1080,158,'— · 1 FD 2 · A/THR 白'],
    ['双发手柄',674,334,'A/THR DISC 1'],['EFIS',394,704,'FD · 按下'],
    ['PFD',1080,158,'— · - FD 2 · —']
  ] as const) {
    await button(page,view).click()
    await canvas.click({position:{x,y}})
    await expect(page.getByRole('status')).toContainText(reading)
  }
  await button(page,'AP 退出 · 仅右 FD · A/THR 退出').click()
  await expect(page.getByRole('status')).toContainText('核对通过')
})

test('航线与模式对照包含直达情景的准备动作和读回顺序',async({page})=>{
  await page.goto('/#/hangar/compare/plan')
  const action=async(model:string)=>card(page,model).locator('dd').nth(1).innerText()
  expect.soft(await action('A320neo')).toMatch(/BAT.*EXT PWR.*推进模拟.*点读 EFB.*F-PLN.*LAT REV.*点读.*ERASE.*点读.*INSERT/)
  expect.soft(await action('737 MAX 8')).toMatch(/BAT.*GRD PWR.*推进模拟.*RTE.*LEGS.*NEROT.*2L.*MOD.*ERASE.*EXEC/)
  await button(page,'模式确认').click()
  await expect(button(page,'模式确认')).toHaveAttribute('aria-pressed','true')
  expect.soft(await action('A320neo')).toMatch(/242°.*拉出.*推入.*点读.*播放仪表.*复读/)
  expect.soft(await action('737 MAX 8')).toMatch(/点读.*ND.*LNAV.*点读.*PFD.*090°.*推进模拟.*复读/)
  await button(page,'断开').click()
  await expect(button(page,'断开')).toHaveAttribute('aria-pressed','true')
  expect.soft(await action('737 MAX 8')).toMatch(/点读 PFD.*驾驶盘.*A\/P.*推力手柄.*A\/T.*闪灯.*PFD.*确认/)
})

test('737 航线段筛选清除外电详情，朗读恢复原步骤，保留段内选择',async({page})=>{
  const speech:string[]=[]
  page.on('console',m=>{if(m.text().startsWith('voice:')) speech.push(m.text().slice(6))})
  await page.addInitScript(()=>{
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {
      text:string
      constructor(text:string){this.text=text}
    }})
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[{name:'本机普通话',lang:'zh-CN',localService:true}],
      speak:(line:SpeechSynthesisUtterance)=>console.log('voice:'+line.text),cancel:()=>{}
    }})
  })
  await page.goto('/companion/#737/guide/plan/2')
  const list=page.getByRole('list',{name:'面板条目'})
  const title=page.getByRole('article').getByRole('heading')
  const external=list.getByRole('button',{name:/GRD PWR 地面电源开关/})
  await external.click()
  await expect(title).toHaveText('GRD PWR')
  const segment=button(page,'本段')
  await segment.click()
  await expect(external).toHaveCount(0)
  await expect.soft(title).toHaveText(await list.locator('strong').first().innerText())
  await expect.soft(page).toHaveURL(/#737\/guide\/plan\/2$/)
  await button(page,'伴学工具').click()
  await button(page,'朗读本段').click()
  await expect.poll(()=>speech[0]).toContain('按 LEGS，逐行核实原计划')
  await page.keyboard.press('Escape')
  await list.getByRole('button',{name:/LEGS 航段页/}).click()
  await expect(title).toHaveText('LEGS')
  await segment.click()
  await segment.click()
  await expect(title).toHaveText('LEGS')
  await expect(page).toHaveURL(/#737\/guide\/plan\/2\/legs$/)
})
