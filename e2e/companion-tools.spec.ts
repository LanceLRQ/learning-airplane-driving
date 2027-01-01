import { readFile } from 'node:fs/promises'
import { readdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const button=(page:Page,name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'})
const tools=(page:Page)=>button(page,'伴学工具')

test('手机上可用键盘打开和关闭工具，本机地址不提供二维码或复制',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/companion/')
  await expect(tools(page)).toBeVisible()
  await tools(page).press('Enter')
  const dialog=page.getByRole('dialog',{name:'伴学工具'})
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('本机地址')
  await expect(dialog.getByRole('img')).toHaveCount(0)
  await expect(button(page,'复制链接')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(tools(page)).toBeFocused()
  await tools(page).click()
  await button(page,'关闭').click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('已核对 0 / 5')).toBeVisible()
})

test('语音和常亮被拒时仍能阅读',async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(window,'speechSynthesis',{value:undefined})
    Object.defineProperty(navigator,'wakeLock',{value:{request:()=>Promise.reject(new DOMException('blocked'))}})
  })
  await page.goto('/companion/')
  await expect(tools(page)).toBeVisible()
  await tools(page).click()
  await button(page,'朗读本段').click()
  await expect(page.getByText(/本机中文语音不可用/)).toBeVisible()
  await button(page,'保持常亮').click()
  await expect(page.getByText(/无法开启常亮/)).toBeVisible()
  await page.keyboard.press('Escape')
  await button(page,/展开详细步骤/).click()
  await expect(page.getByRole('list',{name:'本段操作步骤'})).toBeVisible()
})

test('仅缓存伴学，关闭原页后可断网重开并查看未读段落图',async({page,context})=>{
  await page.goto('/companion/')
  await expect(tools(page)).toBeVisible()
  await tools(page).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible()
  const cached=await page.evaluate(async()=>{
    const cached:string[]=[]
    for (const name of await caches.keys()) {
      const cache=await caches.open(name)
      for (const req of await cache.keys()) cached.push(new URL(req.url).pathname)
    }
    return cached
  })
  await page.getByRole('button',{name:'本机备份与恢复'}).click()
  await expect(page.getByRole('button',{name:'导出备份'})).toBeVisible()
  expect(await page.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).map(r=>new URL(r.scope).pathname)))
    .toEqual(['/companion/'])
  await page.keyboard.press('Escape')
  await page.goto('/companion/#a320/ext-pwr')
  await expect(page.getByRole('article')).toContainText('AVAIL')
  await page.getByRole('link',{name:'返回伴学'}).click()
  await page.getByRole('link',{name:'737 MAX 8 速查'}).click()
  await expect(page.getByRole('heading',{name:'737 MAX 8 速查'})).toBeVisible()
  await page.getByRole('link',{name:'空客与波音对照'}).click()
  await expect(page.getByRole('heading',{name:'空客与波音对照'})).toBeVisible()
  await page.goto('/companion/#carry/737')
  await expect(page.getByRole('heading',{name:'清单与疑问'})).toBeVisible()
  const assets=await page.evaluate(()=>{
    const assets=Array.from(document.querySelectorAll<HTMLScriptElement|HTMLLinkElement>('script[src],link[href]'),
      node=>new URL('href' in node?node.href:node.src).pathname)
    // 动态入口也属于伴学，按页面实际加载的脚本和样式核对完整缓存。
    for (const entry of performance.getEntriesByType('resource')) {
      const path=new URL(entry.name).pathname
      if (/^\/assets\/.+\.(js|css)$/.test(path) && !assets.includes(path)) assets.push(path)
    }
    return assets
  })
  const images=readdirSync('public/companion').filter(f=>f.endsWith('.webp')).map(f=>'/companion/'+f)
  expect(cached.sort()).toEqual(['/companion/index.html','/academy/skyhawk.webp','/academy/home.webp',...assets,...images].sort())
  await page.close()
  await context.setOffline(true)
  const offline=await context.newPage()
  const response=await offline.goto('/companion/')
  expect(response?.fromServiceWorker()).toBe(true)
  await button(offline,/第 5 段/).click()
  await button(offline,'双屏位置').click()
  await expect(offline.locator('img[src="/companion/double.webp"]')).toHaveJSProperty('naturalWidth',1520)
  await tools(offline).click()
  await expect(offline.getByText('本任务可离线阅读')).toBeVisible()
  await offline.getByRole('button',{name:'本机备份与恢复'}).click()
  await expect(offline.getByRole('button',{name:'导出备份'})).toBeVisible()
})

test('即使缺图被服务器重写为成功页面，也不能提示离线就绪',async({page,context})=>{
  await context.route('**/companion/double.webp',route=>route.fulfill({status:200,contentType:'text/html',body:'缺图'}))
  await page.goto('/companion/')
  await expect(tools(page)).toBeVisible()
  await tools(page).click()
  await expect(page.getByText('离线准备失败，请联网阅读')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(button(page,'这段已核对')).toBeVisible()
})

test('点读整段，关闭工具后继续播放，手动停止、换段和退到后台时中止',async({page})=>{
  const speech:string[]=[]
  page.on('console',m=>{ if (m.text().startsWith('voice:')) speech.push(m.text().slice(6)) })
  await page.addInitScript(()=>{
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {
      text:string
      constructor(text:string){this.text=text}
    }})
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[{name:'本机普通话',lang:'zh-CN',localService:true}],
      speak:(line:SpeechSynthesisUtterance)=>{console.log('voice:'+line.text);line.onstart?.call(line,new Event('start') as SpeechSynthesisEvent)},
      cancel:()=>console.log('voice:cancel')
    }})
  })
  await page.goto('/companion/')
  await expect(tools(page)).toBeVisible()
  await tools(page).click()
  expect(speech).toEqual([])
  await button(page,'朗读本段').click()
  await page.keyboard.press('Escape')
  await tools(page).click()
  await expect(button(page,'停止朗读')).toBeVisible()
  expect(speech[0]).toMatch(/G1000.*PARK BRAKE.*MIXTURE/s)
  await button(page,'停止朗读').click()
  await button(page,'朗读本段').click()
  await page.keyboard.press('Escape')
  await button(page,/第 2 段/).click()
  await tools(page).click()
  await button(page,'朗读本段').click()
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(button(page,'朗读本段')).toBeVisible()
  expect(speech.filter(s=>s==='cancel')).toHaveLength(3)
})

test('局域网 HTTP 也能显示正确段落的二维码，不能访问剪贴板时可手动复制',async({page})=>{
  await page.route('http://192.168.1.2/**',async route=>{
    const {pathname}=new URL(route.request().url())
    await route.fulfill({response:await page.request.get(pathname)})
  })
  await page.setViewportSize({width:390,height:844})
  await page.goto('http://192.168.1.2/companion/?score=3#3')
  await tools(page).click()
  const dialog=page.getByRole('dialog')
  await expect(dialog.getByRole('link')).toHaveAttribute('href','http://192.168.1.2/companion/#3')
  await expect(dialog.getByRole('img')).toBeVisible()
  await button(page,'复制链接').click()
  await expect(dialog).toContainText('手动复制')
  await expect(dialog).toContainText('仅支持在线阅读')
  await dialog.getByRole('link').click()
  await button(page,'关闭').click()
  await button(page,'这段已核对').click()
  await expect(button(page,/第 4 段/)).toHaveAttribute('aria-current','step')
  await page.reload()
  await expect(button(page,/第 4 段/)).toHaveAttribute('aria-current','step')
  // 先离开模拟地址，再等待重载触发的图片请求完成，避免响应随测试上下文一起释放。
  await page.goto('about:blank')
  await page.unrouteAll({behavior:'wait'})
})

test('清掉缓存后重开伴学能识别旧注册已不完整',async({page})=>{
  await page.goto('/companion/')
  await tools(page).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible()
  await page.evaluate(async()=>{
    for (const name of await caches.keys()) await caches.delete(name)
  })
  await page.keyboard.press('Escape')
  await tools(page).click()
  await expect(page.getByText('离线准备失败，请联网阅读')).toBeVisible()
  await page.reload()
  await tools(page).click()
  await expect(page.getByText('离线准备失败，请联网阅读')).toBeVisible()
})

test('常亮按需开启，可手动关闭，切到后台会释放',async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{
      const sentinel=new EventTarget()
      return Object.assign(sentinel,{release:async()=>sentinel.dispatchEvent(new Event('release'))})
    }}})
  })
  await page.goto('/companion/')
  await tools(page).click()
  const light=button(page,'保持常亮')
  await expect(light).toHaveAttribute('aria-pressed','false')
  await light.click()
  await expect(light).toHaveAttribute('aria-pressed','true')
  await light.click()
  await expect(light).toHaveAttribute('aria-pressed','false')
  await light.click()
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(light).toHaveAttribute('aria-pressed','false')
  await expect(page.getByText('常亮已关闭')).toBeVisible()
})

test('首次准备就绪后留在本页，断网也能读到未打开的图片',async({page,context})=>{
  await context.route('**/companion/*.webp',async route=>{
    const response=await route.fetch()
    await route.fulfill({response,headers:{...response.headers(),'cache-control':'no-store'}})
  })
  await page.goto('/companion/')
  await tools(page).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible()
  await context.unroute('**/companion/*.webp')
  await context.setOffline(true)
  await page.keyboard.press('Escape')
  await button(page,/第 5 段/).click()
  await button(page,'双屏位置').click()
  await expect(page.locator('img[src="/companion/double.webp"]')).toHaveJSProperty('naturalWidth',1520)
})

test('更新默认等待，切换到新版本后重新检查当前缓存',async({page,context})=>{
  await page.goto('/companion/')
  await tools(page).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible()
  await page.keyboard.press('Escape')
  const next=context.waitForEvent('serviceworker',worker=>worker.url().endsWith('?v=2'))
  await page.evaluate(()=>navigator.serviceWorker.register('/companion/sw.js?v=2'))
  await expect.poll(()=>page.evaluate(async()=>(await navigator.serviceWorker.ready).installing===null)).toBe(true)
  expect.soft(await page.evaluate(async()=>!!(await navigator.serviceWorker.ready).waiting)).toBe(true)
  // 仅在测试中模拟浏览器让新版本立即接管，确保页面不会继续向已废弃的 worker 发送消息。
  await (await next).evaluate('self.skipWaiting()')
  await expect.poll(()=>page.evaluate(async()=>(await navigator.serviceWorker.ready).active?.scriptURL)).toMatch(/\?v=2$/)
  await tools(page).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible()
})

test('关闭工具就结束本轮缓存检查，重开后不被上次的消息改写',async({page})=>{
  await page.goto('/companion/')
  await tools(page).click()
  const ready=page.getByText('本任务可离线阅读')
  await expect(ready).toBeVisible()
  await page.keyboard.press('Escape')
  await page.evaluate(()=>{
    const original=ServiceWorker.prototype.postMessage
    ServiceWorker.prototype.postMessage=(_message,transfer)=>{
      ServiceWorker.prototype.postMessage=original
      const port=(transfer as MessagePort[])[0]
      window.addEventListener('late-reply',()=>port.postMessage(false),{once:true})
    }
  })
  await tools(page).click()
  await expect(page.getByText('正在检查离线内容…')).toBeVisible()
  await button(page,'关闭').click()
  await tools(page).click()
  await expect(ready).toBeVisible()
  await page.evaluate(async()=>{
    window.dispatchEvent(new Event('late-reply'))
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  })
  await expect(ready).toBeVisible({timeout:800})
})

for (const fault of ['无响应','异常']) {
  test('缓存检查消息'+fault+'时回退到在线阅读',async({page})=>{
    await page.goto('/companion/')
    await tools(page).click()
    await expect(page.getByText('本任务可离线阅读')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.evaluate(fault=>{
      ServiceWorker.prototype.postMessage=()=>{if (fault==='异常') throw new DOMException('worker unavailable')}
    },fault)
    await tools(page).click()
    await expect(page.getByText('离线准备失败，请联网阅读')).toBeVisible()
  })
}

test('工具按用途区分三机清单、疑问和人工核对单，下载与正文一致',async({page})=>{
  await page.setViewportSize({width:320,height:640})
  for(const [path,model,entry] of [
    ['5/5','C172 G1000','c172-cold'],['workshop/mfd-b/step/2','C172 G1000','c172-mfd-off'],
    ['a320/guide/power/3','A320neo','a320-power'],['737/guide/radio/2','737 MAX 8','737-radio']
  ]) {
    await page.goto('/companion/#'+path)
    const note=page.locator('main > .source-notes, .air-guide .source-notes')
    await note.locator('summary').click()
    const original=note.getByRole('button',{name:'下载核对单',exact:true})
    const before=await page.evaluate(()=>JSON.stringify(localStorage))
    await tools(page).click()
    const dialog=page.getByRole('dialog',{name:'伴学工具'})
    const carry=button(page,'清单与疑问')
    await expect(carry).toContainText(model)
    await expect(carry).toContainText(/清单带去游戏.*疑问带回电脑/)
    const manual=dialog.getByRole('button',{name:'下载核对单',exact:true})
    await expect(manual).toContainText(model)
    await expect(manual).toContainText('人工填写')
    await expect(manual).toHaveAccessibleDescription(new RegExp(model+'.*人工填写'))
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
    const [download]=await Promise.all([page.waitForEvent('download'),manual.click()])
    expect(download.suggestedFilename()).toBe(entry+'-核对单.txt')
    await page.keyboard.press('Escape')
    await expect(tools(page)).toBeFocused()
    await expect(original).toContainText(model)
    await expect(original).toContainText('人工填写')
    const [file]=await Promise.all([page.waitForEvent('download'),original.click()])
    expect(await readFile(await file.path())).toEqual(await readFile(await download.path()))
    expect(await page.evaluate(()=>JSON.stringify(localStorage))).toBe(before)
    await tools(page).click()
    await carry.click()
    await expect(page.getByLabel('机型',{exact:true})).toHaveValue(entry.split('-')[0])
    await expect(page.getByRole('heading',{name:/带去游戏.*清单/})).toBeVisible()
    await expect(page.getByRole('heading',{name:/带回电脑.*疑问/})).toBeVisible()
  }
  await page.goto('/companion/#workshop/turnaround/start')
  await tools(page).click()
  await expect(button(page,'下载核对单')).toHaveCount(0)
  await expect(button(page,'本机备份与恢复')).toBeVisible()
})

test('737 速查只为当前可见的卡片提供核对单',async({page})=>{
  await page.setViewportSize({width:1024,height:768})
  await page.goto('/companion/#737')
  await page.getByRole('searchbox').fill('GRD PWR')
  await expect(page.getByRole('article').locator('.source-notes')).toBeVisible()
  await tools(page).click()
  const manual=page.getByRole('dialog').getByRole('button',{name:'下载核对单'})
  await expect(manual).toBeVisible()
  const [download]=await Promise.all([page.waitForEvent('download'),manual.click()])
  expect(download.suggestedFilename()).toBe('737-power-核对单.txt')
  await page.keyboard.press('Escape')
  await page.setViewportSize({width:390,height:844})
  await expect(page.getByRole('article')).toBeHidden()
  await tools(page).click()
  await expect(manual).toHaveCount(0)
})
