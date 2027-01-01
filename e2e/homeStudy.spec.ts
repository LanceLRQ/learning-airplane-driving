import { expect, test } from '@playwright/test'

test('手机用键盘选三机，更换课程、画面与入口，刷新后保留选择',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  const models:string[]=[]
  page.on('request',r=>{if(/\.(glb|hdr)(?:$|\?)/.test(r.url())) models.push(r.url())})
  await page.goto('/')
  const model=(name:string)=>page.getByRole('radio',{name,exact:true})
  const hero=page.locator('.ac-home')
  await expect(model('C172')).toBeChecked()
  await expect(hero.getByRole('button',{name:'开始第一课'})).toBeVisible()
  await model('C172').press('ArrowRight')
  for(const [name,id,first] of [['A320neo','a320','顶板上电'],['737 MAX 8','737','地面供电']]){
    await expect(model(name)).toBeChecked()
    await expect(hero.locator('img')).toHaveAttribute('src','/academy/'+id+'.webp')
    await expect(page.getByRole('link',{name:first})).toHaveAttribute('href','#/cockpit/'+id)
    await expect(hero.getByRole('link',{name:'游戏伴学'})).toHaveAttribute('href','/companion/#'+id)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    if(id==='a320') await model(name).press('ArrowRight')
  }
  await page.reload()
  await expect(model('737 MAX 8')).toBeChecked()
  await expect(hero.getByRole('link',{name:'开始学习'})).toBeVisible()
  expect(models).toEqual([])
  await hero.getByRole('link',{name:'开始学习'}).press('Enter')
  await expect(page.getByLabel('737 MAX 8 三维座舱')).toBeVisible({timeout:15000})
})

test('空客入口反映已有核对，旧波音考卷只在波音首页提示',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('learning-airplane-driving:task:v1:c172',JSON.stringify({href:'#/cockpit/practice/cdi',date:20,label:'导航源'}))
    localStorage.setItem('learning-airplane-driving:a320:power:available','guided')
    localStorage.setItem('learning-airplane-driving:737:exam:v1:legacy',JSON.stringify({
      id:'ground-B',date:100,kind:'solo',actions:[]
    }))
  })
  await page.goto('/')
  await page.getByRole('radio',{name:'A320neo'}).check()
  await expect(page.getByText('已核对 1 / 4 个情景')).toBeVisible()
  await expect(page.locator('.ac-action')).toHaveAttribute('href','#/cockpit/a320/plan')
  await page.getByRole('radio',{name:'737 MAX 8'}).check()
  await expect(page.getByText('已核对 0 / 4 个情景')).toBeVisible()
  const recent=page.locator('.ac-home-history')
  await expect(recent).toContainText('地面整套 B')
  await expect(recent).toContainText('待复习')
  await expect(recent).toContainText('独立未通过')
  await page.getByRole('radio',{name:'C172'}).check()
  await expect(page.locator('.ac-action')).toHaveAttribute('href','#/cockpit/practice/cdi')
  await page.getByRole('radio',{name:'737 MAX 8'}).check()
  await page.getByRole('radio',{name:'A320neo'}).check()
  await expect(page.getByRole('radio',{name:'A320neo'})).toBeChecked()
  await expect(page.locator('.ac-home h1')).toHaveText('修改离场')
  await expect(recent).toHaveCount(0)
  await page.getByRole('link',{name:'继续学习',exact:true}).click()
  await expect(page.getByLabel('A320neo 三维座舱')).toBeVisible({timeout:15000})
  await expect(page).toHaveURL(/#\/cockpit\/a320\/plan$/)
  await expect(page.getByLabel('航电任务')).toHaveValue('route')
  await expect(page.getByLabel('航电起点')).toHaveValue('A')
  const task=(id:string)=>page.evaluate(id=>JSON.parse(localStorage.getItem('learning-airplane-driving:task:v1:'+id)??'null')?.href,id)
  expect(await task('a320')).toBe('#/cockpit/a320/learn/avionics/route-A')
  expect(await task('c172')).toBe('#/cockpit/practice/cdi')
  expect(await task('737')).toBeUndefined()
})

test('浏览器拒存时可切机，离开首页再返回仍保留本次选择',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{
    get(){throw new DOMException('blocked','SecurityError')}
  }))
  await page.goto('/')
  await page.getByRole('radio',{name:'A320neo'}).check()
  await expect(page.locator('.ac-actions')).toContainText('开始学习')
  const nav=page.getByRole('navigation',{name:'主导航'})
  await nav.getByRole('link',{name:'课程中心'}).click()
  await nav.getByRole('link',{name:'学习首页'}).click()
  await expect(page.getByRole('radio',{name:'A320neo'})).toBeChecked()
})

test('旧综合卷直接从首页回看，打开复盘前不请求三维模块或模型',async({page})=>{
  const key='623ab5a0-5920-47aa-b205-989b90d4c010'
  await page.addInitScript(key=>localStorage.setItem('c172.integration.v1:'+key,JSON.stringify({
    id:'com2-b',date:21,passed:false,kind:'independent',events:[{at:0,input:{type:'submit'}}]
  })),key)
  const graphics:string[]=[]
  page.on('request',r=>{
    if(/(?:\.glb|\.hdr|\/three[^/]*\.js|react-three_fiber|\/Seat\.tsx|\/Instruments\.tsx)(?:\?|$)/i.test(r.url())) graphics.push(r.url())
  })
  await page.goto('/')
  const review=page.getByRole('link',{name:'查看首个待改项'})
  await expect(review).toHaveAttribute('href','#/cockpit/review/'+key)
  await expect(page.locator('.ac-home-history')).toContainText('独立未通过')
  expect(graphics).toEqual([])
  await review.click()
  await expect(page.getByRole('complementary',{name:'综合练习复盘'})).toBeVisible()
})
