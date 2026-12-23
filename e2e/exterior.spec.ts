import { test, expect } from '@playwright/test'

test('从机库按需进入三维看机，旋转、缩放、切换视角，再进入同机型座舱',async({page})=>{
  const models:string[] = []
  page.on('request',r=>{
    const path=new URL(r.url()).pathname
    if (path.endsWith('.glb')) models.push(path)
  })
  await page.goto('/#/hangar/737')
  const link=page.getByRole('link',{name:'三维看机'})
  await expect(link).toHaveCount(0)
  await page.getByRole('link',{name:/Cessna 172/}).click()
  await expect(link).toBeVisible({timeout:2500})
  expect(models).toEqual([])
  await link.click()
  const area=page.getByRole('region',{name:'C172 整机观察'})
  await expect(area).toHaveAttribute('aria-busy','false',{timeout:15000})
  expect(models).toEqual(['/c172/skyhawk.glb'])
  const canvas=area.locator('canvas')
  const shot=async()=>canvas.screenshot({animations:'disabled'})
  const start=await shot()
  await page.getByRole('button',{name:'俯视'}).click()
  const overhead=await shot()
  expect(overhead.equals(start)).toBe(false)
  const box=(await canvas.boundingBox())!
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width*.65,box.y+box.height*.58,{steps:6})
  await page.mouse.up()
  await expect(page.getByRole('button',{name:'俯视'})).toHaveAttribute('aria-pressed','false')
  const turned=await shot()
  expect(turned.equals(overhead)).toBe(false)
  await area.press('+')
  const close=await shot()
  expect(close.equals(turned)).toBe(false)
  await area.press('Home')
  await expect(page.getByRole('button',{name:'全机'})).toHaveAttribute('aria-pressed','true')
  await page.reload()
  await expect(area).toHaveAttribute('aria-busy','false',{timeout:15000})
  for (const [width,height] of [[320,568],[390,844],[667,375]]) {
    await page.setViewportSize({width,height})
    await page.getByRole('button',{name:'俯视'}).click()
    const frame=(await canvas.boundingBox())!
    const tools=(await page.getByRole('button',{name:'放大',exact:true}).boundingBox())!
    expect(frame.y+frame.height).toBeLessThan(tools.y)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
    if (height>500) await expect(page.getByRole('button',{name:'侧面'})).toBeInViewport()
  }
  await page.getByRole('link',{name:'返回机库'}).click()
  await expect(area).toHaveCount(0)
  await page.setViewportSize({width:1440,height:900})
  await link.click()
  await expect(area).toHaveAttribute('aria-busy','false',{timeout:15000})
  await page.getByRole('button',{name:'进入座舱'}).click()
  await expect(page.getByLabel('C172 三维座舱')).toBeVisible({timeout:15000})
  await expect(page.getByRole('button',{name:'通电观察'})).toHaveAttribute('aria-pressed','true')
})

test('等待模型时显示进度，丢失 WebGL 后提供可用的重载按钮',async({page})=>{
  let resume!:()=>void
  const gate=new Promise<void>(resolve=>{resume=resolve})
  await page.route('**/c172/skyhawk.glb',async route=>{
    await gate
    await route.continue()
  })
  const request=page.waitForRequest('**/c172/skyhawk.glb')
  await page.goto('/#/hangar/c172/3d')
  await request
  const area=page.getByRole('region',{name:'C172 整机观察'})
  await expect(area.getByRole('status')).toBeVisible()
  resume()
  await expect(area).toHaveAttribute('aria-busy','false',{timeout:15000})
  await area.locator('canvas').evaluate((c:HTMLCanvasElement)=>{
    c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext()
  })
  await area.getByRole('button',{name:'三维显示已中断，重新加载'}).click()
  await expect(area).toHaveAttribute('aria-busy','false',{timeout:15000})
})

test('缺失整机文件时有返回入口，重载成功后仍可操作',async({page})=>{
  await page.route('**/c172/skyhawk.glb',r=>r.abort())
  await page.goto('/#/hangar/c172/3d')
  const alert=page.getByRole('alert')
  await expect(alert).toContainText('整机加载失败',{timeout:10000})
  await expect(page.getByRole('link',{name:'返回机库'})).toBeVisible()
  await page.unroute('**/c172/skyhawk.glb')
  await alert.getByRole('button',{name:'重新加载'}).click()
  await expect(page.getByRole('region',{name:'C172 整机观察'})).toHaveAttribute('aria-busy','false',{timeout:15000})
})
