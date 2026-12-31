import {expect,test} from '@playwright/test'

test.use({launchOptions:{args:['--disable-webgl']}})

for(const aircraft of ['c172','a320','737']) test(aircraft+' 显示图形故障，可重试、回首页并查原成绩',async({page})=>{
  const progress='learning-airplane-driving:c172-g1000:v1'
  const saved=JSON.stringify({completed:0,current:1,starts:{},total:1,passed:1,night:false,sound:false,
    attempts:[{date:90,passed:true,mistakes:[],duration:1}]})
  await page.goto('/')
  expect(await page.evaluate(()=>document.createElement('canvas').getContext('webgl2')===null)).toBe(true)
  await page.evaluate(([key,value])=>localStorage.setItem(key,value),[progress,saved])
  const route=aircraft==='c172'?'/#/cockpit':'/#/cockpit/'+aircraft+'/learn/power/available'
  await page.goto(route)
  const alert=page.getByRole('alert')
  await expect(alert).toContainText('WebGL 2')
  await Promise.all([page.waitForEvent('load'),alert.getByRole('button',{name:/重试|重新加载/}).click()])
  await expect(page).toHaveURL(route)
  await expect(alert).toContainText('WebGL 2')
  await page.getByRole('button',{name:'返回学习首页'}).click()
  await page.getByRole('button',{name:'学习记录'}).click()
  await expect(page.getByRole('dialog',{name:'学习记录'})).toContainText(/独立考核\s*1 次/)
  expect(await page.evaluate(key=>localStorage.getItem(key),progress)).toBe(saved)
})

test('伴学和控件图鉴可以直接打开',async({page})=>{
  await page.goto('/companion/#3')
  await page.getByRole('button',{name:/展开详细步骤/}).click()
  await page.getByRole('link',{name:'步骤中查控件'}).click()
  await expect(page.getByRole('dialog',{name:'控件图鉴'}).getByRole('searchbox')).toBeVisible()
})
