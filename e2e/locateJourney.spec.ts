import { expect, test } from '@playwright/test'

test.use({viewport:{width:1920,height:1080},reducedMotion:'reduce'})

for(const [aircraft,model,id,mark,wrong,answer] of [
  ['c172','C172','alt','MASTER · ALT','BAT','ALT 已接通'],
  ['a320','A320neo','ext-pwr','EXT PWR','EXT PWR','AVAIL，可用但未选用'],
  ['737','737 MAX 8','grd-pwr','GRD PWR','GRD POWER AVAILABLE','ON 请求已释放']
] as const) {
  test(model+' '+mark+' 从查卡近看到独立误点、错题重做并解决',async({page})=>{
    const cessna=aircraft==='c172'
    await page.goto(cessna?'/#/cockpit':'/#/cockpit/'+aircraft)
    const canvas=page.getByLabel(model+' 三维座舱')
    await expect(canvas).toBeVisible({timeout:30000})
    const button=(name:string)=>page.getByRole('button',{name,exact:true})
    const card=page.getByRole('article')
    async function search() {
      await button(cessna?'查找控件':'辨认控件').click()
      await page.getByRole('searchbox').fill(cessna?'发电机':'外电')
      await page.getByRole('button',{name:cessna?/发电机.*ALT.*基础可操作/:new RegExp('^'+mark+' · ')}).click()
      await expect(card.getByText(mark,{exact:true})).toBeVisible()
    }
    await search()
    await button(cessna?'靠近':'定位实物').click()
    if(cessna) {
      await expect(button('电源面板')).toHaveAttribute('aria-pressed','true')
      await button('关闭定位').click()
      await expect(button('驾驶位')).toHaveAttribute('aria-pressed','true')
      await expect(button('操作回放')).toBeDisabled()
    } else {
      await canvas.press('Enter')
      await expect(card.getByRole('heading')).toHaveText(mark)
      await button('回到练习').click()
      await expect(page.getByText('操作记录 · 0')).toBeVisible()
    }

    await search()
    const opened=page.waitForEvent('popup')
    await card.getByRole('link',{name:'单练 · '+mark,exact:true}).click()
    const practice=await opened
    const path='/#/locate-training/'+aircraft+'/'+id
    await expect(practice).toHaveURL(path+'/single')
    const level=practice.getByLabel('提示等级')
    await level.selectOption('independent')
    const scene=practice.getByLabel(model+' 三维座舱')
    const status=practice.getByRole('status')
    const tap=(name:string)=>practice.getByRole('button',{name,exact:true}).click()
    async function hit(correct:boolean) {
      await expect(level).toHaveValue('independent')
      await expect(scene).toBeVisible({timeout:30000})
      if(cessna) {
        await tap('隐藏驾驶盘')
        await tap('电源面板')
        const box=(await scene.boundingBox())!
        await scene.click({position:{x:box.width/2+(correct?-10:16)*box.height/900,y:350*box.height/900}})
      } else if(aircraft==='a320') {
        await tap('顶板')
        await scene.click({position:correct?{x:931,y:555}:{x:933,y:605}})
      } else {
        if(correct) await tap('向 ON 拨')
        // 从回正位置依次瞄准，第 2 项是拨杆，第 8 项是可用灯。
        await scene.press('Home')
        for(let i=0;i<(correct?2:8);i++) await scene.press(']')
        await scene.press('Enter')
      }
    }
    await hit(false)
    await expect(status).toContainText(wrong)
    await expect(status).toContainText('再试一次')

    await practice.goto('/')
    await practice.getByRole('radio',{name:model,exact:true}).check()
    await practice.getByRole('link',{name:'座舱操作错题本'}).click()
    const mistake=practice.getByRole('article').filter({hasText:mark})
    const reference=mistake.getByRole('link',{name:'三维定位'})
    await expect(reference).toHaveAttribute('href',cessna?'#/cockpit/locate/Alt':
      aircraft==='a320'?'#/cockpit/a320/lookup/ext-pwr?q='+encodeURIComponent('铭牌'):'#/cockpit/737/lookup/grd-pwr')
    await mistake.getByRole('link',{name:'原题无提示重做'}).click()
    await expect(practice).toHaveURL(path+'/independent')
    await hit(true)
    await expect(status).toContainText(answer)
    await expect(status).toContainText('已核对')
    await tap('完成本轮')
    await practice.goBack()
    await tap('已解决 · 1')
    await expect(mistake.getByRole('heading')).toContainText(mark)
  })
}
