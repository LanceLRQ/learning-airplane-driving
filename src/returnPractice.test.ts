import { expect, test } from 'vitest'
import { controls as airbus } from './airliners/a320'
import { controls as boeing } from './airliners/737'
import { chaptersFor, positionLink } from './companion/positions'
import { contrastRoute, diagnosticIds, diagnosticRoute, drillRoute, practiceRoute, turnaroundHash } from './courseRoutes'
import { findDevices } from './devices'
import { locateRoute } from './locateTraining'
import { airlinerTaskRoute } from './taskBookmark'
import { returnPractice } from './returnPractice'

test('三机 59 段、216 步分别返回可开的原机型入口，不进独立考卷或依赖解锁',()=>{
  let segments=0,steps=0
  const cards=findDevices('').filter(d=>d.view).map(d=>'#/cockpit/locate/'+encodeURIComponent(d.name))
  for(const aircraft of ['c172','a320','737'] as const) {
    const controls=aircraft==='a320'?airbus:boeing
    for(const {id:chapter,steps:list} of chaptersFor(aircraft)) {
      segments++
      steps+=list.length
      for(const step of [undefined,...list.map((_,i)=>i+1)]) for(const issue of [undefined,'find','read','state','order','miss','confirm','check'] as const) {
        const {href,label,note}=returnPractice(aircraft,{chapter,step,issue})
        const message=[aircraft,chapter,step,issue,href].join(' ')
        expect(label,message).toBeTruthy()
        if(issue==='state') expect(note,message).toContain('先核对起点')
        if(href.startsWith('/companion/')) {
          expect(aircraft).toBe('c172')
          expect(['1','2','workshop/turnaround/cold']).toContain(chapter)
          expect(href,message).toBe(positionLink({aircraft,chapter,step}).href)
          continue
        }
        if(href.startsWith('#/locate-training/')) {
          expect(locateRoute(href),message).toMatchObject({aircraft,single:true,independent:undefined})
          continue
        }
        if(aircraft==='c172') {
          const practice=href.endsWith('/practice') && href.slice(0,-'/practice'.length)
          const paper=chapter==='workshop/radio-b'?'comB':chapter==='workshop/radio-a'?'comA':undefined
          const locate=paper && href.startsWith('#/cockpit/locate/')
          if(locate) expect(href.endsWith('?paper='+paper),message).toBe(true)
          expect(cards.includes(locate?href.split('?')[0]:href) || contrastRoute(href) || practiceRoute(href) || drillRoute(href)?.kind==='cold' ||
            chapter.startsWith('workshop/radio-') && drillRoute(href)?.kind==='radio' ||
            practice && (practice===turnaroundHash || diagnosticRoute(practice)),message).toBeTruthy()
        } else {
          const prefix='#/cockpit/'+aircraft
          const destination=airlinerTaskRoute(href)
          expect(href===prefix+'/walk' || controls.some(c=>href===prefix+'/lookup/'+c.id) ||
            destination?.aircraft===aircraft && href.startsWith(prefix+'/learn/'),message).toBe(true)
        }
      }
    }
  }
  expect([segments,steps]).toEqual([59,216])
})

test('找不到查原步骤控件，读不懂优先点读相应仪表，状态不同先对照起点',()=>{
  expect(returnPractice('c172',{chapter:'3',step:7,issue:'find'}).href).toBe('#/cockpit/locate/'+encodeURIComponent('点火钥匙'))
  expect(returnPractice('c172',{chapter:'4',step:1,issue:'read'}).href).toBe('#/cockpit/contrast/rpm/b')
  expect(returnPractice('c172',{chapter:'4',step:2,issue:'read'}).href).toBe('#/locate-training/c172/oil/single')
  expect(returnPractice('c172',{chapter:'3',issue:'order'}).href).toBe('#/cockpit/drill/cold/4')
  expect(returnPractice('c172',{chapter:'5',step:2,issue:'read'}).label).toContain('AMPS')
  expect(returnPractice('a320',{chapter:'power',step:3,issue:'find'}).href).toBe('#/cockpit/a320/lookup/ext-pwr')
  expect(returnPractice('a320',{chapter:'power',step:3,issue:'read'}).href).toBe('#/locate-training/a320/sd/single')
  expect(returnPractice('a320',{chapter:'start',step:2,issue:'read'}).href).toBe('#/cockpit/a320/lookup/ewd')
  expect(returnPractice('737',{chapter:'power',step:1,issue:'read'}).href).toBe('#/locate-training/737/meters/single')
  expect(returnPractice('737',{chapter:'radio',step:2,issue:'find'}).href).toBe('#/cockpit/737/lookup/acp')
  expect(returnPractice('737',{chapter:'start',issue:'state'}).note).toContain('停稳')
})

test('诊断不换 A/B，综合练习按操作分流，无法直达时明确说明从冷舱开始',()=>{
  for(const id of diagnosticIds()) {
    const target=returnPractice('c172',{chapter:'workshop/'+id,issue:'state'})
    expect(target.href).toBe('#/cockpit/diagnostics/'+id+'/practice')
    expect(target.label).toContain(id.slice(-1).toUpperCase())
  }
  expect(returnPractice('c172',{chapter:'workshop/turnaround/setup',step:6}).href).toBe('#/cockpit/practice/direct')
  expect(returnPractice('c172',{chapter:'workshop/turnaround/cross'})).toMatchObject({
    href:'#/cockpit/turnaround/practice',label:expect.stringContaining('从冷舱开始'),note:expect.stringContaining('交叉检查')
  })
})

test('双发和监听按步骤保留对应侧别及起点，未带组别的疑问不猜原卷',()=>{
  expect(returnPractice('a320',{chapter:'start',issue:'miss'}).href).toBe('#/cockpit/a320/learn/engines/cold/dual')
  expect(returnPractice('a320',{chapter:'apu',step:4}).href).toBe('#/cockpit/a320/learn/systems/bleed')
  expect(returnPractice('737',{chapter:'recover',step:1}).href).toBe('#/cockpit/737/learn/engines/left')
  expect(returnPractice('737',{chapter:'recover',step:2}).href).toBe('#/cockpit/737/learn/engines/right')
  expect(returnPractice('737',{chapter:'radio',step:2}).href).toBe('#/cockpit/737/learn/avionics/radio-B')
  expect(returnPractice('a320',{chapter:'power'}).href).toBe('#/cockpit/a320/lookup/ext-pwr')
  expect(returnPractice('a320',{chapter:'plan',step:3}).href).toBe('#/cockpit/a320/lookup/nd')
  expect(returnPractice('737',{chapter:'plan',step:2}).href).toBe('#/cockpit/737/lookup/legs')
})

test('通信疑问按原卷送回换频或预调好的监听补练，不开启考试',()=>{
  for(const [key,paper] of [['radio-a','comA'],['radio-b','comB']]) {
    const chapter='workshop/'+key
    for(const step of [1,2,3,4,5])
      expect(returnPractice('c172',{chapter,step}).href).toBe('#/cockpit/drill/'+paper+(step<=2?'/com':'/ptt'))
  }
})
