import { expect, test, type Page } from '@playwright/test'
import { emptyProgress } from '../src/progress'

test.use({viewport:{width:1280,height:800}})

async function open(page:Page) {
  await page.goto('/#/cockpit/practice/baro-check')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const press=async(name:string,n=1)=>{
    for (let i=0;i<n;i++) await button(name).press('Enter')
  }
  const panel=page.locator('.ground')
  const table=panel.getByRole('table',{name:'主备高度表点读'})
  await expect(panel).toContainText('按给定气压核对两表',{timeout:15000})
  await expect(panel).not.toContainText(/STD|40 ft|20 ft|NEG|PFD Opt/)
  await expect(button('换组初值')).toHaveCount(0)
  const view=page.getByLabel('左座视区')
  const read=async(row:'pressure'|'height'|'target'|'standby')=>{
    if (row==='standby') {
      await press('更多视角')
      await press('备用高度表')
    } else {
      await press('G1000')
      for (let i=0;i<3;i++) await view.press('ArrowRight')
      if (row==='target') {
        await view.press('ArrowUp')
        await view.press('ArrowUp')
      } else for (let i=0;i<6;i++) await view.press(row==='pressure'?'Shift+ArrowDown':'Shift+ArrowUp')
    }
    await view.press('Enter')
  }
  return {button,press,panel,table,read}
}

test('实物点读与软键能核对两表，提示、复盘和重开保留原卷和续学书签',async({page})=>{
  const saved={
    'learning-airplane-driving:c172-g1000:v1':JSON.stringify(emptyProgress()),
    'learning-airplane-driving:task:v1:c172':JSON.stringify({href:'#/cockpit/practice/altimeter-alt',label:'气压与高度 · B 组',date:7}),
    'learning-airplane-driving:c172-avionics:v1':JSON.stringify({total:1,passed:1,
      attempts:[{paper:'altB',passed:true,date:1,duration:22,mistakes:[]}]})
  }
  await page.addInitScript(values=>{Object.assign(localStorage,values)},saved)
  const {press,panel,button,table}=await open(page)
  const pin=page.locator('.pin')
  const hit=async()=>{
    await button('找位置').click()
    await expect(pin).toBeVisible()
    const box=(await pin.boundingBox())!
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
  }
  await press('显示提示')
  await press('找位置')
  await press('关闭提示')
  await expect(pin).toHaveCount(0)
  await expect(table).toHaveCount(0)
  await press('显示提示')
  await hit()
  await hit()
  await expect(panel).toContainText('NEG')
  await hit()
  await expect(table.getByRole('cell')).toHaveText(['STD BARO','40 ft','-20 ft · 29.86 inHg'])
  await hit()
  await hit()
  await expect(table.getByRole('cell')).toHaveText(['STD BARO','—','40 ft','—','-20 ft · 29.86 inHg','—'])
  await hit()
  await hit()
  await expect(panel).not.toContainText('两表核对完成')
  await hit()
  await expect(panel).toContainText('两表核对完成')
  await expect(table.getByRole('cell')).toHaveText(['STD BARO','29.86 inHg','40 ft','-20 ft','-20 ft · 29.86 inHg','-20 ft · 29.86 inHg'])
  await press('带到游戏练')
  await expect(page.getByRole('dialog',{name:'带到游戏练'}).getByRole('link')).toHaveAttribute('href','/companion/#atlas/altimeter')
  await page.keyboard.press('Escape')
  await press('重新开始')
  await expect(table).toHaveCount(0)
  await expect(button('显示提示')).toBeVisible()
  await expect(panel).not.toContainText(/STD|40 ft|20 ft/)
  await press('显示提示')
  await hit()
  await expect(table.getByRole('cell')).toHaveText(['STD BARO'])
  expect(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)))).toMatchObject(saved)
})

test('键盘无提示区分青字、单位和同高误用，恢复后重新点读即可完成',async({page})=>{
  const {press,panel,read,table}=await open(page)
  await read('target')
  await expect(panel.getByRole('status')).toContainText('预选高度')
  await expect(table).toHaveCount(0)
  await press('ALT 内圈加')
  await expect(panel).toContainText('原值为 3500 ft')
  await press('ALT 内圈减')
  await press('PFD Opt')
  await press('ALT Units')
  await press('HPA')
  await expect(panel).toContainText('只切换气压单位')
  await press('IN')
  await press('Back',2)
  await press('备用表气压加',6)
  await expect(panel).toContainText('两表都指示 40 ft')
  await read('pressure')
  await read('height')
  await read('standby')
  await expect(table.getByRole('cell')).toHaveText(['STD BARO','40 ft','40 ft · 29.92 inHg'])
  await expect(panel).not.toContainText('两表核对完成')
  await press('备用表气压减',6)
  await read('standby')
  await read('pressure')
  await read('height')
  await press('PFD Opt')
  await press('STD Baro')
  await read('standby')
  await read('pressure')
  await read('target')
  await expect(panel).not.toContainText('两表核对完成')
  await read('height')
  await expect(panel).toContainText('两表核对完成')
  await expect(panel).toContainText('静压固定')
  await expect(table).toBeInViewport({ratio:1})
})

test('主屏断电与自检时只能读备用表，恢复后两处主屏读点都要复查',async({page})=>{
  const {press,panel,read,table}=await open(page)
  await read('pressure')
  await read('height')
  await read('standby')
  await press('PFD Opt')
  await press('STD Baro')
  await read('pressure')
  await read('height')
  await page.getByLabel('控件分区').selectOption({label:'供电与航电'})
  await press('BAT')
  await expect(panel).toContainText('左屏无电')
  await read('pressure')
  await expect(table).toHaveCount(0)
  await read('standby')
  await expect(table.getByRole('cell')).toHaveText(['-20 ft · 29.86 inHg'])
  await page.getByLabel('控件分区').selectOption({label:'供电与航电'})
  await press('BAT')
  await expect(panel).toContainText('左屏自检中')
  await expect(table.getByRole('cell')).toHaveText(['-20 ft · 29.86 inHg'])
  await expect(panel).not.toContainText('左屏自检中')
  await read('height')
  await expect(panel).not.toContainText('两表核对完成')
  await read('pressure')
  await expect(panel).toContainText('两表核对完成')
})
