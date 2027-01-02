import { expect, test } from '@playwright/test'
import { progressKey } from '../src/progress'

test.use({viewport:{width:2000,height:1018}})

test('首次带练连走两课，独练、重试和刷新都保留下一课起点',async({page})=>{
  test.setTimeout(50000)
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const press=(name:string)=>button(name).press('Enter')
  const saved=()=>page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[progressKey,'learning-airplane-driving:task:v1:c172'])
  const goal=page.locator('.goal h2')
  const zone=page.getByLabel('控件分区')
  const throttle=page.getByRole('slider',{name:'油门'})
  const practice=async(lesson:number)=>{
    await expect(button('保存并自己试一次')).toBeVisible()
    await press('保存并自己试一次')
    await expect(page).toHaveURL('/#/cockpit/segment/'+lesson)
    await expect(button('核对本段')).toBeVisible()
    await expect(page.locator('.coach,.pin,.coach-hint')).toHaveCount(0)
    const before=await saved()
    expect(JSON.parse(before[0]!)).toMatchObject({current:lesson+1,completed:lesson,total:0,attempts:[],
      starts:{2:{p:{engine:'stopped',controls:{ParkBrake:0,Throttle:0,Bat:0}}}}})
    expect(JSON.parse(before[1]!).href).toBe('#/cockpit/c172/cold/'+(lesson+1))
    return before
  }

  await page.goto('/')
  await press('开始第一课')
  await expect(goal).toHaveText('点选主飞行显示器',{timeout:15000})
  await press('带我找')
  for(const mark of ['PFD','ATTITUDE','THROTTLE','MIXTURE','FUEL SELECTOR']) {
    const pin=page.locator('.pin')
    await expect(pin.locator('span')).toContainText(mark)
    await expect(pin).toBeVisible()
    const box=(await pin.boundingBox())!
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
  }
  await press('回到驾驶位')
  const second=await practice(1)
  await press('核对本段')
  await press('继续第 2 课')
  await expect(goal).toHaveText('锁定停车刹车')
  expect(await saved()).toEqual(second)

  await press('操纵面板')
  await zone.selectOption({label:'中央台'})
  await press('锁定')
  for(let i=0;i<3;i++) await press('已核对')
  await zone.selectOption({label:'发动机'})
  await throttle.press('PageUp')
  await press('已核对')
  await press('已核对')
  const third=await practice(2)
  expect(JSON.parse(third[0]!).starts[3]).toMatchObject({
    p:{engine:'stopped',controls:{ParkBrake:1,Throttle:.1,Bat:0}},checks:{tested:false}
  })
  await press('操纵面板')
  await zone.selectOption({label:'供电与航电'})
  await press('BAT')
  await expect(button('BAT')).toHaveAttribute('aria-pressed','true')
  await press('核对本段')
  await press('本段再来')
  await press('重新开始')
  await press('操纵面板')
  await zone.selectOption({label:'发动机'})
  await expect(throttle).toHaveValue('0')
  await throttle.press('End')
  await expect(throttle).toHaveValue('1')
  await press('核对本段')
  await press('继续第 3 课')
  await expect(goal).toHaveText('测试备用电池')
  await press('操纵面板')
  await zone.selectOption({label:'发动机'})
  await expect(throttle).toHaveValue('0.1')
  expect(await saved()).toEqual(third)
  await page.reload()
  await expect(goal).toHaveText('测试备用电池',{timeout:15000})
  expect(JSON.parse((await saved())[0]!)).toEqual(JSON.parse(third[0]!))
})
