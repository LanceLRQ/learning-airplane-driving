import { expect, test, type Page } from '@playwright/test'

async function open(page:Page,id:string) {
  await page.goto('/#/locate-training/737/'+id+'/single')
  const canvas=page.getByLabel('737 MAX 8 三维座舱')
  await expect(canvas).toBeVisible({timeout:20000})
  const status=page.getByRole('status')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  async function aim(index:number) {
    await canvas.press('Home')
    for(let i=0;i<=index;i++) await canvas.press(']')
  }
  return {canvas,status,button,aim}
}

// 原序列 0–5 保留，新增目标在同一实物准星序列里，鼠标也须击中可见实体。
for(const [id,wrong,right,result] of [
  ['bat',0,6,'BAT · ON'],
  ['ground-available',1,7,'蓝灯亮'],
  ['apu-gen',9,8,'左侧 APU GEN'],
  ['duct',12,11,'左 38 · 右 34 PSI'],
  ['engine-start',14,13,'ENGINE START 1 · GRD'],
  ['start-levers',16,15,'1 号启动手柄'],
  ['fma',18,17,'横向 HDG SEL']
] as const) {
  test('737 专项只收指定实物与方向 · '+id,async({page})=>{
    if(id==='engine-start') await page.addInitScript(()=>{
      const display:Record<string,number>={}
      Object.assign(window,{display})
      const {fillText}=CanvasRenderingContext2D.prototype
      CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest) {
        if(this.canvas.width===1024) display[text]=x
        fillText.call(this,text,x,y,...rest)
      }
    })
    const {canvas,status,button,aim}=await open(page,id)
    if(id==='engine-start') await button('左转一格').click()
    await aim(wrong)
    await canvas.press('Enter')
    await expect(status).toContainText('再试一次')
    if(id==='fma') {
      await expect(status).toContainText('HEADING 窗')
      await canvas.press(']')
      await canvas.press('Enter')
      await expect(status).toContainText('副驾驶侧 · PFD')
      await expect(status).toContainText('再试一次')
    }
    await aim(right)
    if(id==='fma') {
      const box=(await canvas.boundingBox())!
      await canvas.click({position:{x:box.width/2-128,y:box.height/2}})
      await expect(status).toContainText('机长侧 · PFD')
      await expect(status).toContainText('再试一次')
    }
    await canvas.click()
    await expect(status).toContainText(result)
    if(id==='engine-start') {
      await button('机长内屏').click()
      const read=()=>page.evaluate(()=>(window as Window & {display?:Record<string,number>}).display)
      await expect.poll(read).toMatchObject({'MOTORING':654,'START VALVE OPEN':654})
    }
    await expect(status).toContainText('已核对')
  })
}

test('737 外电拨杆必须按在实物上，按住时不判分，取消回中，松开才接入',async({page})=>{
  const {canvas,status,button,aim}=await open(page,'grd-pwr')
  await button('向 OFF 拨').click()
  await aim(1)
  await canvas.press('Enter')
  await expect(status).toContainText('再试一次')
  await button('向 ON 拨').click()
  await aim(7)
  await canvas.press('Enter')
  await expect(status).toContainText('GRD POWER AVAILABLE')
  await aim(1)
  await page.keyboard.down('Enter')
  await expect(button('完成本轮')).toHaveCount(0)
  await page.keyboard.up('Enter')
  await expect(status).toContainText('已核对')
  await button('完成本轮').click()
  await button('再练一轮').click()
  await button('向 ON 拨').click()
  await aim(1)
  const box=(await canvas.boundingBox())!
  const x=box.x+box.width/2,y=box.y+box.height/2
  await page.mouse.move(x,y)
  const lever=()=>page.screenshot({clip:{x:x-33,y:y-35,width:66,height:90}})
  const center=await lever()
  await page.mouse.down()
  await expect.poll(async()=>(await lever()).equals(center)).toBe(false)
  await expect(button('完成本轮')).toHaveCount(0)
  await canvas.press('Escape')
  await page.mouse.up()
  await expect.poll(async()=>(await lever()).equals(center)).toBe(true)
  await expect(button('完成本轮')).toHaveCount(0)
  await page.mouse.down()
  await page.mouse.up()
  await expect(status).toContainText('已核对')
})
