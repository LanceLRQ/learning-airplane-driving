import { expect, test } from '@playwright/test'

const cases=[
  ['c172','备用高度表','ALTIMETER','主备高度差','practice/baro-check','atlas/altimeter'],
  ['a320','音频控制面板','ACP','加听 VHF 2','a320/listen','a320/acp'],
  ['737','供电来源指示','SOURCE OFF','核对两侧供电来源','737/source','737/source-off']
] as const

for(const [aircraft,name,mark,title,exercise,cardPath] of cases) {
  const cessna=aircraft==='c172'
  const linkName='控件短练 · '+title
  test(aircraft+' 从中英文反查到定位、另开短练，原卡与收藏保留',async({page})=>{
    await page.goto(cessna?'/companion/#atlas':'/#/hangar/'+aircraft+'/reference')
    const key='learning-airplane-driving:task:v1:'+aircraft
    const href=cessna?'#/cockpit/practice/altimeter-alt':aircraft==='a320'?'#/cockpit/a320/learn/avionics/radio-B':'#/cockpit/737/learn/systems/battery'
    const saved=JSON.stringify({href,label:'原练习',date:7})
    await page.evaluate(([key,value])=>localStorage.setItem(key,value),[key,saved])
    const search=page.getByRole('searchbox')
    for(const query of [mark,name]){
      await search.fill(query)
      await expect(page.getByRole('article')).toContainText(mark)
      await expect(page.getByRole('article')).toContainText(name)
    }
    if(aircraft==='a320') {
      await search.fill('接收旋钮')
      await expect(page.getByRole('link',{name:'在三维座舱查看'})).toHaveAttribute('href','#/cockpit/a320/lookup/acp?q='+encodeURIComponent('接收旋钮'))
    }
    await page.getByRole('button',{name:'收藏',exact:true}).click()
    const card=cessna?await Promise.all([page.waitForEvent('popup'),page.getByRole('link',{name:'在三维座舱定位'}).click()]).then(([tab])=>tab):page
    if(!cessna) await page.getByRole('link',{name:'在三维座舱查看'}).click()
    const button=(name:string)=>card.getByRole('button',{name,exact:true})
    await expect(button('取消收藏')).toBeVisible({timeout:15000})
    await button(cessna?'靠近':'定位实物').click()
    const link=card.getByRole('link',{name:linkName})
    await expect(link).toHaveAttribute('href','/#/cockpit/'+exercise)
    const [practice]=await Promise.all([card.waitForEvent('popup'),link.click()])
    await expect(practice).toHaveURL('/#/cockpit/'+exercise)
    if(cessna) await expect(practice.locator('.ground')).toContainText('给定 29.86')
    else await expect(practice.getByRole('complementary',{name:title})).toBeVisible()
    await practice.getByRole('button',{name:'带到游戏练'}).click()
    const dialog=practice.getByRole('dialog',{name:'带到游戏练'})
    await expect(dialog).toContainText('控件卡')
    const [reference]=await Promise.all([practice.waitForEvent('popup'),dialog.getByRole('link').click()])
    await expect(reference).toHaveURL('/companion/#'+cardPath)
    await expect(reference.getByRole('article')).toContainText(mark)
    await expect(reference.getByRole('button',{name:'取消收藏',exact:true})).toBeVisible()
    await reference.close()
    await practice.keyboard.press('Escape')
    await expect(practice.getByText(/已求助|课堂试音 · VHF 2 收听条件已齐备/)).toHaveCount(0)
    await practice.close()
    if(cessna) {
      await expect(button('操作回放')).toBeDisabled()
      await card.close()
      await search.fill('PFD Opt')
      await expect(page.getByRole('link',{name:linkName})).toBeVisible()
    } else {
      await button('回到练习').click()
      await expect(page.getByText('操作记录 · 0')).toBeVisible()
    }
    expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(saved)
    if(!cessna) {
      await page.getByLabel('起始条件').selectOption('absent')
      await expect.poll(()=>page.evaluate(key=>localStorage.getItem(key),key)).toContain('/learn/power/absent')
    }
  })

  test(aircraft+' 伴学断网重开命中原卡，保留本题范围和待核项',async({page,context})=>{
    await page.setViewportSize({width:360,height:780})
    const path='/companion/#'+cardPath
    await page.goto(cessna?'/companion/#4':path)
    await page.getByRole('button',{name:'伴学工具'}).click()
    await expect(page.getByText('本任务可离线阅读')).toBeVisible({timeout:15000})
    await page.getByRole('button',{name:'关闭',exact:true}).click()
    await context.setOffline(true)
    if(cessna) await page.goto(path)
    await page.reload()
    const card=page.getByRole('article')
    await expect(card).toBeVisible()
    await expect(card).toContainText(mark)
    await expect(card.getByRole('link',{name:linkName})).toHaveAttribute('href','/#/cockpit/'+exercise)
    if(cessna) {
      await expect(card).toContainText(/29\.86.*NEG.*未实测/)
      await expect(card).not.toContainText('29.96')
    } else {
      const note=card.locator('.source-notes')
      await note.locator('summary').click()
      await expect(note).toContainText('同版本游戏尚待核实')
      await expect(card).toContainText(aircraft==='a320'?/接收.*音量.*蓝灯.*白灯/:/只选右侧.*左 SOURCE OFF.*亮/)
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    await expect(page.locator('canvas')).toHaveCount(0)
  })
}

test('空客副驾驶 ACP 和波音同名卡均不进入机长加听短练',async({page})=>{
  for(const path of ['a320/right-acp','737/acp']){
    await page.goto('/companion/#'+path)
    await expect(page.getByRole('article')).toContainText('ACP')
    await expect(page.getByRole('link',{name:/控件短练/})).toHaveCount(0)
  }
})
