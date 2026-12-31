import { expect, test, type Page } from '@playwright/test'
import { PerspectiveCamera, Vector3 } from 'three'
import { emptyChecks } from '../src/assessment'
import { initialPanel } from '../src/panelState'
import { emptyProgress, finishLesson } from '../src/progress'

test('按现象排查入口',async({page})=>{
  await page.goto('/#/courses')
  await expect(page.getByText('哪里卡住了',{exact:false}).first()).toBeVisible()
})

function student(page:Page) {
  const lesson=page.getByRole('complementary',{name:'按现象排查'})
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const press=(name:string)=>button(name).press('Enter')
  const start=async(id:string)=>{
    await page.goto('/#/cockpit/diagnostics/'+id)
    await expect(lesson).toContainText('独立练习',{timeout:15000})
  }
  const more=async(name:string)=>{await press('更多视角');await press(name)}
  // 使用模型上的实物坐标，随浏览器视区投影，不从提示或成绩推导点击点。
  const hit=async(view:'display'|'mfd'|'center'|'power',x:number,y:number,z:number)=>{
    const canvas=page.getByLabel('C172 三维座舱')
    const {width,height}=(await canvas.boundingBox())!
    const camera=new PerspectiveCamera(view==='center'?37:32,width/height,.007,30)
    if (view==='power') {
      camera.position.set(-.065,-.07,-.16)
      camera.rotation.set(-.29,.32,0,'YXZ')
    } else if (view==='center') {
      camera.position.set(.173,-.135,-.181)
      camera.rotation.set(.025,0,0,'YXZ')
    } else {
      camera.position.set(view==='mfd'?.346:0,-.07,-.16)
      camera.rotation.set(-.065,0,0,'YXZ')
    }
    camera.updateMatrixWorld()
    const point=new Vector3(x,y,z).multiplyScalar(.001).project(camera)
    await canvas.click({position:{x:width*(point.x+1)/2,y:height*(1-point.y)/2}})
  }
  const read=(x:number,y:number,right=false)=>hit(right?'mfd':'display',(right?346:0)+(x-512)*211/1024,(384-y)*158/768-100,-619)
  const identify=async(id:'Bat'|'Bus2'|'Listen2')=>{
    await press('指认开关')
    if (id==='Listen2') await hit('center',180.5,-29.25,-610)
    else await hit('power',id==='Bat'?-209:-173,-180,-610)
  }
  const passed=()=>expect(lesson).toContainText('独立通过')
  return {start,lesson,press,button,more,read,identify,hit,passed}
}

test('目录窄屏可达八题，旧链接仍可启动',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/#/courses')
  await page.getByRole('link',{name:'哪里卡住了'}).click()
  const links=page.locator('a[href^="#/cockpit/diagnostics/"]')
  await expect(links).toHaveCount(8)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
  await links.first().press('Enter')
  const {lesson,press,button}=student(page)
  await expect(lesson).toContainText('独立练习',{timeout:15000})
  await press('认识座舱')
  await expect(button('通电观察')).toBeVisible()
  await expect(page).toHaveURL(/#\/cockpit$/)
  await press('跟随教练')
  await expect(page.getByRole('heading',{name:'点选主飞行显示器'})).toBeVisible()
})

test('黑屏 A 只改未查不能通过，重开后指认实物，复电并在右屏读回',async({page})=>{
  const {start,lesson,press,more,identify,read,hit,passed}=student(page)
  await start('mfd-a')
  await press('电源面板')
  await hit('power',-173,-180,-610)
  await expect(lesson).toContainText('恢复起点')
  await press('重新开始')
  await read(512,384,true)
  await press('电源面板')
  await identify('Bus2');await identify('Bat')
  await expect(lesson).toContainText('BUS 2 OFF')
  await hit('power',-173,-180,-610)
  await more('多功能显示器')
  await expect(lesson).toContainText('复读 0 / 1')
  await read(512,384,true)
  await expect(lesson).not.toContainText('独立通过')
  await read(96,604,true)
  await passed()
})

test('黑屏 B 错过可现场再练，读自检文字后无需断电',async({page})=>{
  const {start,lesson,press,more,identify,read,passed}=student(page)
  await start('mfd-b')
  await read(84,380,true)
  await expect(lesson).toContainText('错过自检',{timeout:10000})
  await press('重新开始')
  await read(512,406,true)
  await expect(lesson).toContainText('SYSTEM SELF TEST')
  await press('电源面板');await identify('Bus2')
  await more('多功能显示器')
  await expect(lesson).toContainText('复读 0 / 1')
  await read(96,604,true)
  await passed()
})

for (const variant of ['a','b']) {
  test('COM2 '+variant+' 静音可读，现用、RX 和监听灯分开',async({page})=>{
    const {start,lesson,press,more,hit,identify,read,passed}=student(page)
    await start('com2-'+variant)
    const swap=variant==='a'
    await read(swap?895:763,52)
    await more('音频面板')
    await identify('Listen2')
    if (swap) {
      await lesson.locator('summary').click()
      await press('COM ↔')
    } else await hit('center',180.5,-29.25,-610)
    await expect(page.locator('.broadcast')).toContainText('网页静音')
    await expect(page.locator('.broadcast')).toContainText('课堂天气')
    await press('G1000')
    await read(763,52);await read(827,52)
    if (!swap) {
      await expect(lesson).not.toContainText('独立通过')
      await more('音频面板');await identify('Listen2')
    }
    await passed()
    await press('操作回放')
    await expect(lesson).toContainText('回放中')
    await expect(lesson).toContainText('独立通过',{timeout:15000})
  })
  test('航线 '+variant+' 核对左屏来源、模式和活动航段，改错后重新复读',async({page})=>{
    const {start,lesson,press,read,passed}=student(page)
    await start('route-'+variant)
    await read(362,95);await read(436,48);await read(704,582)
    if (variant==='a') {
      await lesson.locator('summary').click()
      await press('CDI');await press('CDI')
    }
    await press('右框 NAV')
    await read(484,95);await read(362,95)
    await press('左框 HDG');await press('左框 NAV')
    await read(704,582)
    await expect(lesson).not.toContainText('独立通过')
    await read(362,95)
    const seat=page.getByLabel('左座视区')
    for (const key of ['ArrowUp','ArrowUp','Shift+ArrowUp','Shift+ArrowLeft','Shift+ArrowLeft','Enter']) await seat.press(key)
    await passed()
  })
  test('高度 '+variant+' 从不同模式进入指定 VS，预选改回后重读',async({page})=>{
    await page.setViewportSize({width:1024,height:768})
    const {start,lesson,press,read,passed}=student(page)
    const up=variant==='a'
    await start('altitude-'+variant)
    await read(896,116);await read(580,95)
    if (up) await read(650,95)
    await press('左框 VS')
    for (let i=0;i<3;i++) await press(up?'左框 NOSE +':'右框 NOSE −')
    await read(896,116);await read(590,95);await read(693,95)
    await passed()
    await lesson.locator('summary').click()
    // 先把目标调远，避免下降组在两次按键间进入 4100 ft 的截获区。
    await press(up?'ALT 内圈加':'ALT 内圈减')
    await expect(lesson).not.toContainText('独立通过')
    await press(up?'ALT 内圈减':'ALT 内圈加')
    await expect(lesson).not.toContainText('独立通过')
    await read(693,95);await read(896,116);await read(590,95)
    await passed()
  })
}

test('打开带练不动飞机，关提示和收起侧栏不恢复独立资格，重新开始清空本轮',async({page})=>{
  const {start,lesson,press,read}=student(page)
  await start('route-b')
  await expect(lesson.getByText('看工作原理')).toHaveCount(0)
  await read(362,95)
  await press('打开带练');await press('转为带练')
  await expect(lesson).toContainText('横向 HDG')
  await press('看工作原理')
  const trace=lesson.getByRole('region',{name:'工作原理'})
  await expect(trace).toContainText('绿色 HDG')
  await press('关闭提示')
  await expect(trace).toHaveCount(0)
  await expect(lesson.getByText('看工作原理')).toHaveCount(0)
  await press('收起侧栏');await press('展开侧栏')
  await read(436,48);await read(704,582)
  await press('左框 NAV')
  await read(704,582);await read(484,95);await read(362,95)
  await expect(lesson).toContainText('带练完成')
  await expect(lesson).not.toContainText('独立通过')
  await press('重新开始')
  await expect(lesson).toContainText('取证 0 / 3')
  await expect(lesson).toContainText('独立练习')
})

test('带练定位不改机型，换题只保留当前题书签',async({page})=>{
  const {start,lesson,press,read}=student(page)
  await start('com2-a')
  await read(895,52)
  await press('打开带练');await press('转为带练')
  await press('定位 COM 2')
  await expect(page.locator('.pin')).toContainText('COM 2')
  await expect(lesson).toContainText('取证 1 / 2')
  await expect(page.locator('.broadcast')).toHaveCount(0)
  await press('关闭提示')
  await expect(page.locator('.pin')).toHaveCount(0)
  await page.getByLabel('排查题目').selectOption('altitude-a')
  await expect(page).toHaveURL(/#\/cockpit\/diagnostics\/altitude-a$/)
  await expect(lesson).toContainText('独立练习')
  await expect(lesson).toContainText('取证 0 / 3')
  await expect(lesson).not.toContainText('120.825')
})

test('COM1 静音时仍见 COM2 字幕，恢复非零音量后须重新复读',async({page})=>{
  const {start,lesson,press,more,identify,read,button,passed}=student(page)
  await start('com2-a')
  await read(895,52)
  await more('音频面板')
  await identify('Listen2')
  await lesson.locator('summary').click()
  await press('COM ↔')
  await press('G1000')
  await read(763,52)
  await page.getByLabel('控件分区').selectOption({label:'通信与导航'})
  await press('COM PUSH 1–2')
  await expect(button('MIC 1')).toHaveAttribute('aria-pressed','true')
  const volume=page.getByRole('slider',{name:'通信音量'})
  await volume.press('Home')
  await expect(page.locator('.broadcast')).toContainText('COM2 RX')
  await read(763,52);await read(827,52)
  await expect(lesson).not.toContainText('独立通过')
  await volume.press('ArrowRight')
  await read(827,52)
  await expect(lesson).toContainText('复读 1 / 2')
  await read(763,52)
  await passed()
})

test('独立排查隐藏含解法的操作说明，切换带练后可查',async({page})=>{
  const {start,button,press}=student(page)
  await start('com2-a')
  await expect(button('操作说明')).toHaveCount(0)
  await press('打开带练');await press('转为带练')
  await press('操作说明')
  await expect(page.getByRole('dialog',{name:'操作说明'})).toContainText('短按 ↔ 换频')
})

test('航线 B 从右屏顶栏取证，再读左屏来源与模式',async({page})=>{
  const {start,lesson,read,more,press}=student(page)
  await start('route-b')
  await more('多功能显示器')
  await read(436,48,true)
  await expect(lesson.locator('.sample')).toContainText('SIMA → SIMC')
  await press('G1000')
  await read(704,582);await read(362,95)
  await expect(lesson).toContainText('已取证')
})

test('只读 COM2 证据后切换学习模式可取消并保留两项证据',async({page})=>{
  const {start,lesson,read,more,identify,press,button}=student(page)
  await start('com2-b')
  await read(763,52)
  await more('音频面板');await identify('Listen2')
  await expect(lesson).toContainText('已取证')
  await expect(button('操作回放')).toBeDisabled()
  for (const mode of ['认识座舱','跟随教练']) {
    await press(mode)
    await expect(page.getByRole('dialog')).toContainText('排查读数')
    await press('取消')
    await expect(lesson).toContainText('已取证')
  }
  await press('跟随教练');await press('开始练习')
  await expect(page.getByRole('heading',{name:'点选主飞行显示器'})).toBeVisible()
})

async function observe(page:Page,topic:'mfd'|'com2',side:0|1) {
  await page.addInitScript(side=>{
    const random=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=buffer=>{
      if (buffer instanceof Uint8Array && buffer.byteLength===1) {
        buffer[0]=side
        return buffer
      }
      return random(buffer)
    }
  },side)
  await page.goto('/#/courses/integrated')
  const entry=page.locator('a[href="#/cockpit/observe/'+topic+'"]')
  await entry.press('Enter')
  const panel=page.getByRole('complementary',{name:'不看组别练'})
  await expect(panel).toBeVisible({timeout:15000})
  await expect(page).toHaveURL(new RegExp('/observe/'+topic+'$'))
  await expect(page.getByLabel('排查题目')).toHaveCount(0)
  await expect(panel.getByRole('button',{name:/定位|交卷|原理/})).toHaveCount(0)
  await expect(panel).not.toContainText(/[AB] 组|取证 \d|复读 \d|独立通过/)
  await expect(page.getByRole('button',{name:'操作说明'})).toHaveCount(0)
  const pilot=student(page)
  const keys=()=>panel.getByText('键盘点读',{exact:true}).press('Enter')
  const controls=()=>panel.getByText('操纵面板',{exact:true}).press('Enter')
  const readVolts=()=>expect.poll(async()=>{
    await pilot.press('点读 VOLTS')
    return panel.innerText()
  },{timeout:9000}).toContain('复读 · M BUS E · VOLTS M 24.5')
  return {...pilot,panel,entry,keys,controls,readVolts}
}

test('不看组别练 COM2 同一手势只能过一组，换条件可自行改回再复读',async({page})=>{
  const {panel,press,read,more,identify,controls,hit}=await observe(page,'com2',0)
  const prompt=await panel.ariaSnapshot()
  for (const side of ['a','b']) {
    if (side==='b') {
      await press('换个起点')
      expect(await panel.ariaSnapshot()).toBe(prompt)
      await expect(page).toHaveURL(/observe\/com2$/)
    }
    await read(763,52);await read(895,52)
    await expect(panel).toContainText('COM2 现用 '+(side==='a'?'123.450':'120.825'))
    await expect(panel).toContainText('COM2 待用 '+(side==='a'?'120.825':'123.450'))
    await press('结束初查')
    await expect(panel).toContainText('初查记录不足')
    await more('音频面板');await identify('Listen2')
    await press('结束初查')
    await controls();await press('COM ↔')
    await press('G1000');await read(763,52);await read(827,52)
    await expect(panel).not.toContainText(/自己完成|还需重练/)
    await press('核对本段')
    await expect(panel).toContainText(side==='a'?'自己完成':'还需重练')
    await expect(panel.getByRole('button',{name:'核对本段'})).toHaveCount(0)
    await panel.getByLabel('回看现场').selectOption('0')
    await expect(panel).toContainText('初查 · COM2')
    await press('返回本轮结果')
    await expect(panel.getByLabel('回看现场')).toHaveValue('-1')
  }
  await press('本段再来')
  await expect(panel.locator('.sample')).toHaveCount(0)
  await read(763,52)
  await expect(panel).toContainText('COM2 现用 120.825')
  await more('音频面板');await identify('Listen2');await press('结束初查')
  await controls();await press('COM ↔');await press('COM ↔')
  await hit('center',180.5,-29.25,-610)
  await expect(page.locator('.broadcast')).toContainText('网页静音')
  await identify('Listen2')
  await press('G1000');await read(763,52)
  await press('核对本段')
  await expect(panel).toContainText('自己完成')
  await expect(panel).toContainText('已纠正')
})

test('不看组别练 COM2 求助取消与确认、暂停失焦、旧书签、刷新和进入原卷',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('learning-airplane-driving:task:v1:c172',JSON.stringify({href:'#/cockpit/diagnostics/com2-a',label:'COM2 无声 · A 组',date:7}))
    localStorage.setItem('learning-airplane-driving:c172-ground:v1',JSON.stringify({total:1,passed:0,
      attempts:[{paper:'charge',passed:false,date:1,duration:10,mistakes:['未接通 · ALT']}]}))
  })
  const {panel,entry,press,keys,controls}=await observe(page,'com2',1)
  const saved=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)))
  const before=await saved()
  await keys();await press('点读 COM2 现用');await press('点读 COM 2')
  await expect(panel).toContainText('COM 2 监听 灭')
  await press('打开带练');await press('取消')
  await expect(panel).not.toContainText('已求助')
  await press('暂停练习');await press('继续练习')
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await press('继续练习')
  await press('收起侧栏');await press('展开侧栏')
  await expect(panel).toContainText('COM 2 监听 灭')
  await press('打开带练');await press('转为带练')
  await expect(panel).toContainText('已求助')
  await press('定位 COM 2')
  await expect(page.locator('.pin')).toContainText('COM 2')
  await press('关闭提示')
  await expect(page.locator('.pin')).toHaveCount(0)
  await press('结束初查');await controls();await press('COM 2')
  await keys();await press('点读 COM2 现用');await press('点读 COM 2')
  await press('核对本段')
  await expect(panel).toContainText('求助后完成')
  await press('本段再来')
  await expect(panel).not.toContainText('已求助')
  expect(await saved()).toEqual(before)
  await page.reload()
  await expect(entry).toBeFocused()
  await expect(page).toHaveURL(/courses\/integrated\/com2$/)
  expect(await saved()).toEqual(before)
  await entry.press('Enter')
  await expect(panel).toBeVisible({timeout:15000})
  await press('核对本段')
  const exam=panel.getByRole('link',{name:'离开本轮，进入原题独立排查'})
  page.once('dialog',dialog=>dialog.dismiss())
  await exam.press('Enter')
  await expect(exam).toBeVisible()
  expect(await saved()).toEqual(before)
  page.once('dialog',dialog=>dialog.accept())
  await exam.press('Enter')
  await expect(page).toHaveURL(/diagnostics\/com2-b$/)
  await expect(page.getByLabel('排查题目')).toHaveValue('com2-b',{timeout:15000})
  await expect(page.getByRole('complementary',{name:'按现象排查'})).toContainText('取证 0 / 2')
  expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('integration')))).toEqual([])
})

test('不看组别练 右屏未通电先取证再接通，自检起点不动开关，两组题面和朗读一致',async({page})=>{
  const {panel,press,read,identify,hit,more,entry}=await observe(page,'mfd',0)
  const question=panel.getByRole('group',{name:'保持刚才的开关，右屏会自己显示地图吗？'})
  const intro=await panel.ariaSnapshot()
  await expect(question).toHaveCount(0)
  await press('开始观察')
  const prompt=await panel.ariaSnapshot()
  await read(512,384,true);await press('电源面板');await identify('Bus2');await identify('Bat')
  await expect(panel).toContainText('MFD 黑屏')
  await expect(question).toHaveCount(0)
  await press('结束初查')
  await expect(question.getByRole('button')).toHaveText(['会','不会','还缺证据','略过'])
  await expect(panel).not.toContainText('本轮预测')
  await press('略过')
  await expect(question).toHaveCount(0)
  await press('核对本段')
  await expect(panel).not.toContainText('本轮预测')
  await expect(panel).toContainText('还需重练')
  for (const side of ['a','b']) {
    await press(side==='a'?'本段再来':'换个起点')
    expect(await panel.ariaSnapshot()).toBe(intro)
    await press('开始观察')
    expect(await panel.ariaSnapshot()).toBe(prompt)
    await read(512,406,true)
    await expect(panel).toContainText(side==='a'?'MFD 黑屏':'SYSTEM SELF TEST')
    await press('电源面板');await identify('Bus2')
    if (side==='a') await identify('Bat')
    await press('结束初查')
    if (side==='a') {
      await press('指认开关');await press('会')
      await press('取消指认')
      await expect(panel).toContainText('本轮预测 · 右屏会自己显示地图')
      await expect(panel).not.toContainText(/已求助|保持原位|实际操作/)
      await hit('power',-173,-180,-610)
    }
    await more('多功能显示器')
    await expect.poll(async()=>{
      await read(96,604,true)
      return await panel.innerText()
    },{timeout:9000}).toContain('24.5')
    await expect(question).toHaveCount(0)
    await press('核对本段')
    await expect(panel).toContainText('自己完成')
    await expect(panel).toContainText('最后都有地图，刚才凭什么决定等不等？')
    await expect(panel).toContainText('复读 · M BUS E · VOLTS')
    if (side==='a') {
      await expect(panel).toContainText('本轮预测 · 右屏会自己显示地图')
      await expect(panel).toContainText('实际操作 · BUS 2 OFF → ON')
      await expect(panel).toContainText('保持原位，右屏不会显示地图')
    } else {
      await expect(panel).not.toContainText('本轮预测')
      await expect(panel).toContainText('实际操作 · 供电和显示开关未变')
    }
  }
  await press('返回排查目录')
  await expect(entry).toBeFocused()
})

test('不看组别练 右屏自检错过后不能看地图补录，拒存时同题重开仍能完成',async({page})=>{
  await page.addInitScript(()=>{Storage.prototype.setItem=()=>{throw Error('拒存')}})
  const {panel,press,read,keys,readVolts}=await observe(page,'mfd',1)
  await press('开始观察')
  await expect.poll(async()=>{
    await read(96,604,true)
    return await panel.innerText()
  },{timeout:9000}).toContain('24.5')
  await expect(panel).not.toContainText('未取得当时读数')
  await press('结束初查')
  await expect(panel).toContainText('未取得当时读数')
  await press('核对本段')
  await expect(panel).toContainText('还需重练')
  await press('本段再来');await press('开始观察')
  await keys();await press('点读 屏面中央')
  await expect(panel).toContainText('SYSTEM SELF TEST')
  await press('点读 BUS 2');await press('结束初查')
  await readVolts()
  await expect(panel).not.toContainText('保持刚才的开关')
  await press('核对本段')
  await expect(panel).toContainText('自己完成')
  await expect(panel).not.toContainText('本轮预测')
})

test('不看组别练 右屏已学档静音键盘完成两种起点，保留进度和续学书签',async({page})=>{
  const data=finishLesson(emptyProgress(),1,{p:initialPanel('cold'),checks:emptyChecks})
  const saved={
    'learning-airplane-driving:c172-g1000:v1':JSON.stringify(data),
    'learning-airplane-driving:task:v1:c172':JSON.stringify({href:'#/cockpit/c172/cold/2',label:'读冷舱',date:7})
  }
  await page.addInitScript(values=>{Object.assign(localStorage,values)},saved)
  const {panel,button,press,keys,controls,readVolts}=await observe(page,'mfd',1)
  await press('学习记录')
  await expect(page.getByRole('dialog')).toContainText('1 / 5')
  await press('关闭')
  for (const dark of [false,true]) {
    if (dark) await press('换个起点')
    await expect(button('声音')).toHaveAttribute('aria-pressed','false')
    await press('开始观察')
    await keys()
    await press('点读 屏面中央')
    await press('点读 BUS 2')
    if (dark) await press('点读 BAT')
    await press('结束初查')
    await press(dark?'不会':'会')
    if (dark) {
      await controls()
      await press('航电汇流条 2 BUS 2')
    }
    await readVolts()
    await press('核对本段')
    await expect(panel.getByRole('status')).toContainText('自己完成')
    await expect(panel).toContainText(dark?'MFD 黑屏 / BUS 2 OFF / BAT ON':'MFD SYSTEM SELF TEST / BUS 2 ON')
    await expect(panel).toContainText(dark?'本轮预测 · 右屏不会自己显示地图':'本轮预测 · 右屏会自己显示地图')
    await expect(panel).toContainText(dark?'实际操作 · BUS 2 OFF → ON':'实际操作 · 供电和显示开关未变')
    expect(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)))).toMatchObject(saved)
  }
})
