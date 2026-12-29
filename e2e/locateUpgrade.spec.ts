import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const prefix='learning-airplane-driving:'
// 固定升级前的题号和分项，不从现行题库反推旧存档。
const models=[
  {aircraft:'c172',name:'C172',basic:['beacon','heading','rpm','airspeed'],extra:'alt'},
  {aircraft:'a320',name:'A320neo',basic:['bat-1','hdg','voltage-1','pedals'],extra:'ext-pwr'},
  {aircraft:'737',name:'737 MAX 8',basic:['bat-guard','heading','meters','tiller'],extra:'grd-pwr'}
]

test('三机旧档升级和备份恢复保留基础四题、毕业报告及正式错项，旧地址重练只更新本机',async({page})=>{
  test.setTimeout(60000)
  const legacy:Record<string,string>={},added:Record<string,string>={}
  for(const {aircraft,basic,extra} of models) {
    const level='independent'
    legacy[prefix+'locate-training:'+aircraft]=JSON.stringify(basic.map((target,i)=>({aircraft,target,level,correct:true,at:10-i})))
    const key=prefix+'graduation:v1:'+aircraft,id=randomUUID()
    legacy[key]=JSON.stringify({id,variant:'A',started:20})
    const papers=aircraft==='c172'?['cold','cdiA','stop','turnaround']:['ground-A','avionics-A','modes-A']
    for(const paper of papers) legacy[key+':'+paper]=JSON.stringify({id,date:30,passed:true,detail:''})
    const record={aircraft,target:extra,level}
    added[prefix+'locate-extra:'+aircraft]=JSON.stringify([
      {...record,correct:true,first:false,at:60},{...record,correct:false,first:true,at:50}
    ])
    added[prefix+'favorites:v1:'+aircraft]=JSON.stringify([aircraft==='c172'?'Alt':extra])
  }
  legacy[prefix+'c172-ground:v1']=JSON.stringify({
    total:1,passed:0,attempts:[{paper:'charge',passed:false,duration:25,date:40,mistakes:['找错控件 · ALT']}]
  })
  const store=(rows:Record<string,string>)=>page.evaluate(entries=>{
    for(const [key,value] of Object.entries(entries)) localStorage.setItem(key,value)
  },rows)
  const area=page.getByRole('article',{name:'座舱辨认'})
  const checkPassed=async()=>{
    await page.goto('/#/path')
    for(const {aircraft,name,basic} of models) {
      await page.getByRole('radio',{name,exact:true}).check()
      await expect(area.locator('.ability-heading [data-state]')).toHaveAttribute('data-state','passed')
      await expect(area.getByRole('listitem').filter({hasText:'独立指认正确'})).toHaveCount(4)
      await expect(area.getByRole('link',{name:'座舱辨认，独立指认'})).toHaveAttribute('href','#/locate-training/'+aircraft+'/'+basic[0]+'/independent')
    }
  }
  await page.goto('/')
  await store(legacy)
  await page.reload()
  await checkPassed()
  await store(added)

  const openBackup=async()=>{
    await page.getByRole('button',{name:'学习记录',exact:true}).click()
    await page.getByRole('button',{name:'本机备份与恢复'}).click()
  }
  await openBackup()
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'导出备份'}).click()])
  const buffer=await readFile((await download.path())!)
  await page.evaluate(()=>localStorage.clear())
  await page.reload()
  await openBackup()
  await page.getByLabel('备份文件',{exact:true}).setInputFiles({name:download.suggestedFilename(),mimeType:'application/json',buffer})
  await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'确认恢复'}).click()])
  expect(await page.evaluate(()=>({...localStorage}))).toMatchObject({...legacy,...added})
  await checkPassed()
  for(const {aircraft,name} of models) {
    await page.goto('/#/path/graduation/'+aircraft)
    await expect(page.getByRole('heading',{name:name+' 复习与毕业考核'})).toBeVisible()
    await expect(page.getByRole('region',{name:'毕业报告'})).toContainText(aircraft==='c172'?'毕业通过 · 4 / 4':'毕业通过 · 3 / 3')
  }
  await page.goto('/#/courses/mistakes/c172')
  await expect(page.getByRole('heading',{name:'找错控件 · ALT',exact:true})).toBeVisible()
  await expect(page.getByRole('link',{name:'原题无提示重做'})).toHaveAttribute('href','#/cockpit/c172/exam/charge')
  await page.getByRole('button',{name:'已解决 · 1'}).click()
  await expect(page.getByRole('link',{name:'原题无提示重做'})).toHaveAttribute('href','#/locate-training/c172/alt/independent')

  await page.goto('/#/locate-training/737/heading/independent')
  await expect(page.getByLabel('提示等级')).toHaveValue('independent')
  const canvas=page.getByLabel('737 MAX 8 三维座舱')
  await expect(canvas).toBeVisible({timeout:20000})
  await canvas.press(']')
  await canvas.press('Enter')
  await page.goto('/#/path')
  await page.getByRole('radio',{name:'737 MAX 8'}).check()
  await expect(area.getByRole('link',{name:'座舱辨认，重练指认'})).toHaveAttribute('href','#/locate-training/737/heading')
  await page.getByRole('radio',{name:'C172',exact:true}).check()
  await expect(area.locator('.ability-heading [data-state]')).toHaveAttribute('data-state','passed')
})
