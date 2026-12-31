import { expect,test,type Page } from '@playwright/test'

test.use({viewport:{width:1024,height:768},reducedMotion:'reduce'})
const key='learning-airplane-driving:c172-avionics:v1'
const other='learning-airplane-driving:companion:c172-g1000:start:v1'

async function open(page:Page,path='/#/cockpit') {
  await page.goto(path)
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const tap=(name:string)=>button(name).click()
  await tap('航电考核')
  const start=async(name:string,group='A')=>{
    await tap(name);await tap(group+' 组');await tap('开始航电考核')
    await expect(page.getByRole('complementary',{name:'航电考核'})).toBeVisible()
  }
  const submit=async()=>{
    await tap('提交考核');await tap('确认交卷')
    await expect(page.getByRole('complementary',{name:'航电复盘'})).toBeVisible()
  }
  const controls=()=>page.getByText('操纵面板',{exact:true}).click()
  const left=page.getByRole('group',{name:'左屏操纵'})
  async function press(name:string,n=1) {
    for (let i=0;i<n;i++) await left.getByRole('button',{name,exact:true}).press('Enter')
  }
  const view=page.getByLabel('左座视区')
  async function aim(x:number,y:number) {
    for (const [delta,negative,positive] of [[x,'Left','Right'],[y,'Up','Down']] as const) {
      const key='Arrow'+(delta<0?negative:positive)
      for (let i=0;i<Math.floor(Math.abs(delta)/10);i++) await view.press(key)
      for (let i=0;i<Math.abs(delta)%10;i++) await view.press('Shift+'+key)
    }
    await view.press('Enter')
  }
  const history=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key)
  return {tap,start,submit,controls,press,aim,history}
}

test('课程中心进入八类题，左座实物直飞、双屏读回，旧成绩与伴学独立',async({page})=>{
  await page.addInitScript(([k,book])=>{
    if (localStorage.getItem(k)===null) localStorage.setItem(k,JSON.stringify({
      total:1,passed:1,attempts:[{date:0,duration:1,paper:'cdiB',passed:true,mistakes:[]}]
    }))
    localStorage.setItem(book,'keep')
  },[key,other])
  const {tap,start,submit,aim,history}=await open(page,'/#/courses')
  await expect(page.getByRole('group',{name:'航电题目'}).getByRole('button')).toHaveCount(8)
  await start('直飞')
  await tap('驾驶位')
  const canvas=page.getByLabel('C172 三维座舱')
  const click=(x:number,y:number)=>canvas.click({position:{x,y}})
  await click(344,368)
  const box=(await canvas.boundingBox())!
  await page.mouse.move(box.x+392,box.y+363)
  await page.mouse.down()
  await page.mouse.move(box.x+392,box.y+345,{steps:3})
  await page.mouse.up()
  await click(384,320);await click(396,339);await click(396,339)
  await tap('G1000');await aim(-5,-25)
  await tap('更多视角');await tap('多功能显示器');await aim(3,6)
  await expect(page.locator('.pin,.notice,.sample,.ground,.moments,.study-links')).toHaveCount(0)
  await expect(page.locator('aside')).not.toContainText(/正确|错误|通过|6.3 NM|找位置|操作回放/)
  await submit()
  await expect(page.locator('.summary')).toContainText(/^通过/)
  await expect(page.locator('aside')).toContainText('6.3 NM')
  expect((await history()).attempts.map((m:{paper:string})=>m.paper)).toEqual(['directA','cdiB'])
  await page.goto('/#/cockpit');await page.reload();await tap('学习记录')
  const dialog=page.getByRole('dialog')
  await expect(dialog).toContainText('航电考核 · 2 次交卷 · 2 次通过')
  for (const label of ['直飞 · A','导航源 · B']) await expect(dialog).toContainText(label)
  page.once('dialog',d=>d.accept());await tap('清除航电考核记录')
  expect(await history()).toBeNull()
  expect(await page.evaluate(k=>localStorage.getItem(k),other)).toBe('keep')
})

test('重置、暂停、取消退出，漏读回看交卷，单项补练再重考和换组',async({page})=>{
  const {tap,start,submit,aim,press,controls,history}=await open(page)
  await start('恢复导航')
  await aim(-5,-25);await tap('重置本题');await tap('确认重置')
  await tap('暂停考核');await tap('继续练习');await tap('退出考核');await tap('取消')
  await controls()
  const cancel=async()=>{await press('D→');await press('MENU');await press('ENT')}
  await cancel();await aim(-5,-25);await submit()
  await expect(page.locator('.ground-exam .primary')).toHaveText('补练取消前引导')
  await tap('回看取消前引导')
  await expect(page.locator('.moments [aria-pressed=true]')).toContainText('交卷')
  await tap('检查结果')
  await tap('补练取消前引导')
  await expect(page.getByRole('link',{name:'恢复航段'})).toHaveAttribute('href','/companion/#g1000/leg')
  await aim(-5,-25)
  await expect(page.getByText('补练完成')).toBeVisible()
  expect((await history()).total).toBe(1)
  await tap('返回原题重考')
  await aim(-5,-25);await controls();await cancel();await aim(0,0);await submit()
  await expect(page.locator('.summary')).toContainText(/^通过/)
  await expect(page.locator('aside')).toContainText('ABC → MABIX')
  await tap('重考或换题');await start('恢复导航','B')
  await aim(-5,-25);await controls();await cancel();await aim(0,0);await submit()
  await expect(page.locator('.summary')).toContainText(/^通过/)
  await expect(page.locator('aside')).toContainText('NO LEG')
  expect((await history()).total).toBe(3)
})

test('更正计划误读后，程序首点误读能精确回看，重考不泄露引导',async({page})=>{
  const {tap,start,submit,aim,press,controls}=await open(page)
  await start('改计划');await controls()
  await press('FPL');await press('FMS 外圈加');await press('FMS 内圈减');await press('FMS 内圈加',6);await press('ENT')
  await aim(19,-7);await aim(0,-4);await aim(0,4);await aim(0,4);await aim(-24,-22)
  await expect(page.locator('aside')).not.toContainText(/GPS SIMA|插入位置/)
  await submit()
  await expect(page.locator('.summary')).toContainText(/^通过/)
  await tap('重考或换题');await start('辨认程序状态','B')
  await tap('夜间')
  for (const fix of [false,true]) {
    if (fix) {await tap('重考或换题');await tap('开始航电考核')}
    await controls()
    await press('PROC');await press('ENT',2);await press('FMS 外圈加');await press('ENT')
    await press('FMS 外圈加');await press('ENT',2);await press('FMS 外圈加');await press('ENT')
    await expect(page.locator('aside')).not.toContainText(/APR ABC|ACTIVE|LOADED/)
    await aim(19,-7)
    if (fix) await aim(0,8)
    await tap('G1000');await aim(-5,-25)
    await submit()
    if (!fix) {
      await tap('回看程序首点')
      await expect(page.locator('.moments [aria-pressed=true]')).toContainText('FPL 2SIMB')
      await tap('检查结果')
    }
  }
  await expect(page.locator('.summary')).toContainText(/^通过/)
  await expect(page.locator('aside')).toContainText('APR ABC')
  await expect(page.locator('aside')).toContainText('APR 1 · ABC')
  await tap('回看程序首点')
  await expect(page.locator('.moments [aria-pressed=true]')).toContainText('APR 1ABC')
})

test('窄屏离线伴学可查五课和对应图鉴，也保留旧专题与八类考核',async({page,context})=>{
  await page.setViewportSize({width:320,height:568})
  await page.goto('/companion/#g1000')
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await context.setOffline(true);await page.reload()
  const dialog=page.getByRole('dialog')
  await dialog.getByRole('button',{name:'航电考核'}).click()
  for (const name of ['查频','校表','导航源','发动机读数','直飞','改计划','恢复导航','辨认程序状态'])
    await expect(dialog.getByRole('heading',{name,exact:true})).toBeVisible()
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  for (const [id,lesson,query] of [['direct','列表直飞','DIRECT-TO'],['waypoint','输入航点','FMS'],['fpl','飞行计划','FPL'],['leg','恢复航段','MENU'],['proc','程序辨认','PROC']]) {
    await page.goto('/companion/#g1000/'+id)
    await expect(dialog.getByRole('button',{name:lesson})).toHaveAttribute('aria-pressed','true')
    await page.goto('/companion/#atlas/'+id)
    await expect(dialog.getByRole('searchbox')).toHaveValue(query)
    await expect(dialog.locator('.atlas-browse li').first()).toBeVisible()
  }
})

test('错点右屏顶栏后读对路线，复盘仍能回到右屏误读',async({page})=>{
  const {tap,start,submit,aim,press,controls}=await open(page)
  await start('直飞');await controls()
  await press('D→');await press('FMS 内圈减');await press('FMS 内圈加');await press('ENT',2)
  await tap('更多视角');await tap('多功能显示器')
  await aim(-5,-25);await aim(8,31)
  await submit()
  await expect(page.locator('.summary')).toContainText('未通过')
  await expect(page.locator('aside')).toContainText('地图路线 · 已核对')
  await tap('回看当前引导')
  await expect(page.locator('.moments [aria-pressed=true]')).toContainText('MFD · 右屏顶栏')
})
