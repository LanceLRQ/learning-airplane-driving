import { expect, test, type Page } from '@playwright/test'
import { savedOutsideTask } from './savedOutsideTask'

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const send=(page:Page)=>button(page,'带到游戏练')
async function checkGuide(page:Page,...paths:string[]) {
  await send(page).click()
  const dialog=page.getByRole('dialog',{name:'带到游戏练'})
  for(const path of paths) await expect(dialog.locator('a[href$="/companion/#'+path+'"]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
}

test('C172 启动考核只在提交后提供启动和判读，不改变成绩',async({page})=>{
  await page.goto('/#/cockpit')
  await button(page,'独立考核').click()
  await button(page,'开始考核').click()
  await expect(send(page)).toHaveCount(0)
  await button(page,'提交考核').click()
  await button(page,'确认交卷').click()
  await expect(page.getByText('未通过',{exact:true})).toBeVisible()
  const before=await savedOutsideTask(page,'c172')
  await checkGuide(page,'3','4')
  expect(await savedOutsideTask(page,'c172')).toEqual(before)
  await button(page,'重新考核').click()
  await expect(send(page)).toHaveCount(0)
})

test('C172 点火钥匙卡指向带转步骤，查阅不操作实物',async({page})=>{
  await page.goto('/#/cockpit/locate/33')
  await expect(page.getByRole('heading',{name:'点火钥匙'})).toBeVisible()
  await checkGuide(page,'3/7')
  await expect(button(page,'操作回放')).toBeDisabled()
})

test('C172 恢复双屏后定位黑屏排查，再次失电时收起课后入口',async({page})=>{
  await page.goto('/#/cockpit')
  await page.getByLabel('地面练习').selectOption('mfd-off')
  await expect(send(page)).toHaveCount(0)
  for(const goal of ['让右屏获得电力','确认仪表换到右屏','检查电流方向']) {
    await expect(page.locator('.ground h2')).toHaveText(goal,{timeout:9000})
    await button(page,'找位置').click()
    const pin=page.locator('.pin')
    await expect(pin).toBeVisible()
    const box=(await pin.boundingBox())!
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
  }
  await expect(page.locator('.ground h2')).toHaveText('双屏已恢复')
  await checkGuide(page,'workshop/mfd-a')
  await button(page,'航电汇流条 2 BUS 2').click()
  await expect(send(page)).toHaveCount(0)
})

test('C172 校表复盘定位综合伴学中的主表气压步骤',async({page})=>{
  await page.goto('/#/cockpit/c172/exam/altA')
  await button(page,'提交考核').click()
  await button(page,'确认交卷').click()
  await checkGuide(page,'workshop/turnaround/setup/step/4')
})

test('C172 诊断交卷后定位到当前 B 组',async({page})=>{
  await page.goto('/#/cockpit/diagnostics/mfd-b')
  await expect(page.getByRole('complementary',{name:'按现象排查'})).toContainText('独立练习')
  await expect(send(page)).toHaveCount(0)
  await button(page,'交卷').click()
  await button(page,'确认交卷').click()
  await checkGuide(page,'workshop/mfd-b')
})

for(const [aircraft,id,mark] of [['a320','ext-pwr','EXT PWR'],['737','grd-pwr','GRD PWR']]) {
  test(aircraft+' 外电控件卡定位选用步骤，副屏不重复提供发送入口',async({page})=>{
    await page.goto('/#/hangar/'+aircraft+'/reference')
    await page.getByRole('searchbox').fill(mark)
    await expect(page.getByRole('heading',{name:mark,exact:true})).toBeVisible()
    await checkGuide(page,aircraft+'/guide/power/3')
    await page.goto('/companion/#'+aircraft+'/'+id)
    await expect(page.getByRole('heading',{name:mark,exact:true})).toBeVisible()
    await expect(send(page)).toHaveCount(0)
  })

  test(aircraft+' 独立考核不显示发送入口，复盘可定位本机供电练习',async({page})=>{
    await page.goto('/#/cockpit/'+aircraft+'/exam')
    await page.getByLabel('考核情景').selectOption('ground-A')
    await expect(send(page)).toHaveCount(0)
    await button(page,'交卷复盘').click()
    await send(page).click()
    const dialog=page.getByRole('dialog',{name:'带到游戏练'})
    await expect(dialog.locator('a[href*="/companion/#'+aircraft+'/guide/power"]')).toBeVisible()
  })
}

test('737 地面供电核对通过后可带走整段',async({page})=>{
  await page.goto('/#/cockpit/737')
  const canvas=page.getByLabel('737 MAX 8 三维座舱')
  await expect(canvas).toBeVisible({timeout:15000})
  await button(page,'电源近看').click()
  await expect(send(page)).toHaveCount(0)
  for(const status of ['护盖已合上','ON 请求','蓝灯亮','左 TRANSFER','右 TRANSFER','机长 PFD']) {
    await canvas.press(']')
    await canvas.press('Enter')
    await expect(page.getByRole('status')).toContainText(status)
  }
  await button(page,'GRD PWR').click()
  await expect(page.getByRole('status')).toContainText('核对通过')
  await checkGuide(page,'737/guide/power')
})

test('查频 A 卷列表装载没有对应章节，复盘保留目录和原补练，避免进手调',async({page})=>{
  await page.goto('/#/cockpit/c172/exam/freqA')
  await button(page,'提交考核').click()
  await button(page,'确认交卷').click()
  await send(page).click()
  await expect(page.getByRole('dialog',{name:'带到游戏练'}).getByRole('link')).toHaveAttribute('href','/companion/')
  await page.keyboard.press('Escape')
  await button(page,'补练列表装载').click()
  await expect(page.locator('.ground-exam')).toContainText('从左屏列表查 SIMB')
})
