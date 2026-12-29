import { expect, test } from '@playwright/test'

test.use({viewport:{width:1920,height:1080},reducedMotion:'reduce'})

// 在 1520 × 962 的机长视区实点。每题先点相邻的实体或读数，再纠正。
for(const [target,wrong,view,x,y,answer] of [
  ['ext-pwr',[['顶板',933,605,'EXT PWR'],['顶板',935,642,'EXT PWR']],'顶板',931,555,'AVAIL，可用但未选用'],
  ['sd',[['中央仪表',835,410,'E/WD'],['中央仪表',686,747,'SD']],'中央仪表',687,730,'SD · ELEC · APU GEN'],
  ['apu-master',[['引气与灯光',754,891,'APU START'],['引气与灯光',752,703,'APU MASTER SW']],'引气与灯光',753,747,'APU MASTER SW · ON'],
  ['apu-start',[['引气与灯光',753,747,'APU MASTER SW']],'引气与灯光',754,891,'APU START · ON，已请求启动，尚未可用'],
  ['apu-bleed',[['顶板',580,624,'APU GEN'],['引气与灯光',490,463,'AIR COND'],['引气与灯光',973,488,'AIR COND']],'引气与灯光',752,474,'APU BLEED · ON'],
  ['eng-mode',[['中央台',923,310,'ENG 2 MASTER'],['中央台',775,462,'ENG MODE']],'中央台',775,462,'ENG MODE · IGN/START'],
  ['eng-2',[['中央台',635,310,'ENG 1 MASTER'],['中央台',775,462,'ENG MODE']],'中央台',925,310,'ENG 2 MASTER · 保持原位'],
  ['fma',[['遮光板',765,376,'FCU'],['副驾',514,353,'FO ND / PFD'],['机长主屏',675,226,'PFD'],['机长主屏',794,256,'PFD']],'机长主屏',794,226,'当前横向模式 HDG']
] as const) {
  test('A320neo 实物定位与误点纠正 · '+target,async({page})=>{
    await page.goto('/#/locate-training/a320/'+target+'/single')
    const canvas=page.getByLabel('A320neo 三维座舱'),status=page.getByRole('status')
    const button=(name:string)=>page.getByRole('button',{name,exact:true})
    await expect(canvas).toBeVisible({timeout:30000})
    const hit=async(region:string,x:number,y:number)=>{
      await button(region).click()
      await canvas.click({position:{x,y}})
    }
    for(const [region,u,v,label] of wrong) {
      await hit(region,u,v)
      await expect(status).toContainText(label+'。请核对')
    }
    if(target==='eng-mode') await button('右转一格').click()
    await hit(view,x,y)
    await expect(status).toContainText(answer)
    await expect(status).toContainText('已核对')
  })
}

test('A320neo 键盘准星逐项到达新目标，仍须在实物上确认',async({page})=>{
  test.setTimeout(90000)
  for(const [id,steps] of [['fma',1],['sd',2],['eng-2',5],['eng-mode',6],['apu-bleed',8],['apu-start',10],['apu-master',11],['ext-pwr',13]] as const) {
    await page.goto('/#/locate-training/a320/'+id+'/independent')
    const canvas=page.getByLabel('A320neo 三维座舱')
    await expect(canvas).toBeVisible({timeout:30000})
    if(id==='eng-mode') await page.getByRole('button',{name:'右转一格'}).click()
    for(let i=0;i<steps;i++) await canvas.press('[')
    await expect(page.getByRole('status',{includeHidden:true})).not.toContainText('已核对')
    await canvas.press('Enter')
    await expect(page.getByRole('status'),id).toContainText('已核对')
  }
})
