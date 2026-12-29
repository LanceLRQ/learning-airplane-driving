import { expect, test } from '@playwright/test'

test('个人伴学清单主动选择、同段合并、补齐启动前提，按项移除不影响收藏',async({page})=>{
  const favorites='learning-airplane-driving:favorites:v1:c172'
  await page.goto('/')
  await page.evaluate(key=>localStorage.setItem(key,'["33","19"]'),favorites)
  await page.getByRole('link',{name:'个人伴学清单'}).click({timeout:3500})
  await expect(page.getByRole('heading',{name:'个人伴学清单'})).toBeVisible()
  const picks=page.getByRole('checkbox')
  await expect(picks).toHaveCount(2)
  await expect(picks.first()).not.toBeChecked()
  for(const box of await picks.all()) await box.check()
  const preview=page.getByRole('region',{name:'清单预览'})
  for(const id of [1,2,3,4]) await expect(preview.locator('a[href="/companion/#'+id+'"]')).toHaveCount(1)
  const remove=preview.getByRole('button',{name:/移除/})
  await expect(remove).toHaveCount(2)
  await remove.first().click()
  await expect(remove).toHaveCount(1)
  await remove.click()
  await expect(preview.getByRole('link')).toHaveCount(0)
  expect(await page.evaluate(key=>localStorage.getItem(key),favorites)).toEqual('["33","19"]')
})

for(const [id,label,control] of [['a320','A320neo','ext-pwr'],['737','737 MAX 8','grd-pwr']]) {
  test(label+' 的选择和预览仅含当前机型',async({page})=>{
    await page.goto('/')
    await page.evaluate(([id,control])=>{
      localStorage.setItem('learning-airplane-driving:favorites:v1:c172','["33"]')
      localStorage.setItem('learning-airplane-driving:favorites:v1:'+id,JSON.stringify([control]))
    },[id,control])
    await page.getByRole('radio',{name:label,exact:true}).check()
    await page.getByRole('link',{name:'个人伴学清单'}).click()
    await expect(page.getByRole('checkbox')).toHaveCount(1)
    await page.getByRole('checkbox').check()
    const preview=page.getByRole('region',{name:'清单预览'})
    await expect(preview.locator('a[href="/companion/#'+id+'/guide/power"]')).toBeVisible()
    await page.getByLabel('机型',{exact:true}).selectOption('c172')
    await expect(page.getByRole('checkbox')).not.toBeChecked()
    await expect(preview.getByRole('link')).toHaveCount(0)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
  })
}
