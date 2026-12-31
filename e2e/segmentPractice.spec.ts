import { expect, test, type Page } from '@playwright/test'
import { initialPanel } from '../src/panelState'
import { emptyProgress } from '../src/progress'

test.use({viewport:{width:2000,height:1018}})

const key='learning-airplane-driving:c172-g1000:v1'
const task='learning-airplane-driving:task:v1:c172'
const link='只看任务，再练一段'
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const tap=(page:Page,name:string)=>button(page,name).click()
const saved=(page:Page)=>page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[key,task])
function course() {
  const checks={tested:false,primed:false,startReady:false}
  const cold=initialPanel('cold')
  const ready=initialPanel('dry-start')
  ready.controls.Key=0
  const off=initialPanel('cold')
  off.controls.Throttle=.1
  off.controls.ParkBrake=1
  const started=initialPanel('shutdown')
  started.controls.Bus1=started.controls.Bus2=started.mfdTicks=0
  return {...emptyProgress(),current:5 as const,completed:5,starts:{
    2:{p:cold,checks},3:{p:off,checks},4:{p:ready,checks:{...checks,tested:true}},
    5:{p:started,checks:{tested:true,primed:true,startReady:true}}
  },total:1,attempts:[{passed:false,duration:125,date:1,mistakes:['点火准备']}]}
}

async function open(page:Page,lesson=4,data=course()) {
  await page.goto('/#/courses/'+lesson)
  await page.evaluate(({key,task,data})=>{
    localStorage.setItem(key,JSON.stringify(data))
    localStorage.setItem(task,JSON.stringify({date:5,href:'#/cockpit/drill/cold/4',label:'补练 · 供油和点火'}))
  },{key,task,data})
  await page.reload()
  const before=await saved(page)
  await page.getByRole('link',{name:link}).click()
  await expect(button(page,'核对本段')).toBeVisible({timeout:15000})
  return before
}

test('课卡按完成状态和起点开放，刷新回原课，未动旧成绩与续学',async({page})=>{
  await page.goto('/#/courses/4')
  await expect(page.getByRole('link',{name:link})).toHaveCount(0)
  const data=course()
  data.starts[4].p.controls.Beacon=0
  await page.evaluate(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{key,data})
  await page.reload()
  await expect(page.getByRole('link',{name:/缺少可用起点/})).toHaveAttribute('href','#/cockpit/c172/cold/3')
  const before=await open(page)
  await tap(page,'暂停练习')
  await tap(page,'继续练习')
  await tap(page,'收起侧栏')
  await expect(page.locator('.lesson-strip')).toContainText('完成冷机启动')
  await expect(page.locator('.pin,.coach,.telemetry,.jump,.coach-hint')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText(/锁定停车刹车|已点火，立即|推入红杆|看工作原理|本步目标/)
  await tap(page,'判读与求助')
  await tap(page,'需要帮助')
  await tap(page,'取消')
  await expect(button(page,'需要帮助')).toBeVisible()
  await tap(page,'需要帮助')
  await tap(page,'从现场求助')
  await expect(page.locator('.coach-hint')).toBeVisible()
  await tap(page,'核对本段')
  await expect(page.locator('.summary')).toContainText('已求助')
  await expect(button(page,'操纵面板')).toHaveCount(0)
  await tap(page,'本段再来')
  await tap(page,'重新开始')
  await expect(button(page,'需要帮助')).toBeVisible()
  await page.reload()
  await expect(page).toHaveURL(/#\/courses\/4$/)
  expect(await saved(page)).toEqual(before)
})

test('第 4 课键盘操作、选表改错与主动松匙，核对后回看不改写进度',async({page})=>{
  const before=await open(page)
  const press=(name:string)=>button(page,name).press('Enter')
  await press('操纵面板')
  await page.getByLabel('控件分区').selectOption({label:'发动机'})
  const red=page.getByRole('slider',{name:'混合比'})
  await press('电动燃油泵 FUEL PUMP')
  await red.press('End')
  await page.getByText('键盘点读与操作说明').press('Enter')
  await page.waitForTimeout(1100)
  await page.getByRole('button',{name:/^FFLOW/}).press('Enter')
  await red.press('Home')
  await press('电动燃油泵 FUEL PUMP')
  await button(page,'START').press('Space',{delay:1800})
  await red.press('End')
  await page.waitForTimeout(6800)
  await page.getByRole('button',{name:/^OIL PRES/}).press('Enter')
  await expect(page.locator('.evidence .sample')).toContainText('PSI')
  await page.getByRole('button',{name:/^RPM · 850/}).press('Enter')
  await press('持续运转')
  await press('核对本段')
  await expect(page.locator('.summary')).toContainText('自己完成')
  await page.getByText('本轮操作时间线').click()
  await page.locator('.moments button').first().click()
  await page.getByRole('button',{name:/返回核对时刻/}).click()
  await expect(button(page,'核对本段')).toHaveCount(0)
  await press('回到课卡')
  await expect(page).toHaveURL(/#\/courses\/4$/)
  expect(await saved(page)).toEqual(before)
})

test('第 4 课只操作三维座舱，点读预注和稳定转速',async({page})=>{
  test.setTimeout(45000)
  await open(page)
  const canvas=page.getByLabel('C172 三维座舱')
  const box=(await canvas.boundingBox())!
  const hit=(x:number,y:number,delay=0)=>canvas.click({position:{x,y},delay})
  const drag=async(x:number,y:number,dy:number)=>{
    await page.mouse.move(box.x+x,box.y+y)
    await page.mouse.down()
    await page.mouse.move(box.x+x,box.y+y+dy,{steps:5})
    await page.mouse.up()
  }
  const change=async(name:string)=>{
    await tap(page,'更多视角')
    await tap(page,name)
  }
  await tap(page,'电源面板')
  await hit(992,675)
  await change('发动机控制')
  await drag(865,608,-145)
  await tap(page,'G1000')
  await page.waitForTimeout(1050)
  await hit(507,378)
  await expect(page.locator('.sample')).toContainText('GPH')
  await change('发动机控制')
  await drag(843,541,145)
  await tap(page,'电源面板')
  await hit(998,640)
  await change('点火与断路器')
  for(let i=0;i<3;i++) await hit(812,440)
  await hit(812,440,1750)
  await change('发动机控制')
  await drag(865,608,-145)
  await tap(page,'G1000')
  await page.waitForTimeout(6800)
  await hit(506,300)
  await expect(page.locator('.evidence .sample')).toContainText('850 RPM')
  await tap(page,'持续运转')
  await tap(page,'核对本段')
  await expect(page.locator('.summary')).toContainText('自己完成')
})

test('START 失焦自动回位，不能当作亲手松匙，核对后再来恢复通电起点',async({page})=>{
  await open(page)
  await tap(page,'操纵面板')
  await page.getByLabel('控件分区').selectOption({label:'发动机'})
  const red=page.getByRole('slider',{name:'混合比'})
  await tap(page,'电动燃油泵 FUEL PUMP')
  await red.press('End')
  await page.waitForTimeout(1100)
  await red.press('Home')
  await tap(page,'电动燃油泵 FUEL PUMP')
  await button(page,'START').focus()
  await page.keyboard.down('Space')
  await page.waitForTimeout(1800)
  await red.focus()
  await page.keyboard.up('Space')
  await expect(button(page,'BOTH')).toHaveAttribute('aria-pressed','true')
  await red.press('End')
  await tap(page,'需要帮助')
  await tap(page,'从现场求助')
  await expect(page.locator('.coach-hint')).toContainText('无法补记主动松匙')
  await tap(page,'核对本段')
  await expect(page.locator('.summary')).toContainText('还需重练')
  await expect(page.locator('.study')).toContainText('中断时自动回位')
  await expect(page.locator('.next-action')).toContainText('FFLOW')
  await tap(page,'本段再来')
  await tap(page,'重新开始')
  await tap(page,'操纵面板')
  await expect(button(page,'BAT')).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('.sample')).toHaveCount(0)
})
