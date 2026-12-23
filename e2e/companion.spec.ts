import { expect, test, type Page } from '@playwright/test'

const button=(page:Page,name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'})
const link=(page:Page,name:string)=>page.getByRole('link',{name,exact:true})
const jump=(page:Page,n:number)=>button(page,new RegExp('第 '+n+' 段')).click()
const count=(page:Page,n:number)=>expect(page.getByText('已核对 '+n+' / 5',{exact:true})).toBeVisible()

test('三处入口均可直接到达，伴学不下载三维模型或写课堂成绩',async({page})=>{
  const models:string[]=[]
  page.on('request',req=>{ if (/\.(glb|gltf|hdr|exr)$/.test(req.url())) models.push(req.url()) })
  for (const url of ['/', '/#/courses', '/#/path']) {
    await page.goto(url)
    await link(page,'游戏伴学').click()
    await expect(page).toHaveURL(/\/companion\/$/)
    await count(page,0)
  }
  const before=await page.evaluate(()=>Object.entries(localStorage).filter(([k])=>!k.includes(':companion:')))
  for (let i=0;i<5;i++) {
    await count(page,i)
    await button(page,i===4?'核对并小结':'这段已核对').click()
  }
  await expect(page.getByRole('heading',{name:'已核对 5 / 5 段'})).toBeVisible()
  await page.reload()
  await expect(button(page,'再练一轮')).toBeVisible()
  expect(await page.evaluate(()=>Object.entries(localStorage).filter(([k])=>!k.includes(':companion:')))).toEqual(before)
  expect(models).toEqual([])
})

for (const [width,height] of [[390,844],[1024,768]]) {
  test(width+' 像素下每段主操作同屏，展开全部步骤、看定位和求助均不自动打勾',async({page})=>{
    await page.setViewportSize({width,height})
    await page.goto('/companion/')
    for(let n=1;n<=5;n++){
      await jump(page,n)
      const confirm=button(page,n===5?'核对并小结':'这段已核对')
      await expect(confirm).toBeInViewport({ratio:1})
      await button(page,/展开详细步骤/).click()
      const list=page.getByRole('list',{name:'本段操作步骤'})
      const steps=list.getByRole('listitem')
      await expect(list).toBeVisible()
      expect(await steps.count()).toBeGreaterThan(1)
      for (const step of await steps.all()) {
        await expect(step).toContainText('位置')
        await expect(step).toContainText('原理')
        await expect(step).toContainText('反馈')
        await step.getByRole('button').click()
        const dialog=page.getByRole('dialog')
        await expect(dialog.getByRole('img').first()).toBeVisible()
        await expect.poll(()=>dialog.locator('img').evaluateAll(imgs=>imgs.every(i=>i instanceof HTMLImageElement && i.naturalWidth>0))).toBe(true)
        await page.keyboard.press('Escape')
      }
      await button(page,/收起详细步骤/).click()
      await button(page,'我卡住了').click()
      await button(page,'我的座舱和图里不一样').click()
      await button(page,'回到本段').click()
      await count(page,0)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  })
}

test('指定段落、存疑、恢复和补单段保留原课位置',async({page})=>{
  await page.goto('/companion/#3')
  await button(page,'点火钥匙').click()
  await button(page,'我卡住了').click()
  await button(page,/转速回零/).click()
  await button(page,'记到小结').click()
  await expect(button(page,'点火钥匙')).toHaveAttribute('aria-pressed','true')
  await count(page,0)
  await page.reload()
  await expect(button(page,'点火钥匙')).toHaveAttribute('aria-pressed','true')
  await button(page,'保留疑问').click()
  await button(page,'这段已核对').click()
  await button(page,'核对并小结').click()
  await expect(page.getByRole('heading',{name:'已核对 2 / 5 段'})).toBeVisible()
  await expect(page.getByText(/松开钥匙后，转速回零/)).toBeVisible()
  await expect(page.getByRole('link',{name:/第 4 课/})).toHaveAttribute('href','/#/courses/4')
  await button(page,'继续核对').click()
  await button(page,'核对并返回').click()
  await expect(page.getByRole('heading',{name:'已核对 3 / 5 段'})).toBeVisible()
  await expect(page.getByText(/松开钥匙后，转速回零/)).toHaveCount(0)
  await jump(page,4)
  await button(page,'查看全部段落').click()
  await button(page,'撤销本段标记').click()
  await count(page,2)
  await button(page,'回到小结').click()
  await button(page,'重新开始').click()
  await button(page,'取消').click()
  await count(page,2)
  await button(page,'重新开始').click()
  await button(page,'确认重来').click()
  await count(page,0)
})

test('旧标签页切夜读或换图都不会覆盖其他页面记录或清除的疑问',async({page,context})=>{
  await page.goto('/companion/#3')
  await expect(button(page,/第 3 段/)).toHaveAttribute('aria-current','step')
  const other=await context.newPage()
  await other.goto('/companion/')
  await expect(button(other,/第 3 段/)).toHaveAttribute('aria-current','step')
  await button(page,'我卡住了').click()
  await button(page,/转速回零/).click()
  await button(page,'记到小结').click()
  await button(other,'夜读').click()
  await expect(button(other,'夜读')).toHaveAttribute('aria-pressed','true')
  await expect(other.getByRole('status')).toContainText(/其他页面.*仅本次有效.*刷新/)
  await page.reload()
  await expect(button(page,'保留疑问')).toBeVisible()
  await other.reload()
  await expect(button(other,'保留疑问')).toBeVisible()
  await button(page,'查看全部段落').click()
  await button(page,'撤销本段标记').click()
  await button(other,'点火钥匙').click()
  await expect(other.getByRole('status')).toContainText(/其他页面/)
  await page.reload()
  await expect(button(page,/第 3 段，启动，未核对/)).toBeVisible()
})

test('存储被拒时仍可逐段阅读并记下当次进度',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}}))
  await page.goto('/companion/')
  await expect(page.getByRole('status').filter({hasText:/仅本次/})).toBeVisible()
  await button(page,'这段已核对').click()
  await count(page,1)
  await page.evaluate(()=>{location.hash='#4'})
  await expect(button(page,/第 4 段/)).toHaveAttribute('aria-current','step')
  await expect(page).toHaveURL(/\/companion\/$/)
  await count(page,1)
})

test('窄屏能把备用电池看得更大，切回周边找位置并保留原段',async({page})=>{
  await page.setViewportSize({width:360,height:740})
  await page.goto('/companion/#2')
  await button(page,'备用电池').click()
  const main=button(page,'放大示例图')
  const size=await main.locator('img').evaluate(img=>img.getBoundingClientRect().width)
  const tag=main.getByText('STBY BATT')
  const unblocked=await tag.evaluate(b=>{
    const label=b.getBoundingClientRect(), icon=b.closest('button')!.querySelector('svg')!.parentElement!.getBoundingClientRect()
    return label.right<=icon.left || label.bottom<=icon.top || label.top>=icon.bottom || label.left>=icon.right
  })
  expect(unblocked).toBe(true)
  await main.click()
  const image=page.getByRole('dialog').getByRole('img')
  await expect.poll(()=>image.evaluate(i=>i.getBoundingClientRect().width)).toBeGreaterThan(size*1.15)
  await button(page,'查看周围位置').click()
  await expect(button(page,'查看局部特写')).toBeVisible()
  await button(page,'关闭').click()
  await expect(button(page,'备用电池')).toHaveAttribute('aria-pressed','true')
  await count(page,0)
})

test('初学者能查看设备绑定方法和连续动作，再返回该段',async({page})=>{
  await page.setViewportSize({width:375,height:667})
  await page.goto('/companion/#3')
  await expect(button(page,'这段已核对')).toBeInViewport({ratio:1})
  await button(page,/展开详细步骤/).click()
  await page.getByText('键鼠怎么操作？',{exact:true}).click()
  await expect(page.getByText(/CONTROLS/)).toBeVisible()
  await button(page,'回概览').click()
  await count(page,0)
  await expect(button(page,'两处位置')).toHaveAttribute('aria-pressed','true')
})

test('平板三个入口留足点按空间，窄屏定位缩略图的图标不挡目标',async({page})=>{
  await page.setViewportSize({width:768,height:1024})
  for (const url of ['/', '/#/courses', '/#/path']) {
    await page.goto(url)
    const entry=link(page,'游戏伴学')
    await expect(entry).toBeVisible()
    expect.soft((await entry.boundingBox())!.height,url).toBeGreaterThanOrEqual(44)
  }
  await page.setViewportSize({width:320,height:640})
  await page.goto('/companion/')
  for (let i=1;i<=5;i++) {
    await jump(page,i)
    await expect(button(page,i===5?'核对并小结':'这段已核对')).toBeInViewport({ratio:1})
    await button(page,/展开详细步骤/).click()
    const hidden=await page.getByRole('listitem').evaluateAll(items=>items.filter(row=>{
      const icon=row.querySelector('button > span')!.getBoundingClientRect()
      return Array.from(row.querySelectorAll('.target')).some(target=>{
        const box=target.getBoundingClientRect()
        return icon.right>box.left && icon.left<box.right && icon.top<box.bottom && icon.bottom>box.top
      })
    }).map(row=>row.querySelector('h3')!.textContent))
    expect.soft(hidden).toEqual([])
  }
})

test('可在伴学内核对适用范围与资料，返回保留步骤和夜读',async({page})=>{
  await page.goto('/companion/#2')
  await button(page,'夜读').click()
  await button(page,/展开详细步骤/).click()
  await button(page,'适用范围与资料').click({timeout:2000})
  const info=page.getByRole('dialog',{name:'适用范围与资料'})
  await expect(info).toContainText('低海拔')
  await expect(info).toContainText('未实测')
  await expect(info.getByRole('link',{name:/172S/})).toHaveAttribute('href',/^https:.*\.pdf#page=129$/)
  await page.keyboard.press('Escape')
  await expect(button(page,'适用范围与资料')).toBeFocused()
  await expect(button(page,/收起详细步骤/)).toBeVisible()
  await page.reload()
  await expect(button(page,'夜读')).toHaveAttribute('aria-pressed','true')
  await expect(button(page,/第 2 段/)).toHaveAttribute('aria-current','step')
  await count(page,0)
})

test('示例图损坏仍可核对文字，坏档恢复后允许提前小结',async({page,context})=>{
  // 同时阻断首次页面请求和离线预缓存，刷新时也应缺图。
  await context.route('**/companion/cold.webp',route=>route.abort())
  await page.goto('/companion/')
  await button(page,'这段已核对').click()
  await page.evaluate(()=>{
    const key=Object.keys(localStorage).find(k=>k.includes(':companion:'))!
    localStorage.setItem(key,'{')
  })
  await page.reload()
  await expect(page.getByRole('status').filter({hasText:'伴学记录损坏'})).toBeVisible()
  await expect(button(page,'放大示例图')).toContainText('两块并排的大屏')
  await button(page,/展开详细步骤/).click()
  await button(page,'放大定位图，选默认双屏版').click()
  const dialog=page.getByRole('dialog')
  await expect(dialog).toContainText('两块并排的大屏')
  await expect(dialog).toContainText('搜 172')
  await button(page,'回到步骤').click()
  await button(page,'按现象求助').click()
  await button(page,'两个红钮分不清').click()
  await button(page,'记到小结').click()
  await button(page,'查看全部段落').click()
  await button(page,'查看小结').click()
  await expect(page.getByRole('heading',{name:'已核对 0 / 5 段'})).toBeVisible()
  await expect(button(page,/两个红钮分不清/)).toBeVisible()
})

test('初学者能从特写退到驾驶位找两处操作位置，关图后仍在原步骤',async({page})=>{
  await page.setViewportSize({width:320,height:640})
  await page.goto('/companion/#3')
  await button(page,/展开详细步骤/).click()
  const item=button(page,'放大定位图，先准备两个输入')
  await item.click()
  const dialog=page.getByRole('dialog')
  await button(page,'驾驶位全景').click({timeout:2000})
  await expect(dialog.getByRole('img',{name:/隐藏驾驶盘/})).toBeVisible()
  await expect(dialog.locator('.target')).toHaveCount(2)
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  await button(page,'查看局部特写').click()
  await expect(dialog.getByRole('img')).toHaveCount(2)
  await button(page,'回到步骤').click()
  await expect(item).toBeFocused()
  await count(page,0)
})

test('定位图随操作目标区分开关档位，预注和点火后能看到手柄的实际方向',async({page})=>{
  await page.goto('/companion/')
  const expected=[
    ['确认点火钥匙关闭','key'],['关闭两路航电','bank'],['把混合比拉到底','mix'],
    ['观察测试灯','test-lit'],['让备用电池待命','battery-arm'],['看清螺旋桨周围','nose'],['接通主电源两片','master-on'],['打开防撞信标','beacon-on'],
    ['开电泵准备预注','pump-on'],['把混合比推富','rich'],['切断混合比','mix'],['关掉电泵','beacon-on'],
    ['转动钥匙带转','start'],['点火即松手、推富','both','rich'],['微调油门稳住转速','rich'],
    ['按需开航行灯','nav-on'],['接通两路航电','radio-on']
  ]
  const seen:string[][]=[]
  for (const i of [1,2,3,5]) {
    await jump(page,i)
    await button(page,/展开详细步骤/).click()
    const images=await page.getByRole('listitem').evaluateAll(rows=>rows.map(row=>[
      row.querySelector('h3')!.textContent!,...Array.from(row.querySelectorAll('img'),img=>img.getAttribute('src')!.split('/').pop()!.split('.')[0])
    ]))
    seen.push(...images.filter(([name])=>expected.some(([title])=>title===name)))
  }
  expect(seen).toEqual(expected)
  await count(page,0)
})

test('续学提醒只出现在本机恢复时，指定段链接直接落在所选位置',async({page})=>{
  await page.goto('/companion/#3')
  await expect(page.getByText('上次在第 3 段')).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('上次在第 3 段')).toBeVisible({timeout:1500})
  await jump(page,2)
  await expect(page.getByText(/上次在/)).toHaveCount(0)
  await expect(page.getByText('冷舱启动',{exact:true})).toBeVisible()
})

test('留过具体疑问时，优先补这段，再回到普通的稍后核对',async({page})=>{
  await page.goto('/companion/')
  await button(page,'稍后核对').click()
  await jump(page,3)
  await button(page,'我卡住了').click()
  await button(page,/转速回零/).click()
  await button(page,'记到小结').click()
  await button(page,'查看全部段落').click()
  await button(page,'查看小结').click()
  await expect(page.getByRole('link',{name:/第 4 课/})).toBeVisible({timeout:1500})
  await button(page,'继续核对').click()
  await expect(button(page,/第 3 段/)).toHaveAttribute('aria-current','step')
  await button(page,'核对并返回').click()
  await expect(page.getByRole('link',{name:/第 2 课/})).toBeVisible()
})

test('键盘展开、求助和收起时焦点跟随正在阅读的部分',async({page})=>{
  await page.goto('/companion/#2')
  await button(page,/展开详细步骤/).press('Enter')
  await expect(page.getByRole('heading',{name:/通电 · .* 步/})).toBeFocused({timeout:1500})
  await page.keyboard.press('Tab')
  await expect(button(page,'按现象求助')).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await expect(button(page,'按现象求助')).toBeFocused()
  await button(page,'回概览').press('Enter')
  await expect(button(page,/展开详细步骤/)).toBeFocused()
})
