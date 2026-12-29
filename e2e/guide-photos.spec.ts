import { expect, test } from '@playwright/test'

for (const [model,labels] of [
  ['a320',['BAT 1','GROUND / GPU','EXT PWR']],
  ['737',['BAT','GRD POWER AVAILABLE','GRD PWR','TRANSFER BUS OFF']]
] as const) {
  test(model+' 外电逐步对照局部、周围和反馈，查词后仍在原步骤',async({page})=>{
    await page.setViewportSize({width:820,height:1080})
    await page.goto('/companion/#'+model+'/guide/power/1')
    const step=page.locator('.guide-step[open]')
    const image=step.getByRole('img')
    for(const [i,label] of labels.entries()) {
      if(i) await page.locator('.guide-step summary').nth(i).click()
      await expect(step.locator('summary strong')).toHaveText(label)
      await expect(image).toBeVisible()
      await expect(step.getByRole('button',{name:'局部特写'})).toHaveAttribute('aria-pressed','true')
      for(const view of ['局部特写','周围位置','仪表反馈']) {
        await step.getByRole('button',{name:view}).click()
        await expect(image).toHaveAccessibleName(label+' · '+view)
        await expect(image).toHaveJSProperty('naturalWidth',1520)
        await expect(step.locator('.target').first()).toBeVisible()
        await expect(step.locator('figcaption').first()).toContainText('网页示意')
      }
    }
    await step.getByRole('link').click()
    await page.getByRole('button',{name:'回到本步'}).click()
    await expect(image).toHaveAccessibleName(labels.at(-1)+' · 局部特写')
    await expect(page.getByRole('button',{name:'确认本段'})).toHaveAttribute('aria-pressed','false')
  })
}

test('窄屏大字夜读可放大、切换、关闭与按 Esc，刷新只保留手动确认',async({page,context})=>{
  const other:string[]=[]
  page.on('request',r=>{if(/\.glb|^https:/.test(r.url())) other.push(r.url())})
  await page.setViewportSize({width:320,height:680})
  await page.goto('/companion/#a320/guide/power/3')
  await page.getByRole('button',{name:'大字'}).click()
  await page.getByRole('button',{name:'夜读'}).click()
  const trigger=page.getByRole('button',{name:/放大.*EXT PWR/})
  await expect(trigger).toBeVisible()
  await trigger.click()
  const dialog=page.getByRole('dialog')
  const close=dialog.getByRole('button',{name:'关闭'})
  await expect(close).toBeFocused()
  await dialog.getByRole('button',{name:'仪表反馈'}).click()
  await expect(dialog.getByRole('img')).toHaveJSProperty('naturalWidth',1520)
  await expect(dialog).toContainText('ELEC')
  expect(await dialog.evaluate(d=>d.scrollWidth-d.clientWidth)).toBe(0)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(page.getByRole('button',{name:'仪表反馈'})).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('Enter')
  await close.click()
  await expect(trigger).toBeFocused()
  await expect(page).toHaveURL(/#a320\/guide\/power\/3$/)
  await page.getByRole('button',{name:'确认本段'}).click()
  await page.getByRole('button',{name:'伴学工具'}).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button',{name:'撤销本段确认'})).toBeVisible()
  await expect(page.locator('.guide-step[open]').getByRole('img')).toHaveJSProperty('naturalWidth',1520)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0)
  await page.goto('/companion/#737/guide/power/4')
  await page.getByRole('button',{name:'仪表反馈'}).click()
  await expect(page.locator('.guide-step[open]').getByRole('img')).toHaveJSProperty('naturalWidth',1520)
  await expect(page.getByRole('button',{name:'确认本段'})).toBeVisible()
  expect(other).toEqual([])
})

test('缺图时能按文字继续核对外电并朗读当前步',async({page,context})=>{
  await context.route('**/companion/air-*.webp',route=>route.abort())
  await page.addInitScript(()=>{
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {
      text:string
      constructor(text:string){this.text=text}
    }})
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[{name:'本机普通话',lang:'zh-CN',localService:true}],
      speak:(line:SpeechSynthesisUtterance)=>console.log(line.text),cancel:()=>{}
    }})
  })
  await page.goto('/companion/#737/guide/power/2')
  const step=page.locator('.guide-step[open]')
  await expect(step.getByText(/图片未加载/).first()).toBeVisible()
  await expect(step).toContainText('看蓝色 GRD POWER AVAILABLE')
  await expect(step).toContainText('已亮就保留 GPU')
  await expect(step).toContainText('灯灭且本题允许请求时，再请求地勤')
  await expect(step).toContainText('游戏先核对本局的机位与地勤服务')
  await page.getByRole('button',{name:'伴学工具'}).click()
  const spoken=page.waitForEvent('console',line=>line.text().includes('已亮就保留 GPU'))
  await page.getByRole('button',{name:'朗读本段'}).click()
  expect((await spoken).text()).toMatch(/灯灭且本题允许请求时，再请求地勤.*不能证明已经接入/s)
  await page.keyboard.press('Escape')
  await page.getByRole('button',{name:'确认本段'}).click()
  await expect(page.getByRole('button',{name:'撤销本段确认'})).toBeVisible()
})

test('窄屏接着点下一步就能看到目标，横屏看反馈仍能直接关闭',async({page})=>{
  await page.setViewportSize({width:320,height:680})
  await page.goto('/companion/#737/guide/power/1')
  await page.getByRole('button',{name:'大字'}).click()
  await page.locator('.guide-step summary').nth(1).click()
  await expect(page.getByRole('button',{name:/放大.*GRD POWER AVAILABLE/})).toBeInViewport({ratio:1})
  await page.setViewportSize({width:667,height:320})
  await page.locator('.guide-step summary').nth(2).click()
  const image=page.getByRole('button',{name:/放大.*GRD PWR/})
  await expect(image).toBeInViewport({ratio:1})
  await image.click()
  const dialog=page.getByRole('dialog')
  await dialog.getByRole('button',{name:'仪表反馈'}).click()
  await expect(dialog.locator('.target')).toBeInViewport({ratio:1})
  await expect(dialog.getByRole('button',{name:'关闭'})).toBeInViewport({ratio:1})
})

test('大图切到缺失的反馈图后按 Esc，焦点落回本步选中的反馈按钮',async({page,context})=>{
  await context.route('**/companion/air-a320-elec.webp',route=>route.abort())
  await page.goto('/companion/#a320/guide/power/3')
  await page.getByRole('button',{name:/放大.*EXT PWR/}).click()
  const dialog=page.getByRole('dialog')
  await dialog.getByRole('button',{name:'仪表反馈'}).click()
  await expect(dialog.getByRole('status')).toContainText('图片未加载')
  await page.keyboard.press('Escape')
  const feedback=page.locator('.guide-step[open]').getByRole('button',{name:'仪表反馈'})
  await expect(feedback).toHaveAttribute('aria-pressed','true')
  await expect(feedback).toBeFocused()
})
