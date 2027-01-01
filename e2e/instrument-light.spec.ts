import { expect, test, type Locator } from '@playwright/test'

test.use({viewport:{width:1920,height:1080}})

// 标准档 1520 × 962 画布，取小数点或灯窗内文字和相邻底色的亮度分布。
async function sample(canvas:Locator,x:number,y:number,w:number,h:number) {
  const png=await canvas.screenshot()
  return canvas.page().evaluate(async ({data,x,y,w,h})=>{
    const image=new Image()
    image.src='data:image/png;base64,'+data
    await image.decode()
    const g=document.createElement('canvas').getContext('2d')!
    g.drawImage(image,x,y,w,h,0,0,w,h)
    const rgb=g.getImageData(0,0,w,h).data
    const shades=[]
    for(let i=0;i<rgb.length;i+=4) shades.push(.2126*rgb[i]+.7152*rgb[i+1]+.0722*rgb[i+2])
    shades.sort((a,b)=>a-b)
    const ink=shades[Math.floor(shades.length*.95)],base=shades[Math.floor(shades.length*.05)]
    return {ink,base,contrast:ink-base}
  },{data:png.toString('base64'),x,y,w,h})
}

test('C172 最低手动背光仍看得见 COM1 现用小数点，继续转动能调亮',async({page})=>{
  await page.goto('/#/cockpit')
  const canvas=page.locator('canvas[aria-label$="三维座舱"]')
  const dot=()=>sample(canvas,947,202,5,11)
  await expect(canvas).toBeVisible({timeout:15000})
  await page.getByRole('button',{name:'G1000',exact:true}).click()
  await page.getByLabel('控件分区').selectOption({label:'面板调光'})
  const dim=page.getByRole('slider',{name:'航电背光'})
  await dim.press('Home')
  await expect(dim).toHaveValue('0')
  const auto=await dot()
  await dim.press('ArrowRight')
  await expect(dim).toHaveValue('0.01')
  const low=await dot()
  await dim.press('ArrowRight')
  await expect(dim).toHaveValue('0.02')
  expect((await dot()).contrast).toBeGreaterThan(low.contrast)
  await page.getByLabel('控件分区').selectOption({label:'供电与航电'})
  await page.getByRole('button',{name:'BAT',exact:true}).click()
  expect(low.ink).toBeGreaterThan((await dot()).ink)
  expect(low.contrast).toBeGreaterThan(auto.contrast/4)
  expect(low.contrast).toBeLessThan(auto.contrast/2)
})

test('737 黄昏接入外电后右 SOURCE OFF 不留亮字，暗窗可点读，撤电后重新亮起',async({page})=>{
  await page.goto('/#/cockpit/737')
  const canvas=page.locator('canvas[aria-label$="三维座舱"]')
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await expect(canvas).toBeVisible({timeout:15000})
  await click('画面设置')
  await page.getByRole('radio',{name:'黄昏'}).check()
  await page.keyboard.press('Escape')
  await click('电源近看')
  await canvas.click({position:{x:680,y:240}})
  await canvas.click({position:{x:760,y:706}})
  const source=async (state:string)=>{
    await canvas.click({position:{x:853,y:786}})
    await expect(page.getByRole('status')).toContainText('右 SOURCE OFF · '+state)
    return sample(canvas,835,779,36,17)
  }
  const off=await source('灭')
  await click('撤去 GPU')
  const on=await source('亮')
  expect(off.ink).toBeLessThan(on.base)
  expect(off.contrast).toBeLessThan(on.contrast/4)
})

test('退出 STD 后夜间能分出负号和气压小数点，切光不改校表记录',async({page})=>{
  await page.goto('/#/cockpit/practice/baro-check')
  const canvas=page.getByLabel('C172 三维座舱')
  await expect(canvas).toBeVisible({timeout:15000})
  const press=(name:string)=>page.getByRole('button',{name,exact:true}).press('Enter')
  await press('G1000')
  // 只取负号左段，避开标准气压下 40 ft 的 4。
  const sign=()=>sample(canvas,1029,419,3,4)
  const blank=await sign()
  await press('PFD Opt')
  await press('STD Baro')
  await press('G1000')
  await canvas.click({position:{x:1050,y:418}})
  const cell=page.getByRole('cell',{name:'-20 ft',exact:true})
  await expect(cell).toBeVisible()
  await press('夜间')
  await expect(cell).toBeVisible()
  const digit=await sample(canvas,1049,405,27,25)
  expect((await sign()).base).toBeGreaterThan((blank.ink+digit.ink)/2)
  expect((await sample(canvas,1032,541,3,9)).contrast).toBeGreaterThan(digit.contrast/2)
})

test('RMP 夜间选台灯只亮所选一侧，关机后两灯熄灭',async({page})=>{
  await page.goto('/#/cockpit/a320/learn/avionics/radio-B')
  const canvas=page.getByLabel('A320neo 三维座舱')
  await expect(canvas).toBeVisible({timeout:15000})
  for(const name of ['夜间','RMP']) await page.getByRole('button',{name,exact:true}).click()
  const first=()=>sample(canvas,334,383,12,12)
  const second=()=>sample(canvas,474,388,12,12)
  const on=await first(),off=await second()
  expect(on.base).toBeGreaterThan(off.ink)
  const middle=(on.base+off.ink)/2
  await canvas.click({position:{x:470,y:439}})
  await expect(page.getByRole('status')).toContainText('VHF2')
  expect((await first()).ink).toBeLessThan(middle)
  expect((await second()).base).toBeGreaterThan(middle)
  await canvas.click({position:{x:1163,y:778}})
  await expect(page.getByRole('status')).toContainText('RMP 电源 · OFF')
  expect((await first()).ink).toBeLessThan(middle)
  expect((await second()).ink).toBeLessThan(middle)
})

test('配电近看时两侧 SOURCE OFF 均灭，仍能分出误接外电后的 APU GEN OFF BUS',async({page})=>{
  await page.goto('/#/cockpit/737/source')
  const canvas=page.getByLabel('737 MAX 8 三维座舱')
  await expect(canvas).toBeVisible({timeout:15000})
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await click('配电')
  const left=()=>sample(canvas,540,405,86,38)
  const right=()=>sample(canvas,894,405,80,37)
  const apu=()=>sample(canvas,721,465,75,32)
  const lit=await left()
  await page.mouse.click(685,634)
  await expect(page.getByRole('status')).toContainText('交流来源为 APU GEN')
  expect((await left()).ink).toBeLessThan(lit.base)
  const dark=await apu()
  await click('电源近看')
  await page.mouse.click(760,777)
  await expect(page.getByRole('status')).toContainText('外电已接入')
  await click('配电')
  expect((await left()).ink).toBeLessThan(lit.base)
  expect((await right()).ink).toBeLessThan(lit.base)
  expect((await apu()).base).toBeGreaterThan(dark.ink)
})
