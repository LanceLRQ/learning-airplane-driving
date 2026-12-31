import { expect, test, type Page } from '@playwright/test'

// 旁听真实 Web Audio 节点。只统计活动循环、短声和声像，不向程序注入飞机状态。
async function listen(page:Page) {
  await page.addInitScript(()=>{
    const contexts:AudioContext[]=[],loops=new Set<AudioBufferSourceNode>()
    const taps:number[]=[],pans:StereoPannerNode[]=[]
    Object.assign(window,{heard:()=>({
      active:contexts.filter(c=>c.state!=='closed').length,
      loops:[...loops].filter(s=>s.context.state==='running').length,
      taps,pan:pans.at(-1)?.pan.value,time:contexts.at(-1)?.currentTime
    })})
    window.AudioContext=class extends AudioContext {
      constructor(){super();contexts.push(this)}
      override createStereoPanner() {
        const node=super.createStereoPanner()
        pans.push(node)
        return node
      }
      override createBufferSource() {
        const node=super.createBufferSource()
        const start=node.start.bind(node),stop=node.stop.bind(node)
        node.start=(...args)=>{
          if(node.loop) loops.add(node)
          else taps.push(node.buffer!.duration)
          start(...args)
        }
        node.stop=when=>{loops.delete(node);stop(when)}
        return node
      }
    }
  })
  return ()=>page.evaluate(()=>(window as unknown as {heard:()=>{active:number;loops:number;taps:number[];pan:number;time:number}}).heard())
}

for(const plane of ['737','a320']) {
  test(plane+' 认识座舱的启动选择器到限位后同向再转静默，反向转动仍响',async({page})=>{
    const heard=await listen(page)
    const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
    const canvas=page.locator('canvas[aria-label$="三维座舱"]')
    const status=page.getByRole('status'),boeing=plane==='737'
    await page.goto('/#/cockpit/'+plane)
    await expect(canvas).toBeVisible({timeout:25000})
    await click('认识座舱')
    await click('声音')
    await click(boeing?'左转 / 退':'左转')
    if(boeing) {
      await canvas.press(']')
      await canvas.press(']')
    } else await page.getByLabel('俯身近看').selectOption('启动面板')
    await canvas.press('Enter')
    await expect(status).toHaveText(boeing?'2 号 · ENGINE START · GRD':'ENG MODE · 左转')
    const first=await heard()
    expect(first.taps).toHaveLength(1)
    // 同一音频时刻的触点会合并，等音频时钟前进后再试止挡。
    await expect.poll(async()=>(await heard()).time).toBeGreaterThan(first.time)
    await canvas.press('Enter')
    if(boeing) await expect(status).toContainText('已到限位 · GRD')
    expect((await heard()).taps).toHaveLength(1)
    await click(boeing?'右转 / 进':'右转')
    await canvas.press('Enter')
    await expect(status).toContainText(boeing?'OFF':'右转')
    expect((await heard()).taps).toHaveLength(2)
    await click('自动')
    await canvas.press('Home')
    for(let i=0;i<(boeing?10:2);i++) await canvas.press(']')
    await canvas.press('Enter')
    await expect(status).toContainText(boeing?'按下后弹回':'AP 1 · 按下')
    const pressed=await heard()
    expect(pressed.taps).toHaveLength(3)
    await expect.poll(async()=>(await heard()).time).toBeGreaterThan(pressed.time)
    await canvas.press('Enter')
    expect((await heard()).taps).toHaveLength(4)
  })

  test(plane+' 单发带转，暂停、查卡、回放、画面中断和换机后只保留当前声音',async({page})=>{
    const heard=await listen(page)
    const loops=(n:number)=>expect.poll(async()=>(await heard()).loops).toBe(n)
    const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
    const canvas=page.locator('canvas[aria-label$="三维座舱"]')
    await page.goto('/#/cockpit/'+plane)
    await click('双发与关车')
    await expect(canvas).toBeVisible({timeout:25000})
    const boeing=plane==='737'
    await page.getByLabel('双发情景').selectOption(boeing?'ready':'one')
    if(boeing) await expect(page.getByLabel('机长视区')).toHaveAttribute('aria-busy','false')
    const base=boeing?2:3
    expect((await heard()).active).toBe(0)
    await click('声音')
    await loops(base)
    if(boeing) {
      await canvas.press(']')
      await canvas.press(']')
      await canvas.press('Enter')
      await expect(page.getByRole('status')).toContainText('GRD')
    } else {
      await click('启动面板')
      await canvas.click({position:{x:938,y:341}})
      await expect(page.getByRole('status')).toContainText('ENG 2 MASTER · ON')
    }
    await loops(base+1)
    await click('暂停')
    await loops(0)
    await click('继续练习')
    await loops(base+1)
    await click('辨认控件')
    await loops(0)
    await click('回到练习')
    await loops(base+1)
    if(boeing) {
      await page.getByText('操作记录 · 1').click()
      await page.getByRole('button',{name:/^1\s+ENGINE START 2/}).click()
    } else await click('查看回放')
    await loops(0)
    await click('退出回放')
    await loops(base+1)
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await loops(0)
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
    await loops(base+1)
    for(const hidden of [true,false]) {
      await page.evaluate(value=>{
        Object.defineProperty(document,'hidden',{configurable:true,value})
        document.dispatchEvent(new Event('visibilitychange'))
      },hidden)
      await loops(hidden?0:base+1)
    }
    const ext=await canvas.evaluateHandle((node:HTMLCanvasElement)=>node.getContext('webgl2')!.getExtension('WEBGL_lose_context')!)
    await ext.evaluate(e=>e.loseContext())
    await expect(page.getByRole('dialog',{name:'三维画面中断'})).toBeVisible()
    await loops(0)
    await ext.evaluate(e=>e.restoreContext())
    await click('继续练习')
    await loops(base+1)
    await click('推进模拟')
    await loops(base+1)
    expect((await heard()).taps).toHaveLength(1)
    await click('声音')
    await loops(0)
    await click('声音')
    await loops(base+1)
    await page.evaluate(other=>{location.hash='/cockpit/'+other},boeing?'a320':'737')
    await expect.poll(async()=>(await heard()).active).toBe(0)
    await expect(page.getByRole('button',{name:'声音'})).toHaveAttribute('aria-pressed','false')
    await click('声音')
    await expect.poll(async()=>(await heard()).active).toBe(1)
    await page.getByRole('link',{name:'课程中心'}).click()
    await expect.poll(async()=>(await heard()).active).toBe(0)
  })

  test(plane+' 拒播与没有设备时，仍能看到完整的实物操作反馈',async({page})=>{
    await page.addInitScript(()=>{
      if(location.search) Object.defineProperty(window,'AudioContext',{value:undefined})
      else AudioContext.prototype.resume=()=>Promise.reject(new DOMException('denied','NotAllowedError'))
    })
    const errors:string[]=[]
    page.on('pageerror',e=>errors.push(e.message))
    const canvas=page.locator('canvas[aria-label$="三维座舱"]')
    const sound=page.getByRole('button',{name:'声音'})
    for(const query of ['','?silent']) {
      await page.goto('/'+query+'#/cockpit/'+plane)
      await expect(canvas).toBeVisible({timeout:25000})
      if(!query) await sound.click()
      await expect(sound).toBeDisabled()
      await expect(sound).toHaveAttribute('aria-pressed','false')
      await page.getByRole('button',{name:'电源近看'}).click()
      await canvas.press(']')
      await canvas.press('Enter')
      await expect(page.getByRole('status')).toContainText(plane==='737'?'BAT ON':'BAT 1 · AUTO')
    }
    expect(errors).toEqual([])
  })
}

test('737 只响一次护盖，GRD PWR 按下与回中分别发声，读灯静默',async({page})=>{
  const heard=await listen(page)
  await page.goto('/#/cockpit/737')
  const canvas=page.getByLabel('737 MAX 8 三维座舱')
  await expect(canvas).toBeVisible({timeout:25000})
  await page.getByRole('button',{name:'声音'}).click()
  await page.getByRole('button',{name:'电源近看'}).click()
  await canvas.press(']')
  await canvas.press('Enter')
  await expect(page.getByRole('status')).toContainText('BAT ON')
  expect((await heard()).taps).toHaveLength(1)
  await canvas.press(']')
  await page.keyboard.down('Enter')
  expect((await heard()).taps).toHaveLength(2)
  await page.keyboard.up('Enter')
  await expect(page.getByRole('status')).toContainText('ON 请求')
  await canvas.press(']')
  await canvas.press('Enter')
  await expect(page.getByRole('status')).toContainText('蓝灯亮')
  const {taps}=await heard()
  expect(taps).toHaveLength(3)
  expect(new Set(taps).size).toBe(3)
})

test('A320 转头与前探后按同一电瓶键，声音从当前眼点的同一侧传来',async({page})=>{
  const heard=await listen(page)
  await page.goto('/#/cockpit/a320')
  const canvas=page.getByLabel('A320neo 三维座舱')
  await expect(canvas).toBeVisible({timeout:25000})
  await page.getByRole('button',{name:'声音'}).click()
  await page.getByRole('button',{name:'电源近看'}).click()
  await canvas.press(']')
  await canvas.press('Enter')
  const first=(await heard()).pan
  await canvas.press('Shift+ArrowLeft')
  await canvas.press('Enter')
  const turned=(await heard()).pan
  await canvas.press('=')
  await canvas.press('Enter')
  const closer=await heard()
  expect(closer.taps).toHaveLength(3)
  expect(turned).toBeGreaterThan(first)
  expect(closer.pan).toBeGreaterThan(turned)
})

test('737 单声道仍能练习，按实际得气的组件增减风声',async({page})=>{
  const heard=await listen(page)
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await page.goto('/#/cockpit/737')
  await page.evaluate(()=>Object.defineProperty(AudioDestinationNode.prototype,'maxChannelCount',{value:1}))
  await click('地面系统')
  await expect(page.getByLabel('737 MAX 8 三维座舱')).toBeVisible({timeout:25000})
  await page.getByLabel('系统情景').selectOption('packs')
  await expect(page.getByLabel('机长视区')).toHaveAttribute('aria-busy','false')
  await click('声音')
  await expect.poll(async()=>(await heard()).loops).toBe(3)
  await click('气源')
  await page.mouse.click(760,545)
  await expect(page.getByRole('status')).toContainText('ISOLATION VALVE · OPEN')
  await expect.poll(async()=>(await heard()).loops).toBe(4)
  await page.mouse.click(759,815)
  await expect(page.getByRole('status')).toContainText('APU BLEED · OFF')
  await expect.poll(async()=>(await heard()).loops).toBe(1)
  expect((await heard()).pan).toBeUndefined()
  await click('地面供电')
  await expect.poll(async()=>(await heard()).loops).toBe(0)
})

test('737 试音在暂停、回放和切回前台后不补播，重新选监听仍可听',async({page})=>{
  const heard=await listen(page)
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  const samples=async()=>(await heard()).taps.filter(seconds=>seconds>.6).length
  await page.goto('/#/cockpit/737')
  await click('航电输入')
  const canvas=page.getByLabel('737 MAX 8 三维座舱')
  await expect(canvas).toBeVisible({timeout:25000})
  await page.getByLabel('航电情景').selectOption('radio-B')
  await click('声音')
  await click('ACP')
  const press=()=>canvas.click({position:{x:482,y:364}})
  await press()
  await expect(page.getByText(/课堂试音/)).toBeVisible()
  await expect.poll(samples).toBe(1)
  await click('暂停')
  await click('继续练习')
  await page.getByText('操作记录 · 1').click()
  await page.getByRole('button',{name:/^1\s+/}).click()
  await click('退出回放')
  for(const hidden of [true,false]) await page.evaluate(value=>{
    Object.defineProperty(document,'hidden',{configurable:true,value})
    document.dispatchEvent(new Event('visibilitychange'))
  },hidden)
  await press()
  await expect(page.getByText(/课堂试音/)).toHaveCount(0)
  expect(await samples()).toBe(1)
  await press()
  await expect.poll(samples).toBe(2)
  await click('声音')
  await press()
  await expect(page.getByText(/课堂试音/)).toHaveCount(0)
  await press()
  await expect(page.getByText(/课堂试音/)).toBeVisible()
  expect(await samples()).toBe(2)
  await click('声音')
  await expect.poll(samples).toBe(3)
})

test('运行中的 737 启动选择器和回落中的空客主开关不动时，没有换档声',async({page})=>{
  const heard=await listen(page)
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  const canvas=page.locator('canvas[aria-label$="三维座舱"]')
  await page.goto('/#/cockpit/737')
  await click('双发与关车')
  await page.getByLabel('双发情景').selectOption('running')
  await expect(page.getByLabel('机长视区')).toHaveAttribute('aria-busy','false')
  await click('声音')
  await canvas.press(']')
  await canvas.press(']')
  await canvas.press('Enter')
  await expect(page.getByRole('status')).toContainText('ENGINE START 2')
  expect.soft((await heard()).taps).toHaveLength(0)
  await page.goto('/#/cockpit/a320')
  await click('双发与关车')
  await page.getByLabel('双发情景').selectOption('one')
  await click('声音')
  await click('启动面板')
  await canvas.click({position:{x:938,y:341}})
  await expect(page.getByRole('status')).toContainText('ENG 2 MASTER · ON')
  await canvas.click({position:{x:938,y:232}})
  await expect(page.getByRole('status')).toContainText('已中断带转')
  const count=(await heard()).taps.length
  await canvas.click({position:{x:938,y:341}})
  await expect(page.getByRole('status')).toContainText('OFF')
  expect((await heard()).taps).toHaveLength(count)
})

test('737 定向拨动护盖、引气和组件开关，只在档位变化时响',async({page})=>{
  const heard=await listen(page)
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  const canvas=page.getByLabel('737 MAX 8 三维座舱')
  await page.goto('/#/cockpit/737')
  await click('地面系统')
  await expect(canvas).toBeVisible()
  await click('声音')
  await click('下拨 / 右转')
  for (const [index,mark] of [[0,'BAT ON'],[12,'APU BLEED · ON'],[15,'L PACK · HIGH']] as const) {
    await canvas.press('Home')
    for(let i=0;i<=index;i++) await canvas.press(']')
    const count=(await heard()).taps.length
    await canvas.press('Enter')
    await expect(page.getByRole('status')).toContainText(mark)
    expect((await heard()).taps).toHaveLength(count+1)
    await canvas.press('Enter')
    expect.soft((await heard()).taps).toHaveLength(count+1)
  }
})
