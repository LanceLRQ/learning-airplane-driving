import { expect, test } from 'vitest'
import { segments } from './course'
import { segmentLocation, shareLink } from './sharing'

test('任务链接只带任务编号，不传设备状态和选择',()=>{
  expect(shareLink(new URL('https://example.org/private?key=1#issue'),'flight/setup')).toBe('https://example.org/companion/#flight/setup')
  expect(shareLink(new URL('http://127.0.0.1:15861/'),'flight')).toBeUndefined()
})

test('二维码只带来源和当前段，不传凭据、路径、参数或记录',()=>{
  expect(shareLink(new URL('https://pilot:pass@example.org/private/?score=3#secret'),2))
    .toBe('https://example.org/companion/#3')
  expect(shareLink(new URL('http://192.168.1.2:15860/'),0))
    .toBe('http://192.168.1.2:15860/companion/#1')
  expect(shareLink(new URL('https://[2001:db8::2]/'),4)).toBe('https://[2001:db8::2]/companion/#5')
})

test.each(['file:///tmp/index.html','ftp://example.org','http://localhost:15861','http://a.localhost.',
  'http://127.1','http://127.50.0.8','http://0.0.0.0','http://[::]','http://[::1]','http://[::ffff:127.0.0.1]'])
  ('%s 不生成跨设备链接',url=>expect(shareLink(new URL(url),0)).toBeUndefined())

test('入门链接按课表解析 1 基步号，非法步只打开本段，不能串到其他段',()=>{
  for (const [index,segment] of segments.entries()) {
    const part=String(index+1)
    expect(segmentLocation(part)).toEqual({index,step:undefined})
    for (const step of [1,segment.steps.length])
      expect(segmentLocation(part+'/'+step)).toEqual({index,step})
    for (const step of ['0','01','-1','1.5','2?score=3',segment.steps.length+1])
      expect(segmentLocation(part+'/'+step)).toEqual({index,step:undefined})
  }
  for (const path of ['0/1','6/1','03/1','3/1/extra','737/guide/power','a320','workshop/mfd-a'])
    expect(segmentLocation(path)).toBeUndefined()
})

test('步骤分享只带既有段步，不夹带参数或本机路径',()=>{
  const url=new URL('https://user:pass@example.org/data/?score=3#notes')
  for(const path of ['3/5','workshop/mfd-a/step/2','workshop/turnaround/start/step/2'] as const)
    expect(shareLink(url,path)).toBe('https://example.org/companion/#'+path)
})
