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
  // 在三维视区用准星逐个按下本机型电源键，从受电状态开始测量。
  async function operate() {
    await canvas.focus()
    await page.keyboard.press(']')
    await page.keyboard.press('Enter')
  }
  async function readPfd(powered) {
    await canvas.focus()
    await page.keyboard.press('Enter')
    const text=powered?'机长 PFD · 姿态与高度带可见':'机长 PFD · 无显示'
    await page.getByRole('status').filter({hasText:text}).waitFor({timeout:5000})
  }
  for(let i=0;i<(aircraft==='a320'?3:2);i++) await operate()
  if(aircraft==='737') {
    // 第一次合上 BAT 护盖，第二次向 ON 瞬拨 GRD PWR。再点机长外侧显示面核实实际受电。
    await tap('PFD')
    await readPfd(true)
  }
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
  const tour=aircraft==='737'
    ?['抬头看顶板','电源近看','OFF','PFD','读失电','电源近看','ON','PFD','读受电','回正']
    :['抬头看顶板','电源近看','操作','PFD','操作','回正','电源近看','操作','操作','回正']
  for(const [i,name] of tour.entries()) {
    if(name==='操作') await operate()
    else if(name==='OFF'||name==='ON') {
      // 电源近看时 GRD PWR 位于中线，OFF 和白杆帽的投影随画布高度同比缩放。
      const [w,h]=info.buffer
      await canvas.click({position:{x:w/2,y:h*(name==='OFF'?663:701)/962}})
      await page.getByRole('status').filter({hasText:'GRD PWR · '+name+' 请求'}).waitFor({timeout:5000})
    } else if(name==='读失电'||name==='读受电') await readPfd(name==='读受电')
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
