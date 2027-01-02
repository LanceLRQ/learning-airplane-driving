import { expect, test, type Page } from '@playwright/test'
import { initialPanel } from '../src/panelState'
import { emptyProgress, progressKey } from '../src/progress'

test.use({viewport:{width:2000,height:1018}})

const task='learning-airplane-driving:task:v1:c172'
const link=(page:Page)=>page.getByRole('link',{name:'只看任务，再练一段'})
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const press=(page:Page,name:string)=>button(page,name).press('Enter')
const saved=(page:Page)=>page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[progressKey,task])

async function course(page:Page,powered=false) {
  const checks={tested:false,primed:false,startReady:false}
  const cold=initialPanel('cold')
  if(powered) cold.controls.Bat=1
  const ready=initialPanel('cold')
  ready.controls.ParkBrake=1
  ready.controls.Throttle=.1
  const data={...emptyProgress(),current:3,completed:2,starts:{2:{p:cold,checks},3:{p:ready,checks}},
    total:1,attempts:[{passed:false,duration:125,date:1,mistakes:['点火准备']}]}
  await page.goto('/#/courses/2')
  await page.evaluate(({progressKey,data,task})=>{
    localStorage.setItem(progressKey,JSON.stringify(data))
    localStorage.setItem(task,JSON.stringify({date:5,href:'#/cockpit/c172/cold/3',label:'理解电源'}))
  },{progressKey,data,task})
  await page.reload()
  return saved(page)
}

async function enter(page:Page) {
  const before=await course(page)
  await link(page).click()
  await expect(button(page,'核对本段')).toBeVisible({timeout:15000})
  return before
}

async function prepare(page:Page) {
  await press(page,'操纵面板')
  const zone=page.getByLabel('控件分区')
  await zone.selectOption({label:'中央台'})
  await expect(button(page,'松开')).toHaveAttribute('aria-pressed','true')
  await press(page,'锁定')
  await zone.selectOption({label:'发动机'})
  const throttle=page.getByRole('slider',{name:'油门'})
  await expect(throttle).toHaveValue('0')
  await throttle.press('PageUp')
  await expect(throttle).toHaveValue('0.1')
  await page.getByText('键盘点读与操作说明').press('Enter')
}

test('第 2 课未完成或课前已送电，课卡和直达入口均不能跳级',async({page})=>{
  await page.goto('/#/courses/2')
  await expect(page.getByRole('article',{name:'课程预览'})).toContainText('课后解锁')
  await expect(link(page)).toHaveCount(0)
  const before=await course(page,true)
  await expect(page.getByRole('link',{name:/缺少可用起点/})).toHaveAttribute('href','#/cockpit/c172/cold/1')
  await expect(link(page)).toHaveCount(0)
  await page.goto('/#/cockpit/segment/2')
  await expect(page).toHaveURL(/#\/courses\/2$/)
  await expect(button(page,'核对本段')).toHaveCount(0)
  expect(await saved(page)).toEqual(before)
})

test('第 2 课独立锁定刹车、略推油门，点读断电 PFD 后自己完成',async({page})=>{
  const before=await enter(page)
  await expect(page.locator('.pin,.coach,.coach-hint,.sample')).toHaveCount(0)
  await expect(button(page,'读数不可用')).toBeDisabled()
  await prepare(page)
  await press(page,'点读 PFD')
  await expect(page.locator('.evidence .sample')).toContainText('PFD')
  await expect(page.locator('.evidence .sample strong')).toHaveText('屏幕未通电')
  await press(page,'读数不可用')
  await press(page,'核对本段')
  await expect(page.locator('.summary')).toContainText('自己完成')
  expect(await saved(page)).toEqual(before)
})

test('第 2 课误判、错屏、复电后沿用旧证据或松开刹车均须重练，求助不代操作',async({page})=>{
  test.setTimeout(50000)
  const before=await enter(page)
  const tap=(name:string)=>press(page,name)
  for(const fault of ['误判','错屏','复电','刹车']) {
    await expect(page.locator('.sample,.coach-hint')).toHaveCount(0)
    await expect(button(page,'读数不可用')).toBeDisabled()
    await expect(button(page,'需要帮助')).toBeVisible()
    await prepare(page)
    await tap(fault==='错屏'?'点读 MFD':'点读 PFD')
    await expect(page.locator('.evidence .sample')).toContainText(fault==='错屏'?'MFD':'PFD')
    await tap(fault==='误判'?'未运转':'读数不可用')
    if(fault==='复电') {
      await page.getByLabel('控件分区').selectOption({label:'供电与航电'})
      await tap('BAT')
      await tap('BAT')
      await expect(button(page,'BAT')).toHaveAttribute('aria-pressed','false')
      await expect(page.locator('.evidence')).toContainText('机况已变化')
    }
    if(fault==='刹车') {
      await page.getByLabel('控件分区').selectOption({label:'中央台'})
      await tap('松开')
      await tap('需要帮助')
      await tap('从现场求助')
      await expect(page.locator('.coach-hint')).toBeVisible()
      await tap('关闭提示')
      await tap('收起侧栏')
      await tap('展开侧栏')
      await expect(page.locator('.coach-hint')).toHaveCount(0)
      await expect(button(page,'松开')).toHaveAttribute('aria-pressed','true')
      await expect(button(page,'读数不可用')).toHaveAttribute('aria-pressed','true')
    }
    await tap('核对本段')
    await expect(page.locator('.summary')).toContainText('还需重练')
    expect(await saved(page)).toEqual(before)
    await tap('本段再来')
    await tap('重新开始')
  }
  await expect(button(page,'需要帮助')).toBeVisible()
  await expect(page.locator('.sample,.coach-hint')).toHaveCount(0)
  expect(await saved(page)).toEqual(before)
})
