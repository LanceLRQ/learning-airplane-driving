import {expect,test} from '@playwright/test'

test.use({viewport:{width:2000,height:1018},reducedMotion:'reduce'})
const power='电源面板',engine='发动机控制',mfd='多功能显示器'
for(const [id,view,x,y,otherX,otherY,direction] of [
  ['bat',power,816,350,790,350,false],['alt',power,790,350,816,350,false],
  ['standby',power,787,204,816,350,false],['bus-2',power,930,362,901,359,false],
  ['selector','中央台',807,670,863,491,true],['shutoff','中央台',863,491,807,670,false],
  ['mixture',engine,865,608,686,625,true],['throttle',engine,686,625,865,608,true],
  ['pump',power,992,675,1000,542,false],['key','点火与断路器',812,440,400,420,false],
  ['oil',mfd,507,438,507,378,false],['amps',mfd,510,656,509,604,false]
] as const) {
  test('C172 专项实物、相邻误点和独立定位 · '+id,async({page})=>{
    await page.goto('/#/locate-training/c172/'+id+'/independent')
    const canvas=page.getByLabel('C172 三维座舱'),status=page.getByRole('status')
    await expect(canvas).toBeVisible({timeout:30000})
    const tap=(name:string)=>page.getByRole('button',{name,exact:true}).click()
    await tap('隐藏驾驶盘')
    await tap(view)
    await expect(page.getByText('选择单项练习')).toHaveCount(0)
    if(direction) await tap('右转 / 推入')
    const box=(await canvas.boundingBox())!
    const point=(a:number,b:number)=>({x:box.width/2+(a-800)*box.height/900,y:b*box.height/900})
    await canvas.click({position:point(otherX,otherY)})
    await expect(status).toContainText('再试一次')
    const pos=point(x,y)
    if(id==='key' || id==='standby') {
      for(const cancel of ['Escape','Tab']) {
        await canvas.hover({position:pos})
        await page.mouse.down()
        await expect(page.getByText(/松开回位/)).toBeVisible()
        await page.keyboard.press('Enter')
        await expect(page.getByText(/松开回位/)).toBeVisible()
        await page.keyboard.press(cancel)
        if(cancel==='Tab') await expect(page.getByLabel('左座视区')).not.toBeFocused()
        await page.mouse.up()
        await expect(page.getByText(/松开回位/)).toHaveCount(0)
        await expect(status).not.toContainText('已核对')
      }
      await canvas.hover({position:pos})
      await page.mouse.down()
      await expect(page.getByText(/松开回位/)).toBeVisible()
      await page.mouse.up()
    } else await canvas.click({position:pos})
    await expect(status).toContainText('已核对')
    await tap('完成本轮')
    await expect(page.getByText(/核对 1 个目标/)).toBeVisible()
  })
}

test('图鉴能直接打开混合比单练，留在原图鉴不误改成绩',async({page})=>{
  await page.goto('/companion/#atlas')
  const book=page.getByRole('dialog',{name:'控件图鉴'})
  await book.getByRole('searchbox').fill('红色手柄')
  await book.getByRole('button',{name:/混合比/}).click()
  const link=book.getByRole('link',{name:'单练 · MIXTURE'})
  await expect(link).toHaveAttribute('href','/#/locate-training/c172/mixture/single')
  const [seat]=await Promise.all([page.waitForEvent('popup'),link.click()])
  await expect(seat.getByText('目标 1 / 1')).toBeVisible({timeout:30000})
  await seat.close()
  await expect(book.getByRole('searchbox')).toHaveValue('红色手柄')
})
