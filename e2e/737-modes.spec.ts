import { expect, test, type Page } from '@playwright/test'

test('MCP 与模式判读入口',async({page})=>{
  await page.goto('/#/cockpit/737')
  await expect(page.getByText('MCP 与模式',{exact:false}).first()).toBeVisible()
})

async function enter(page:Page,start:string) {
  const canvas=page.getByLabel('737 MAX 8 三维座舱')
  const status=page.getByRole('status')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const click=(name:string)=>button(name).click()
  const select=(id:string)=>page.getByLabel('模式情景').selectOption(id)
  await page.goto('/#/cockpit/737')
  await click('MCP 与模式')
  await expect(canvas).toBeVisible({timeout:15000})
  await expect(page.locator('canvas')).toHaveCount(1)
  await select(start)
  async function point(x:number,y:number,expected?:string) {
    await canvas.click({position:{x,y}})
    if(expected) await expect(status).toContainText(expected)
  }
  return {
    canvas,status,click,button,select,point,
    async read(view:string,expected:string) {
      await click(view)
      await point(760,481,expected)
    },
    async aim(index:number,expected:string) {
      await canvas.press('Home')
      for(let i=0;i<=index;i++) await canvas.press(']')
      await canvas.press('Enter')
      await expect(status).toContainText(expected)
    },
    async answer(choice:string) {
      await click(choice)
      await expect(status).toContainText('核对通过')
    }
  }
}

test('手飞，原位选航向，实物接通前先查机长指引，独立记录不影响旧课',async({page})=>{
  const {click,status,point,read,answer}=await enter(page,'manual')
  await click('无提示重做')
  await point(1120,381,'089°')
  await click('航向与速度')
  await point(1202,530,'090°')
  await point(1217,679,'HDG SEL')
  await point(1475,350,'LNAV')
  await read('机长内屏','NO ACTIVE LEG')
  await read('PFD','横向 —')
  await click('MCP')
  await point(176,579,'ON')
  await point(635,573,'HDG SEL')
  await point(847,571,'ALT HLD')
  await read('PFD','AFDS FD')
  await expect(status).toContainText('088°')
  await click('手飞，有指引')
  await expect(status).toContainText('尚未吻合')
  await click('MCP')
  await point(1174,435,'CMD A')
  await click('推进模拟')
  await read('PFD','AFDS CMD')
  await expect(status).toContainText('090°')
  await answer('手飞，有指引')
  await expect(page.getByText(/无提示已核对/)).toBeVisible()
  await click('重置本题')
  await expect(page.getByText('操作记录 · 0')).toBeVisible()
  await click('地面供电')
  await expect(page.getByRole('heading',{name:'地面供电'})).toBeVisible()
  await click('航电输入')
  await expect(page.getByRole('heading',{name:'航电输入'})).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(1)
})

test('机长内屏与横向预位分开，暂停冻结，推进不绕过前提，可退出再截获',async({page})=>{
  const {click,status,point,read,answer}=await enter(page,'nav')
  await read('机长内屏','LUMAB')
  await click('MCP')
  await point(746,427,'LNAV')
  await click('推进模拟')
  await read('PFD','横向 HDG SEL / 预位 LNAV')
  await click('暂停')
  await click('MCP')
  await point(629,507,'已暂停')
  await click('继续练习')
  await point(629,507,'089°')
  await point(629,507,'090°')
  await click('推进模拟')
  await click('HDG SEL')
  await expect(status).toContainText('尚未吻合')
  await read('PFD','横向 LNAV')
  await click('遮光板')
  await point(814,542,'HDG SEL')
  await read('PFD','横向 HDG SEL')
  await expect(status).not.toContainText('预位')
  await click('MCP')
  await point(746,427,'LNAV')
  await read('PFD','横向 LNAV')
  await answer('HDG SEL')
  await page.getByText(/^操作记录 ·/).click()
  await page.getByRole('button',{name:/^1\s+ND/}).click()
  await expect(page.getByText('回放 · 第 1 步')).toBeVisible()
  await click('定位实物')
  await click('查阅这一步')
  await expect(page.getByRole('article')).toContainText('LUMAB')
  await click('回到练习')
  await click('退出回放')
  await expect(status).toContainText('核对通过')
})

test('预选高度后仍保持，滚轮方向相反可纠正，截获和保持必须分别读回',async({page})=>{
  const {click,status,point,read,answer}=await enter(page,'vertical')
  await click('高度与接通')
  for(const ft of [10100,10200,10300]) await point(308,538,ft+' FT')
  await read('PFD','纵向 ALT HOLD')
  await expect(status).toContainText('10000 FT')
  await click('高度与接通')
  await point(545,688,'V/S')
  await click('左转 / DN')
  await point(824,583,'-50 FT/MIN')
  await click('右转 / UP')
  for(const value of ['0','+50','+100','+150','+200']) await point(824,583,value+' FT/MIN')
  await read('PFD','纵向 V/S')
  await click('推进模拟')
  await point(760,481,'纵向 ALT ACQ')
  await click('推进模拟')
  await point(760,481,'纵向 ALT HOLD')
  await expect(status).toContainText('10300 FT')
  await answer('ALT HOLD')
})

test('夜间窄窗，查词、提示、回放与平板先确认，保留所选速度。键盘真实射线仍需独立点读',async({page})=>{
  await page.setViewportSize({width:800,height:1100})
  const {click,aim,status,answer}=await enter(page,'speed')
  await click('夜间')
  await click('无提示重做')
  await aim(5,'241 KT')
  for(const name of ['下一步提示','辨认控件','平板速查','重新带练']) {
    await click(name)
    await expect(page.getByRole('dialog',{name:'转为带练'})).toBeVisible()
    await click('继续重做')
  }
  await page.getByText('操作记录 · 1').click()
  await page.getByRole('button',{name:/^1\s+IAS/}).click()
  await click('继续重做')
  await click('辨认控件')
  await click('转为带练')
  await page.getByRole('searchbox').fill('m c p s p d')
  await page.getByRole('button',{name:/IAS\/MACH/}).click()
  await expect(page.getByRole('article')).toContainText('C/O 改显示单位')
  await click('定位实物')
  await click('回到练习')
  await aim(5,'242 KT')
  await aim(7,'SPEED')
  await aim(0,'A/T —')
  await aim(4,'ARM')
  await aim(0,'A/T ARM')
  await aim(7,'SPEED')
  await click('推进模拟')
  await aim(0,'A/T MCP SPD')
  await expect(status).toContainText('242 KT')
  await answer('MCP SPD')
  await expect(page.getByText(/带练已核对/)).toBeVisible()
  expect(await page.evaluate(()=>localStorage.getItem('learning-airplane-driving:737:modes:speed:solo'))).toBeNull()
})

test('驾驶盘与推力手柄各断一路，先读对应红灯与主屏，确认后不重接',async({page})=>{
  const {click,read,point,select,answer,status}=await enter(page,'ap')
  await click('无提示重做')
  await read('PFD','AFDS CMD')
  await read('驾驶盘','A/P DISENGAGE')
  await click('断开灯')
  await click('点读')
  await point(658,428,'A/P 闪亮')
  await point(872,429,'A/T 灭')
  await read('PFD','AFDS FD')
  await expect(status).toContainText('A/T MCP SPD')
  await click('自动')
  await read('驾驶盘','A/P DISENGAGE')
  await read('PFD','AFDS FD')
  await answer('自动调速和指引')
  await select('at')
  await read('PFD','A/T MCP SPD')
  await read('推力手柄','A/T DISENGAGE')
  await click('断开灯')
  await click('点读')
  await point(872,429,'A/T 闪亮')
  await read('PFD','A/T —')
  await expect(status).toContainText('AFDS CMD')
  await click('自动')
  await click('断开灯')
  await point(872,429,'A/T 灭')
  await read('PFD','AFDS CMD')
  await answer('自动驾驶和指引')
})

test('暂停和回放时切换光照保留 A/P 和 A/T 断开灯，重置后熄灭',async({page})=>{
  const {canvas,click,read}=await enter(page,'ap')
  async function light(name:string) {
    await click('画面设置')
    await page.getByRole('radio',{name,exact:true}).check()
    await page.keyboard.press('Escape')
  }
  async function lamps() {
    const screen=await canvas.screenshot()
    return page.evaluate(async encoded=>{
      const image=new Image()
      image.src='data:image/png;base64,'+encoded
      await image.decode()
      const c=document.createElement('canvas')
      c.width=image.width
      c.height=image.height
      const ctx=c.getContext('2d')!
      ctx.drawImage(image,0,0)
      // 分别检查“断开灯”近景的红色灯窗和亮字，避免只读到状态栏的提示。
      return [658,872].map(x=>{
        const pixels=ctx.getImageData(x-50,400,100,60).data
        let red=0,letters=0
        for(let i=0;i<pixels.length;i+=4) {
          if(pixels[i]>pixels[i+1]+55) red++
          if(pixels[i+1]>150) letters++
        }
        return [red>2000,letters>200]
      })
    },screen.toString('base64'))
  }
  const on=[true,true],off=[false,false]
  await read('驾驶盘','A/P DISENGAGE')
  await read('推力手柄','A/T DISENGAGE')
  await click('断开灯')
  await click('暂停')
  await expect.poll(lamps).toEqual([on,on])
  await light('黄昏')
  await expect.poll(lamps).toEqual([on,on])
  await page.getByText(/^操作记录 ·/).click()
  await page.getByRole('button',{name:/^1\s+A\/P/}).click()
  await light('日间')
  await expect.poll(lamps).toEqual([on,off])
  await click('退出回放')
  await expect.poll(lamps).toEqual([on,on])
  await click('重置本题')
  await expect.poll(lamps).toEqual([off,off])
})

test('横杆放下阻止接通，确认提醒仍须抬杆并在主屏核对',async({page})=>{
  const {click,point,read,answer}=await enter(page,'bar')
  await click('高度与接通')
  await point(1245,369,'CMD B')
  await click('断开灯')
  await click('点读')
  await point(658,428,'A/P 闪亮')
  await read('PFD','AFDS FD')
  await click('自动')
  await click('断开灯')
  await point(658,428,'A/P 灭')
  await click('高度与接通')
  await point(1161,787,'抬起')
  await point(1245,369,'CMD B')
  await read('PFD','AFDS CMD')
  await answer('断开横杆放下')
})

test('离线同源速查可读主屏、模式与另一侧断开装置，未请求 GLB 或原站文件',async({page,context})=>{
  await page.goto('/companion/#737/fma')
  await page.getByRole('button',{name:'伴学工具'}).click()
  await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
  const offline=await context.newPage()
  await offline.setViewportSize({width:360,height:800})
  const extra:string[]=[]
  offline.on('request',r=>{if(/\.glb|\.pdf|^https:/.test(r.url())) extra.push(r.url())})
  await context.setOffline(true)
  for(const [id,text] of [['fma','下行白色 LNAV'],['vs','ALT ACQ'],['at-disc','推力手柄外侧'],['disengage','露出黄底']]) {
    await offline.goto('/companion/#737/'+id)
    const article=offline.getByRole('article')
    await expect(article).toContainText(text)
    await expect(article).toContainText('游戏待核')
    await expect(article.getByRole('link').first()).toHaveAttribute('href',/^https:/)
    expect(await offline.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
  }
  expect(extra).toEqual([])
})
