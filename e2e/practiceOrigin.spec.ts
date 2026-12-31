import { expect, test, type Page } from '@playwright/test'
import { initialPanel } from '../src/panelState'
import { emptyProgress } from '../src/progress'

const book='/#/courses/mistakes/c172'
const key='learning-airplane-driving:c172-g1000:v1'
const segment='只看任务，再练一段'
const observe='不看组别练'
const saved=(page:Page)=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)))

function progress() {
  const checks={tested:false,primed:false,startReady:false}
  const off=initialPanel('cold')
  off.controls.Throttle=.1
  off.controls.ParkBrake=1
  const ready=initialPanel('dry-start')
  ready.controls.Key=0
  const started=initialPanel('shutdown')
  started.controls.Bus1=started.controls.Bus2=started.mfdTicks=0
  return {...emptyProgress(),current:5,completed:5,starts:{
    2:{p:initialPanel('cold'),checks},3:{p:off,checks},4:{p:ready,checks:{...checks,tested:true}},
    5:{p:started,checks:{tested:true,primed:true,startReady:true}}
  },total:1,attempts:[{date:2,duration:20,passed:false,mistakes:['旧考卷标题','停车与油路','备用电源','冷车预注','点火准备','持续运转']}]}
}

test('冷舱旧错项和未完成、起点不相容的课程保留原入口',async({page})=>{
  const data=progress()
  data.completed=4
  data.starts[4].p.controls.Beacon=0
  await page.addInitScript(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{key,data})
  await page.goto(book)
  await expect(page.locator('.mistake-card')).toHaveCount(6)
  await expect(page.getByRole('link',{name:segment})).toHaveAttribute('href','#/cockpit/segment/3')
  await expect(page.getByRole('link',{name:'针对补练'})).toHaveCount(5)
  await expect(page.getByRole('link',{name:'原题无提示重做'})).toHaveCount(6)
})

test('拒存时从已解决的冷舱错项重来，返回同课同卷中原来的一项，再从课卡进入不沿用旧来源',async({page})=>{
  const data=progress()
  data.attempts.unshift({date:3,duration:45,passed:true,mistakes:[]})
  data.total++
  data.passed++
  await page.addInitScript(({key,data})=>{
    localStorage.setItem(key,JSON.stringify(data))
    localStorage.setItem('learning-airplane-driving:task:v1:c172',JSON.stringify({href:'#/cockpit/c172/cold/exam',label:'冷舱独立考核',date:5}))
    Storage.prototype.setItem=()=>{throw Error('拒存')}
  },{key,data})
  await page.goto(book)
  const category=page.getByLabel('错误类型')
  const tab=page.getByRole('button',{name:/已解决/})
  await category.selectOption('待核对')
  await tab.click()
  const card=page.locator('.mistake-card').filter({has:page.getByRole('heading',{name:'点火准备'})})
  await expect(page.getByRole('link',{name:segment})).toHaveCount(4)
  const before=await saved(page)
  await card.getByRole('link',{name:segment}).press('Enter')
  await expect(page).toHaveURL(/#\/cockpit\/segment\/4$/)
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('核对本段').click()
  await button('本段再来').click()
  await button('重新开始').click()
  await button('核对本段').click()
  await page.getByText('返回原错项',{exact:true}).click()
  await expect(card).toBeFocused()
  await expect(category).toHaveValue('待核对')
  await expect(tab).toHaveAttribute('aria-pressed','true')
  expect(await saved(page)).toEqual(before)
  await page.goto('/#/courses/4')
  await page.getByRole('link',{name:segment}).click()
  await button('核对本段').click()
  await expect(button('回到课卡')).toBeVisible()
  await expect(page.getByText('返回原错项',{exact:true})).toHaveCount(0)
})

test('仅 COM2 和右屏排查错项可换起点练，返回原卷，记录变更时不选中同名新题',async({page,context})=>{
  const prefix='c172.integration.v1:00000000-0000-0000-0000-00000000000'
  await page.addInitScript(prefix=>{
    for(const [date,id] of ['com2-a','com2-b','mfd-a','mfd-b','route-a','altitude-b'].entries()) {
      localStorage.setItem(prefix+date,JSON.stringify({id,date,kind:'independent',passed:false,events:[{at:0,input:{type:'submit'}}]}))
    }
  },prefix)
  await page.goto(book)
  const card=(id:string)=>page.locator('.mistake-card').filter({has:page.locator('a[href="#/cockpit/diagnostics/'+id+'"]')})
  const link=(id:string)=>card(id).getByRole('link',{name:observe})
  await expect(page.getByRole('link',{name:observe})).toHaveCount(4)
  for(const topic of ['com2','mfd']) for(const side of ['a','b'])
    await expect(link(topic+'-'+side)).toHaveAttribute('href','#/cockpit/observe/'+topic)
  await page.getByLabel('错误类型').selectOption('未确认')
  const before=await saved(page)
  await link('com2-b').click()
  await expect(page).toHaveURL(/#\/cockpit\/observe\/com2$/)
  await page.getByRole('button',{name:'换个起点'}).click()
  await page.getByText('返回原错项',{exact:true}).click()
  await expect(card('com2-b')).toBeFocused()
  await expect(page.getByLabel('错误类型')).toHaveValue('未确认')
  expect(await saved(page)).toEqual(before)
  await link('mfd-a').click()
  await expect(page.getByRole('button',{name:'开始观察'})).toBeVisible()
  const other=await context.newPage()
  await other.goto('/')
  await other.evaluate(key=>{
    const attempt=JSON.parse(localStorage.getItem(key)!)
    localStorage.setItem(key,JSON.stringify({...attempt,date:99}))
  },prefix+'2')
  await other.close()
  await page.goBack()
  await expect(page.getByText('原错项已更新或移除，无法定位。')).toBeVisible()
  await expect(card('mfd-a')).toBeVisible()
  await expect(page.locator('.mistake-card:focus')).toHaveCount(0)
})
