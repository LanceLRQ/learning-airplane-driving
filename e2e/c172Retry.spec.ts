import { expect, test } from '@playwright/test'

for(const [drill,paper,title,log] of [
  ['stop/Mixture','stop','关车核对','ground'],
  ['xpdrB/mode','xpdrB','应答机 · B 组','radio'],
  ['cdiA/source','cdiA','导航源 · A 组','avionics']
]) {
  test('C172 补练转原题后刷新仍从本卷开头重考 · '+title,async({page})=>{
    await page.goto('/#/cockpit/drill/'+drill)
    await page.getByRole('button',{name:'返回原题重考'}).click()
    await expect(page.getByRole('button',{name:'提交考核'})).toBeVisible()
    expect(new URL(page.url()).hash).toBe('#/cockpit/c172/exam/'+paper)
    await page.reload()
    await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible()
    await expect(page.getByRole('button',{name:'提交考核'})).toBeVisible()
    expect(await page.evaluate(id=>localStorage.getItem('learning-airplane-driving:c172-'+id+':v1'),log)).toBeNull()
  })
}

test('C172 从毕业报告补练再重考，交卷仍能返回本轮报告',async({page})=>{
  await page.goto('/#/path/graduation/c172')
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  const section=page.getByRole('listitem',{name:'航电 · 导航源 A'})
  await click('开始毕业考核')
  await section.getByRole('link',{name:'开始本段'}).click()
  page.on('dialog',dialog=>dialog.accept())
  for(let i=0;i<2;i++) {
    if(i) {
      await section.getByRole('link',{name:'针对补练'}).click()
      await click('返回原题重考')
    }
    await click('提交考核')
    await click('确认交卷')
    await expect(page.getByRole('heading',{name:'航电复盘'})).toBeVisible()
    await click('返回毕业报告')
    await expect(section).toContainText('待补练')
    expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-airplane-driving:c172-avionics:v1')!).total)).toBe(i+1)
  }
})

test('C172 冷舱补练转独立考核，刷新回到开考确认',async({page})=>{
  await page.goto('/#/cockpit/drill/cold/2')
  await expect(page.getByText('单课补练')).toBeVisible()
  await page.getByRole('button',{name:'独立考核',exact:true}).click()
  const start=page.getByRole('button',{name:'开始考核'})
  await start.click()
  await expect(page.getByRole('button',{name:'提交考核'})).toBeVisible()
  expect(new URL(page.url()).hash).toBe('#/cockpit/c172/cold/exam')
  await page.reload()
  await expect(start).toBeVisible()
})
