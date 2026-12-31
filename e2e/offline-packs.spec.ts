import { expect, test, type Page } from '@playwright/test'

const tools=(page:Page)=>page.getByRole('button',{name:'伴学工具',exact:true})
const firstPack=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})

test('新平板先选机，下载按实际文件计数，断网重开并切机时指明缺包',async({page,context})=>{
  const requests:string[]=[]
  context.on('request',r=>requests.push(r.url()))
  await page.setViewportSize({width:820,height:1080})
  await page.goto('/companion/?offline=choose')
  await expect(page.getByRole('heading',{name:'选择离线机型'})).toBeVisible()
  expect(requests.filter(url=>url.endsWith('.webp'))).toEqual([])
  await firstPack(page,'A320neo').click()
  await tools(page).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
  expect(requests.some(url=>/air-737-|\/double.webp|\.glb|^https:/.test(url))).toBe(false)
  await page.close()
  await context.setOffline(true)
  const reopened=await context.newPage()
  expect((await reopened.goto('/companion/#a320/guide/power/3'))?.fromServiceWorker()).toBe(true)
  await expect(reopened.locator('.guide-step[open]').getByRole('img')).toHaveJSProperty('naturalWidth',1520)
  await reopened.goto('/companion/#compare')
  await tools(reopened).click()
  await expect(reopened.getByText('本任务可离线阅读')).toBeVisible()
  await reopened.keyboard.press('Escape')
  await reopened.goto('/companion/#737/guide/power/1')
  await expect(reopened.locator('.guide-step[open]').getByText(/此图未离线保存/).first()).toBeVisible()
  await tools(reopened).click()
  await expect(reopened.getByText(/737 MAX 8 图解尚未下载/)).toBeVisible()
  await context.setOffline(false)
  requests.length=0
  await reopened.getByRole('button',{name:'下载或修复'}).click()
  await expect(reopened.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
  expect(requests.some(url=>url.includes('air-a320-'))).toBe(false)
  await context.setOffline(true)
  await reopened.getByRole('link',{name:'按机型打开伴学'}).click()
  await firstPack(reopened,'737 MAX 8').click()
  await tools(reopened).click()
  await expect(reopened.getByText('本任务可离线阅读')).toBeVisible()
  await reopened.keyboard.press('Escape')
  await reopened.goto('/companion/#737/guide/power/1')
  await reopened.reload()
  await expect(reopened.locator('.guide-step[open]').getByRole('img')).toHaveJSProperty('naturalWidth',1520)
})

for(const previous of [null,'{"id":"modes-A","kind":"solo","actions":[],"date":42}']) {
  test((previous?'旧考卷':'空白档')+' 单独下载 737，清空缓存并修复后仍能断网读新段落',async({page,context})=>{
    const key='learning-airplane-driving:737:exam:v1:modes-A:solo:42:historical'
    await page.goto('/companion/?offline=choose')
    if(previous) await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,previous])
    await firstPack(page,'737 MAX 8').click()
    await tools(page).click()
    await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
    await page.close()
    await context.setOffline(true)
    const reader=await context.newPage()
    expect((await reader.goto('/companion/#737/guide/power/1'))?.fromServiceWorker()).toBe(true)
    await expect(reader.locator('.guide-step[open]').getByRole('img')).toHaveJSProperty('naturalWidth',1520)
    await reader.getByText('游戏里怎么对照').click()
    await expect(reader.locator('.game-check').getByText(/查看原文需联网/)).toBeVisible()
    await reader.evaluate(async()=>{
      for(const name of await caches.keys()) await caches.delete(name)
    })
    await tools(reader).click()
    await expect(reader.getByText('737 MAX 8 图解尚未下载')).toBeVisible()
    expect(await reader.evaluate(k=>localStorage.getItem(k),key)).toBe(previous)
    await context.setOffline(false)
    await reader.getByRole('button',{name:'下载或修复'}).click()
    await expect(reader.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
    await reader.close()
    await context.setOffline(true)
    const next=await context.newPage()
    expect((await next.goto('/companion/#737/guide/plan/2'))?.fromServiceWorker()).toBe(true)
    await expect(next.locator('.guide-step[open]').getByRole('img')).toHaveJSProperty('naturalWidth',1520)
    expect(await next.evaluate(k=>localStorage.getItem(k),key)).toBe(previous)
  })
}

test('弱网中断后续传只取缺图，缓存内同长度损坏也可单独修复',async({page,context})=>{
  const target='/companion/air-a320-elec.webp'
  let broken=true
  const downloads:string[]=[]
  await context.route('**/companion/air-a320-*.webp',async route=>{
    const path=new URL(route.request().url()).pathname
    downloads.push(path)
    if (broken && (path===target || downloads.length>24)) return route.abort()
    await new Promise(resolve=>setTimeout(resolve,40))
    await route.continue()
  })
  await page.goto('/companion/?offline=choose')
  await firstPack(page,'A320neo').click()
  await tools(page).click()
  const progress=page.getByRole('progressbar',{name:'离线文件'})
  await expect.poll(()=>progress.evaluate(el=>{
    const bar=el as HTMLProgressElement
    return bar.value>0 && bar.value<bar.max
  })).toBe(true)
  await expect(page.getByText('离线准备失败，请联网阅读')).toBeVisible({timeout:15000})
  const saved=await page.evaluate(async()=>{
    const cache=await caches.open((await caches.keys())[0])
    return (await cache.keys()).map(k=>new URL(k.url).pathname).filter(path=>path.includes('air-a320-'))
  })
  expect(saved.length).toBeGreaterThan(0)
  expect(saved.length).toBeLessThanOrEqual(24)
  broken=false
  downloads.length=0
  await page.reload()
  await tools(page).click()
  await page.getByRole('button',{name:'下载或修复'}).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
  expect(downloads).toContain(target)
  expect(downloads.filter(path=>saved.includes(path))).toEqual([])
  await page.evaluate(async path=>{
    const cache=await caches.open((await caches.keys())[0])
    const key=(await cache.keys()).find(k=>new URL(k.url).pathname===path)!
    const body=new Uint8Array(await (await cache.match(key))!.arrayBuffer())
    body[0]^=1
    await cache.put(key,new Response(body))
  },target)
  downloads.length=0
  await page.keyboard.press('Escape')
  await tools(page).click()
  await expect(page.getByText('离线准备失败，请联网阅读')).toBeVisible()
  await page.getByRole('button',{name:'下载或修复'}).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible()
  expect(downloads).toEqual([target])
})

test('修订升级沿用旧 Workbox 键，待旧页关闭后仅替换过期文件',async({page,context})=>{
  await page.goto('/companion/?offline=choose')
  await firstPack(page,'A320neo').click()
  await tools(page).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible()
  const target='/companion/air-a320-elec.webp'
  await page.evaluate(async path=>{
    const cache=await caches.open((await caches.keys())[0])
    const key=(await cache.keys()).find(k=>new URL(k.url).pathname===path)!
    const prior=new URL(key.url)
    prior.searchParams.set('__WB_REVISION__','previous-edition')
    await cache.put(prior,new Response('上一版图解'))
    await cache.delete(key)
  },target)
  const requests:string[]=[]
  context.on('request',r=>{
    if(r.serviceWorker() && r.url().endsWith('.webp')) requests.push(new URL(r.url()).pathname)
  })
  await page.evaluate(()=>navigator.serviceWorker.register('/companion/sw.js?pack=a320&v=2'))
  await expect.poll(()=>page.evaluate(async()=>!!(await navigator.serviceWorker.ready).waiting)).toBe(true)
  expect(requests).toEqual([target])
  await page.close()
  await context.setOffline(true)
  const next=await context.newPage()
  await next.goto('/companion/#a320/guide/power/3')
  await expect(next.locator('.guide-step[open]').getByRole('img')).toHaveJSProperty('naturalWidth',1520)
  expect(await next.evaluate(async()=>{
    const cache=await caches.open((await caches.keys())[0])
    return (await cache.keys()).filter(k=>k.url.includes('previous-edition')).length
  })).toBe(0)
})

test('单张 C172 图解未下载时，仍能断网打开已缓存的两机速查',async({page,context})=>{
  await context.route('**/companion/double.webp',route=>route.abort())
  await page.goto('/companion/#3')
  await tools(page).click()
  await expect(page.getByText('离线准备失败，请联网阅读')).toBeVisible()
  await page.keyboard.press('Escape')
  await context.setOffline(true)
  for(const [model,label] of [['737','737 MAX 8'],['a320','A320neo']]) {
    await page.goto('/companion/#'+model)
    await expect(page.getByRole('heading',{name:label+' 速查',exact:true})).toBeVisible()
  }
})
