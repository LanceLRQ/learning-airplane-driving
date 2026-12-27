import { chromium } from '@playwright/test'
import { setTimeout as wait } from 'node:timers/promises'

const aircraft=process.argv[2]
if(!['a320','737'].includes(aircraft)) throw Error('使用 node e2e/measure-airliner.mjs a320 或 737')
const browser=await chromium.launch({channel:'chrome'})
console.log(aircraft,'Chrome',browser.version())

async function run(width,height,night) {
  const page=await browser.newPage({viewport:{width,height}})
  const tap=name=>page.getByRole('button',{name,exact:true}).click({timeout:5000})
  await page.goto('http://127.0.0.1:15862/#/cockpit/'+aircraft)
  const canvas=page.locator('canvas[aria-label$="三维座舱"]')
  await canvas.waitFor()
  const info=await canvas.evaluate(el=>{
    const gl=el.getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {loadMs:performance.now(),gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'未知',
      buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
  })
  console.log({width,height,night,...info})
  if(/swiftshader|llvmpipe|software/i.test(info.gpu)) throw Error('软件渲染不能用于性能验收')
  if(info.buffer[0]!==width-400||info.buffer[1]!==height-118) throw Error('绘制缓冲区不匹配 '+info.buffer)
  await page.evaluate(()=>document.fonts.ready.then(()=>{}))
  if(night) await tap('夜间')
  await tap('电源近看')
  await wait(900)
  // 在三维视区用准星逐个按下本机型电源键，测量时保留受电状态。
  async function operate() {
    await canvas.focus()
    await page.keyboard.press(']')
    await page.keyboard.press('Enter')
  }
  for(let i=0;i<(aircraft==='a320'?3:2);i++) await operate()
  await tap('回正')
  await wait(1000)
  await tap('性能测量')
  await tap('开始测量 60 秒')
  const start=performance.now()
  await wait(20000)
  await page.mouse.move(800,360)
  await page.mouse.down({button:'right'})
  while(performance.now()-start<40000) {
    const t=performance.now()-start
    await page.mouse.move(800+76*Math.sin(t*Math.PI/2000),360+22*Math.sin(t*Math.PI/1250))
    await wait(8)
  }
  await page.mouse.up({button:'right'})
  for(const [i,name] of ['抬头看顶板','电源近看','操作','PFD','操作','回正','电源近看','操作','操作','回正'].entries()) {
    if(name==='操作') await operate()
    else await tap(name)
    await wait(Math.max(0,start+42000+i*2000-performance.now()))
  }
  await tap('性能测量')
  const dialog=page.getByRole('dialog',{name:'性能测量'})
  const result=dialog.locator('dl')
  await result.or(dialog.getByText(/已取消|重新测量|中断/)).waitFor({timeout:5000})
  if(!await result.count()) throw Error(await dialog.innerText())
  const data=await result.evaluate(el=>({...el.dataset}))
  console.log(await result.innerText())
  console.log(data)
  if(!(Number(data.duration)>=60000 && Number(data.p95)<=33.3)) process.exitCode=1
  await page.close()
}

try {
  for(const [width,height] of [[1920,1080],[2320,1198]]) {
    for(const night of [false,true]) await run(width,height,night)
  }
} finally {
  await browser.close()
}
