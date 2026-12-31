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
