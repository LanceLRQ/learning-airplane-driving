import { expect, type Page } from '@playwright/test'

export async function resumeModeB(page:Page,model:'737'|'a320') {
  await page.locator('.air-question button').first().click()
  await expect(page.getByText('已记录 1 步')).toBeVisible()
  await page.goto('/')
  await page.getByRole('radio',{name:model==='737'?'737 MAX 8':'A320neo'}).check()
  const main=page.locator('.ac-home .ac-action')
  await expect(main).toHaveAttribute('href','#/cockpit/'+model+'/exam/modes-B')
  await main.click()
  await expect(page.getByLabel('考核情景')).toHaveValue('modes-B')
  await expect(page.getByText('已记录 0 步')).toBeVisible()
}

export async function verifyModeGuide(page:Page,model:'737'|'a320') {
  const chapter=model==='737'?'vertical':'profile'
  const records=()=>page.evaluate(id=>Object.entries(localStorage).filter(([k])=>k.startsWith('learning-airplane-driving:'+id+':exam:v1:')),model)
  const before=await records()
  expect(before).toHaveLength(1)
  const send=page.getByRole('button',{name:'带到游戏练'})
  const link=page.getByRole('dialog',{name:'带到游戏练'}).getByRole('link').first()
  await page.getByRole('button',{name:'上一步',exact:true}).click()
  await send.click()
  await expect(link).toHaveAttribute('href',new RegExp('^/companion/#'+model+'/guide/'+(model==='737'?'at':'handover')+'(/|$)'))
  await page.keyboard.press('Escape')
  await page.getByLabel('操作时刻').selectOption('0')
  await expect(page.locator('.exam-report .primary')).toHaveText('带到游戏练')
  await send.click()
  await expect(link).toHaveAttribute('href','/companion/#'+model+'/guide/'+chapter)
  await link.click()
  await expect(page.getByLabel('伴学段落')).toHaveValue(chapter)
  expect(await records()).toEqual(before)
}
