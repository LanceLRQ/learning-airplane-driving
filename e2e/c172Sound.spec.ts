import { expect, test, type Page } from '@playwright/test'

type Output = typeof window & {meters:AnalyserNode[]; taps:number[]}

async function cockpit(page:Page) {
  // 旁路读取 Chrome 送往扬声器的波形。极短的机械声另记录一次性音源，避免轮询漏掉。
  await page.addInitScript(()=>{
    const meters:AnalyserNode[]=[], taps:number[]=[]
    Object.assign(window,{meters,taps})
    const connect=AudioNode.prototype.connect, start=AudioBufferSourceNode.prototype.start
    AudioNode.prototype.connect=function(this:AudioNode,...args:Parameters<typeof connect>){
      const target:unknown=args[0]
      if (target===this.context.destination) {
        const meter=this.context.createAnalyser()
        this.connect(meter)
        meters.push(meter)
      }
      return Reflect.apply(connect,this,args)
    } as typeof connect
    AudioBufferSourceNode.prototype.start=function(...args) {
      if (!this.loop && this.buffer) taps.push(this.buffer.duration)
      return Reflect.apply(start,this,args)
    }
  })
  await page.goto('/#/cockpit')
  await expect(page.getByLabel('C172 三维座舱')).toBeVisible({timeout:15000})
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const tap=(name:string)=>button(name).click()
  const level=()=>page.evaluate(()=>{
    const meter=(window as Output).meters.at(-1)
    if (!meter || meter.context.state!=='running') return 0
    const data=new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(data)
    return Math.sqrt(data.reduce((sum,v)=>sum+v*v,0)/data.length)
  })
  const quiet=()=>expect.poll(level).toBeLessThan(.0001)
  const audible=async(min=.003)=>{
    // 等单次拨动和分析窗里的尾音结束，再判持续声。
    await page.waitForTimeout(180)
    await expect.poll(level).toBeGreaterThan(min)
  }
  return {button,tap,level,quiet,audible}
}

test('默认静音，拨片、回位和旋钮区分；两路风扇与电泵按电源起停',async({page})=>{
  const {button,tap,quiet,audible}=await cockpit(page)
  await expect(button('声音')).toHaveAttribute('aria-pressed','false')
  await tap('冷舱练习')
  await tap('BAT')
  expect(await page.evaluate(()=>(window as Output).meters.length)).toBe(0)
  await tap('声音')
  await expect(button('BAT')).toHaveAttribute('aria-pressed','true')
  await quiet()
  for (const bus of ['航电汇流条 1 BUS 1','航电汇流条 2 BUS 2']) {
    await tap(bus)
    await audible()
    await tap(bus)
    await quiet()
  }
  await button('TEST').press('Space')
  await tap('通电观察')
  await page.getByLabel('控件分区').selectOption({label:'飞行仪表'})
  await tap('HDG加')
  await tap('HDG加')
  const taps=await page.evaluate(()=>(window as Output).taps)
  expect(taps).toHaveLength(8)
  expect(new Set(taps).size).toBe(3)
  expect(taps[6]).toBe(taps[7])
  await page.getByLabel('控件分区').selectOption({label:'发动机'})
  await tap('电动燃油泵 FUEL PUMP')
  await audible(.012)
  await tap('声音')
  await quiet()
  await expect(button('电动燃油泵 FUEL PUMP')).toHaveAttribute('aria-pressed','true')
  await expect(button('操作回放')).toBeEnabled()
})

test('失焦、后台、暂停不漏声，恢复只用一份当前声音，退出回放不残留带转',async({page})=>{
  const {button,tap,quiet,audible}=await cockpit(page)
  await tap('声音')
  await audible()
  await page.evaluate(()=>{
    window.dispatchEvent(new Event('blur'))
    window.dispatchEvent(new Event('focus'))
  })
  await audible()
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await quiet()
  await tap('BAT')
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await quiet()
  await tap('BAT')
  await audible()
  await tap('暂停练习')
  await quiet()
  await tap('继续练习')
  await audible()
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document,'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(button('继续练习')).toBeVisible()
  await quiet()
  await tap('继续练习')
  await audible()
  expect(await page.evaluate(()=>(window as Output).meters.length)).toBe(1)
  await page.getByLabel('地面练习').selectOption('dry-start')
  await quiet()
  await button('START').focus()
  await page.keyboard.down('Space')
  await audible(.02)
  await expect(page.locator('.ground h2')).toHaveText('松开 START')
  // 录入持续带转的手势，让回放留足采样和主动停止的时长。
  await page.waitForTimeout(1200)
  await page.keyboard.up('Space')
  await quiet()
  const count=await page.evaluate(()=>(window as Output).taps.length)
  await tap('操作回放')
  await audible(.02)
  expect(await page.evaluate(()=>(window as Output).taps.length)).toBe(count)
  await tap('停止回放')
  await quiet()
  await expect(button('BOTH')).toHaveAttribute('aria-pressed','true')
})

test('离线播报期间压低背景音，静音不改变监听选择和字幕',async({page})=>{
  const {tap,level,audible,quiet}=await cockpit(page)
  await tap('声音')
  await tap('无线电带练')
  await tap('监听与发话')
  await audible(.006)
  await tap('COM 2')
  const player=page.locator('audio')
  await expect(player).toHaveJSProperty('paused',false)
  await expect.poll(level).toBeLessThan(.004)
  await player.evaluate(a=>(a as HTMLAudioElement).pause())
  await audible(.006)
  await tap('声音')
  await quiet()
  await expect(page.locator('.broadcast')).toContainText('课堂天气，信息 B')
})

test('拒绝启用音频后释放资源，仍可在无声条件下完成相同操作',async({page})=>{
  await page.addInitScript(()=>{AudioContext.prototype.resume=()=>Promise.reject(new DOMException('拒绝播放','NotAllowedError'))})
  const {button,tap}=await cockpit(page)
  await tap('声音')
  await expect(button('声音')).toBeDisabled()
  await expect(button('声音')).toHaveAttribute('aria-pressed','false')
  await expect.poll(()=>page.evaluate(()=>(window as Output).meters.at(-1)?.context.state)).toBe('closed')
  await tap('BAT')
  await expect(button('BAT')).toHaveAttribute('aria-pressed','false')
  await expect(page.locator('.telemetry')).toContainText('已断电')
})
