import { expect, test } from 'vitest'
import { deviceId, findDevices } from '../devices'
import { segments } from './course'
import { workshopCards } from './workshopCards'
import { a320Guide, guideLocation as airbusLocation } from './a320Guide'
import { maxGuide, guideLocation as boeingLocation } from './maxGuide'
import { chaptersFor, controlPosition, positionLink } from './positions'

test('目录保留三机原顺序并接入通信两卷共 216 步，步骤用原课标题或对应铭牌',()=>{
  const workshop=workshopCards.flatMap(card=>card.segments)
  const c172=chaptersFor('c172')
  expect(c172.map(c=>c.id)).toEqual(['1','2','3','4','5',...workshop.map(s=>s.target)])
  expect(c172.map(c=>c.steps)).toEqual([...segments,...workshop].map(s=>s.steps.map(step=>step.title)))
  expect(chaptersFor('a320').map(c=>c.id)).toEqual(a320Guide.map(c=>c.id))
  expect(chaptersFor('737').map(c=>c.id)).toEqual(maxGuide.map(c=>c.id))
  for(const [aircraft,count] of [['c172',108],['a320',53],['737',55]] as const) {
    const steps=chaptersFor(aircraft).flatMap(c=>c.steps)
    expect(steps).toHaveLength(count)
    expect(steps.every(Boolean)).toBe(true)
  }
})

test('入门、诊断和地面综合沿用各自目录的段号与名称',()=>{
  expect(positionLink({aircraft:'c172',chapter:'3',step:5})).toEqual({
    href:'/companion/#3/5',level:'步骤',path:'C172 G1000 → 冷舱启动 → 第 3 段 · 启动 → 第 5 步 · 切断混合比'
  })
  expect(positionLink({aircraft:'c172',chapter:'workshop/mfd-a',step:2})).toEqual({
    href:'/companion/#workshop/mfd-a/step/2',level:'步骤',path:'C172 G1000 → 综合伴学 → 哪里卡住了 → 右屏黑了 · A → 第 2 步 · 恢复右屏供电'
  })
  expect(positionLink({aircraft:'c172',chapter:'workshop/turnaround/running'})).toEqual({
    href:'/companion/#workshop/turnaround/running',level:'段落',path:'C172 G1000 → 综合伴学 → 从冷舱自己做一遍 → 第 3 段 · 启动后判读'
  })
})

test('C172 同一图鉴和面板的控件回到同一操作，复盘保留原始起点',()=>{
  for(const [name,id,path] of [
    ['点火钥匙','Key','3/7'],['选油器','FuelSelector','1/15'],['油门','Throttle','1/17'],['混合比','Mixture','3'],
    ['备用电池','Standby','2'],['主电池','Bat','2/7'],['发电机','Alt','2/7'],['电动燃油泵','FuelPump','3'],
    ['备用表气压','StandbyBaro','workshop/turnaround/setup/step/5']
  ]) {
    const device=findDevices('').find(d=>d.name===name)!
    for(const key of [deviceId(device),id]) expect(positionLink(controlPosition('c172',key)).href,key).toBe('/companion/#'+path)
  }
  expect(positionLink(controlPosition('c172','rpm')).path).toContain('分清带转和持续运转')
  expect(positionLink(controlPosition('c172','oil-pressure')).path).toContain('检查压力指针')
  expect(positionLink(controlPosition('c172','Key','1')).path).toContain('确认点火钥匙关闭')
  expect(positionLink(controlPosition('c172','Key','workshop/turnaround/park')).path).toContain('关闭点火和电源')
  expect(positionLink(controlPosition('c172','Bus2','workshop/mfd-b')).path).toContain('保持供电')
  expect(positionLink(controlPosition('c172','Listen2','workshop/com2-b')).path).toContain('加听第二台')
})

test('客机控件优先操作步骤，重复控件或只作参照的控件定位到段落',()=>{
  expect(positionLink(controlPosition('a320','ext-pwr'))).toEqual({
    href:'/companion/#a320/guide/power/3',level:'步骤',path:'A320neo → 分段伴学 → 第 2 段 · 冷舱与外电 → 第 3 步 · EXT PWR'
  })
  expect(positionLink(controlPosition('737','grd-pwr')).href).toBe('/companion/#737/guide/power/3')
  expect(positionLink(controlPosition('737','grd-pwr','turn')).href).toBe('/companion/#737/guide/turn/2')
  expect(positionLink(controlPosition('737','acp')).href).toBe('/companion/#737/guide/radio/2')
  expect(positionLink(controlPosition('a320','sd','power')).href).toBe('/companion/#a320/guide/power')
  expect(positionLink(controlPosition('a320','rmp')).level).toBe('段落')
  expect(positionLink(controlPosition('737','xpdr')).level).toBe('段落')
})

test('客机原课每个步骤可由旧路由读回，已知章节不跨段猜控件',()=>{
  for(const [aircraft,guide,location] of [['a320',a320Guide,airbusLocation],['737',maxGuide,boeingLocation]] as const) {
    for(const chapter of guide) for(const [i,[id]] of chapter.steps.entries()) {
      const {href}=positionLink({aircraft,chapter:chapter.id,step:i+1})
      const target=location(href.split('#'+aircraft+'/')[1])
      expect(target?.chapter.id,href).toBe(chapter.id)
      expect(target?.step,href).toBe(i+1)
      const match=controlPosition(aircraft,id,chapter.id)
      expect(match.chapter).toBe(chapter.id)
      expect(match.step).toBe(chapter.steps.filter(([key])=>key===id).length===1?i+1:undefined)
    }
  }
})

test('越界仅保留段落，未知控件、错机型和非课表路径退回本机目录',()=>{
  for(const step of [0,-1,1.5,4,NaN]) expect(positionLink({aircraft:'a320',chapter:'power',step})).toMatchObject({
    level:'段落',href:'/companion/#a320/guide/power'
  })
  expect(positionLink(controlPosition('c172','grd-pwr'))).toMatchObject({level:'目录',href:'/companion/'})
  expect(positionLink(controlPosition('737','ext-pwr'))).toMatchObject({level:'目录',href:'/companion/#737'})
  expect(positionLink(controlPosition('a320','grd-pwr'))).toMatchObject({level:'目录',href:'/companion/#a320'})
  expect(positionLink({aircraft:'737',chapter:'workshop/mfd-a',step:2}).level).toBe('目录')
  expect(positionLink({aircraft:'c172',chapter:'3?score=1',step:5}).href).toBe('/companion/')
})

test('三机控件短练没有同起点章节，只打开原卡，不改变原课映射',()=>{
  for(const [aircraft,route,mark] of [
    ['c172','atlas/altimeter','备用高度表'],
    ['a320','a320/acp','ACP'],
    ['737','737/source-off','SOURCE OFF']
  ] as const) {
    const link=positionLink({aircraft,shortPractice:true})
    expect(link).toMatchObject({level:'控件卡',href:'/companion/#'+route})
    expect(link.path).toContain(mark)
  }
  expect(positionLink(controlPosition('c172','09')).href).toContain('turnaround/setup')
  expect(positionLink(controlPosition('737','acp')).href).toContain('737/guide/radio')
})
