import { expect, test, type Page } from '@playwright/test'
import { savedOutsideTask } from './savedOutsideTask'

test.use({viewport:{width:2000,height:1018}})

async function cockpit(page:Page,path='/#/cockpit') {
  await page.goto(path)
  const canvas=page.getByLabel('C172 三维座舱')
  await expect(canvas).toBeVisible({timeout:15000})
  const panel=page.getByRole('region',{name:'工作原理'})
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  return {
    panel,button,
    point:(name:string)=>panel.getByRole('button',{name:'定位 '+name,exact:true}),
    hit:(x:number,y:number)=>canvas.click({position:{x,y}})
  }
}

test('MASTER 卡打开供电原理，定位只移动机位，右屏实点才记录 VOLTS 和 AMPS',async({page})=>{
  const {button,hit,panel,point}=await cockpit(page)
  await button('辨认控件').click()
  await hit(375,519)
  const card=page.getByRole('article',{name:'MASTER'})
  await expect(card).toContainText('MASTER · ALT')
  const open=card.getByRole('button',{name:'看工作原理'})
  await expect(open).toBeVisible()
  await open.click()
  await expect(panel).toBeVisible()
  for(const name of ['PFD','VOLTS','AMPS','MFD']) await point(name).click()
  await expect(button('更多视角')).toHaveText('多功能显示器')
  await expect(panel).not.toContainText('实物点读')
  await expect(button('操作回放')).toBeDisabled()
  const read=panel.getByRole('status')
  await hit(510,603)
  await expect(read).toContainText('实物点读 · VOLTS')
  await expect(read).toContainText('M 24.5 / E 24.5 V')
  await hit(511,655)
  await expect(read).toContainText('实物点读 · AMPS')
  await expect(read).toContainText('M -10 / S — A')
  await point('BUS 1 / 2').click()
  await expect(button('航电汇流条 2 BUS 2')).toHaveAttribute('aria-pressed','true')
  await hit(930,362)
  await expect(read).toContainText(/刚才\s*M -10.*现在\s*M -6/)
  await expect(read).toContainText('请重新点读')
  await button('航电汇流条 2 BUS 2').click()
  await expect(point('MFD')).toContainText('就绪')
  await expect(read).toContainText('请重新点读')
  await expect(read).not.toContainText('实物点读')
  await button('收起原理').click()
  await expect(panel).toHaveCount(0)
  await expect(button('BAT')).toHaveAttribute('aria-pressed','true')
  await expect(button('ALT')).toHaveAttribute('aria-pressed','false')
})

test('带练切换固定起点先确认，取消保留断电题，备用、主电池、稳定发电与自检分别判读',async({page})=>{
  const {panel,button,point,hit}=await cockpit(page,'/#/cockpit/practice/mfd-off')
  const before=await savedOutsideTask(page,'c172')
  const goal=page.locator('.ground h2')
  await expect(goal).toHaveText('让右屏获得电力')
  await expect(button('看工作原理')).toBeVisible()
  await button('看工作原理').click()
  const samples=panel.getByRole('combobox',{name:'切换固定起点'})
  await point('MFD').click()
  await hit(800,450)
  await expect(panel.getByRole('status')).toContainText('实物点读 · MFD')
  page.once('dialog',d=>d.dismiss())
  await samples.selectOption('仅备用供电')
  await expect(panel.getByRole('status')).toContainText('右屏未通电')
  await expect(point('AMPS')).toContainText('M -6 / S — A')
  for(const [start,value] of [
    ['仅备用供电','M — / S -3 A'],['主电池供电','M -10 / S — A'],['稳定发电','M +4 / S 0 A'],
    ['BUS 2 断开','M -6 / S — A'],['右屏自检','自检']
  ]) {
    page.once('dialog',d=>d.accept())
    await samples.selectOption(start)
    await expect(point(start==='右屏自检'?'MFD':'AMPS')).toContainText(value)
    await expect(panel).not.toContainText('实物点读')
  }
  expect(await savedOutsideTask(page,'c172')).toEqual(before)
})

test('带练图上定位不算仪表取证，独立考核不提供原理入口',async({page})=>{
  const {panel,button,point}=await cockpit(page,'/#/cockpit/practice/mfd-off')
  await button('航电汇流条 2 BUS 2').click()
  const goal=page.locator('.ground h2')
  await expect(goal).toHaveText('确认仪表换到右屏')
  await expect(button('看工作原理')).toBeVisible()
  await button('看工作原理').click()
  await point('VOLTS').click()
  await point('AMPS').click()
  await button('收起原理').click()
  await expect(goal).toHaveText('确认仪表换到右屏')
  await expect(page.locator('.sample')).toHaveCount(0)
  await button('独立考核').click()
  await button('开始考核').click()
  await expect(button('提交考核')).toBeVisible()
  await expect(button('看工作原理')).toHaveCount(0)
  await expect(panel).toHaveCount(0)
})
