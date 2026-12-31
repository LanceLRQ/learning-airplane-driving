import { expect, test, type Page } from '@playwright/test'

test.describe.configure({mode:'parallel'})

async function setup(page:Page) {
  await page.goto('/#/cockpit')
  await page.getByRole('button',{name:'自动驾驶带练',exact:true}).click()
  await expect(page.getByRole('button',{name:'断开与恢复',exact:true})).toBeVisible()
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const tap=(name:string)=>button(name).click()
  await tap('断开与恢复')
  const lesson=page.locator('.ground')
  const hit=async(drag=false)=>{
    await tap('找位置')
    const pin=page.locator('.pin')
    await expect(pin).toBeVisible()
    const r=(await pin.boundingBox())!
    const x=r.x+r.width/2,y=r.y+r.height/2
    await page.mouse.move(x,y)
    await page.mouse.down()
    if (drag) await page.mouse.move(x+60,y-30)
    await page.mouse.up()
    await expect(pin).toBeHidden()
  }
  return {button,tap,hit,lesson,samples:lesson.locator('.sample b'),view:page.getByLabel('左座视区')}
}

test('断开与恢复可进入，A 实点红键断开、确认，误读纠正后读回两栏',async({page})=>{
  await page.setViewportSize({width:1280,height:800})
  const {button,tap,hit,lesson,samples,view}=await setup(page)
  await expect(lesson).toContainText('用红键断开 AP')
  await expect(button('声音')).toHaveAttribute('aria-pressed','false')
  await tap('隐藏驾驶盘')
  await hit(true)
  await expect(lesson).toContainText('再按红键确认')
  await tap('暂停练习')
  await expect(button('AP DISC')).toBeDisabled()
  const time=await button('继续练习').innerText()
  await tap('G1000')
  // 暂停跨过整个手动提示窗口，恢复后仍能确认。
  await page.waitForTimeout(5100)
  await expect(button('继续练习')).toHaveText(time)
  await tap('继续练习')
  await hit()
  await expect(lesson).toContainText('点读退出后的 AP 栏')
  await tap('G1000')
  await view.press('Enter')
  await expect(lesson.getByRole('status')).toContainText('位置不符')
  await expect(samples).toHaveCount(0)
  await hit()
  await expect(samples).toHaveText(['空白'])
  await hit()
  await expect(samples).toHaveText(['空白','ROL'])
  await expect(lesson).toContainText('断开与恢复完成')
  await tap('操作回放')
  await expect(lesson).toContainText('正在回放')
  await expect(lesson).toContainText('断开与恢复完成',{timeout:15000})
  await tap('重新开始')
  await expect(button('操作回放')).toBeDisabled()
  await expect(samples).toHaveCount(0)
  await tap('通电观察')
  await expect(button('AP DISC')).toHaveCount(0)
})

test('B 窄屏静音，收起提示后用键盘读回红白 AP、确认和恢复接通',async({page})=>{
  await page.setViewportSize({width:1024,height:768})
  const {button,tap,lesson,samples,view}=await setup(page)
  await tap('换组初值')
  await tap('关闭提示')
  await expect(button('找位置')).toHaveCount(0)
  const press=(name:string)=>button(name).press('Enter')
  async function read() {
    await press('G1000')
    for (const key of ['ArrowUp','ArrowUp','Shift+ArrowUp','Shift+ArrowLeft','Shift+ArrowLeft','Enter']) await view.press(key)
  }
  await press('指引失效')
  await read()
  await expect(samples).toHaveText(['红白 AP'])
  await press('AP DISC')
  await press('右框 AP')
  await read()
  await expect(samples).toHaveText(['红白 AP'])
  await press('恢复指引')
  await press('左框 AP')
  await read()
  await expect(samples).toHaveText(['红白 AP','AP'])
  await expect(lesson).toContainText('断开与恢复完成')
  await tap('换组初值')
  await expect(lesson).toContainText('固定巡航 · A 组')
  await expect(samples).toHaveCount(0)
  await expect(button('指引失效')).toHaveCount(0)
})

test('静音不确认自动告警，暂停与离场停止输出，B 实点取证和恢复',async({page})=>{
  // 旁路分析实际送到扬声器的信号，保留原有连接。不请求任何录音权限。
  await page.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(this:AudioNode,...args:Parameters<typeof connect>){
      const target:unknown=args[0]
      if (target===this.context.destination) {
        const analyser=this.context.createAnalyser()
        analyser.fftSize=2048
        analyser.smoothingTimeConstant=0
        this.connect(analyser)
        Object.assign(window,{analyser})
      }
      return Reflect.apply(connect,this,args)
    } as typeof connect
  })
  const level=()=>page.evaluate(()=>{
    const a=(window as Window & {analyser?:AnalyserNode}).analyser
    if (!a || a.context.state!=='running') return -120
    const data=new Float32Array(a.frequencyBinCount)
    a.getFloatFrequencyData(data)
    return Math.max(-120,data[Math.round(880*a.fftSize/a.context.sampleRate)])
  })
  const sound=()=>expect.poll(level,{intervals:[40]}).toBeGreaterThan(-40)
  const quiet=async()=>{
    await expect.poll(level).toBeLessThan(-50)
    for (let i=0;i<7;i++) {
      await page.waitForTimeout(80)
      expect(await level()).toBeLessThan(-50)
    }
  }
  const {tap,hit,lesson,samples}=await setup(page)
  await tap('换组初值')
  await tap('指引失效')
  await quiet()
  await tap('声音')
  await sound()
  await tap('暂停练习')
  await quiet()
  await tap('继续练习')
  await sound()
  await tap('声音')
  await quiet()
  await tap('声音')
  await sound()
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document,'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await quiet()
  await tap('继续练习')
  await sound()
  await hit()
  await expect(samples).toHaveText(['红白 AP'])
  await hit()
  await quiet()
  await expect(lesson).toContainText('恢复指引条件')
  await tap('恢复指引')
  await hit()
  await hit()
  await expect(lesson).toContainText('断开与恢复完成')
  await tap('操作回放')
  await sound()
  await tap('停止回放')
  await quiet()
  await tap('指引失效')
  await sound()
  await tap('冷舱练习')
  await quiet()
})

test('驾驶位查找和辨认不触发 AP DISC，邻键不操作，键盘按钮和定位分开',async({page})=>{
  await page.setViewportSize({width:2000,height:1018})
  const {button,tap,lesson}=await setup(page)
  await tap('查找控件')
  const dialog=page.getByRole('dialog',{name:'查找控件'})
  await dialog.getByRole('searchbox').fill('AP DISC')
  await dialog.getByRole('button',{name:/自动驾驶断开键.*部分可用/}).press('Enter')
  await expect(button('操作回放')).toBeDisabled()
  await expect(button('AP DISC')).toHaveCount(1)
  await tap('关闭定位')
  const click=(x:number,y:number)=>page.getByLabel('C172 三维座舱').click({position:{x,y}})
  await click(394,705)
  await expect(page.locator('.selected')).toContainText('电动配平键')
  await expect(lesson).toContainText('用红键断开 AP')
  await tap('对照 ELEV TRIM')
  await expect(page.getByRole('slider',{name:'升降舵配平轮'})).toHaveValue('0')
  await tap('对照 TRIM')
  await tap('辨认控件')
  await click(412,703)
  await expect(page.locator('.selected')).toContainText('自动驾驶断开键')
  await expect(button('操作回放')).toBeDisabled()
  await tap('返回操作')
  await click(412,703)
  await expect(lesson).toContainText('再按红键确认')
  await click(412,703)
  await expect(lesson).toContainText('点读退出后的 AP 栏')
})
