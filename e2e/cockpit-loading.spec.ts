import { expect, test } from '@playwright/test'

// 软件渲染时首帧可能超过 15 秒，画布等待上限与日夜画面回归一致。
const canvasWait = {timeout:30_000}

test('进舱并行请求模型和环境，同页再次进舱复用两项资源',async({page})=>{
  const requests:string[]=[]
  let release!:()=>void
  const blocked=new Promise<void>(resolve=>{release=resolve})
  await page.route(/\/(?:cockpit\.glb|airfield\.hdr)$/,async route=>{
    requests.push(new URL(route.request().url()).pathname)
    await blocked
    await route.continue()
  })
  await page.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type,...args) {
      if(type==='webgl2') performance.mark('cockpit-webgl2')
      return getContext.call(this,type,...args)
    } as typeof getContext
  })
  await page.goto('/')
  const enter=page.getByRole('button',{name:'自由练习',exact:true})
  await expect(enter).toBeVisible()
  expect(requests).toEqual([])
  expect(await page.evaluate(()=>performance.getEntriesByName('cockpit-webgl2').length)).toBe(0)
  await enter.click()
  const paths=['/c172/cockpit.glb','/scenery/airfield.hdr']
  try {
    await expect.poll(()=>[...requests].sort()).toEqual(paths)
    await expect(page.getByRole('status').filter({hasText:'正在读取座舱模型和环境贴图'})).toBeVisible()
  } finally { release() }
  const canvas=page.getByLabel('C172 三维座舱')
  await expect(canvas).toBeVisible(canvasWait)
  const duringLoad=await page.evaluate(()=>{
    const firstContext=performance.getEntriesByName('cockpit-webgl2')[0].startTime
    return performance.getEntriesByType('resource')
      .filter(x=>/\/(?:cockpit\.glb|airfield\.hdr)$/.test(x.name)).map(x=>x.startTime<=firstContext)
  })
  expect(duringLoad).toEqual([true,true])
  await page.getByRole('button',{name:'返回学习首页'}).click()
  await enter.click()
  await expect(canvas).toBeVisible(canvasWait)
  expect(requests.sort()).toEqual(paths)
})

for (const [aircraft,asset] of [['a320','cockpit.glb'],['737','airfield.hdr']]) {
  test(aircraft+' 的 '+asset+' 缺失时显示文件名，恢复后可手动重新加载',async({page})=>{
    await page.route('**/'+asset,route=>route.abort())
    await page.goto('/#/cockpit/'+aircraft)
    const alert=page.getByRole('alert')
    await expect(alert).toContainText(asset)
    await page.unroute('**/'+asset)
    await alert.getByRole('button',{name:'重新加载'}).click()
    await expect(page.locator('canvas[aria-label$="三维座舱"]')).toBeVisible(canvasWait)
    await expect(alert).toHaveCount(0)
  })
}

for(const aircraft of ['c172','a320','737']) test(aircraft+' 定位训练直接打开时同步准备模型和机场环境',async({page})=>{
  const pending:string[]=[]
  let unblock!:()=>void
  const wait=new Promise<void>(resolve=>{unblock=resolve})
  await page.route(/\/(?:cockpit\.glb|airfield\.hdr)$/,async route=>{
    pending.push(new URL(route.request().url()).pathname)
    await wait
    await route.continue()
  })
  await page.goto('/#/locate-training/'+aircraft)
  try {
    await expect.poll(()=>[...pending].sort()).toEqual(['/'+aircraft+'/cockpit.glb','/scenery/airfield.hdr'].sort())
    await expect(page.locator('.cockpit-loading')).toBeVisible()
  } finally {unblock()}
  await expect(page.locator('canvas[aria-label$="三维座舱"]')).toBeVisible(canvasWait)
  await expect(page.locator('.cockpit-loading')).toHaveCount(0)
})
