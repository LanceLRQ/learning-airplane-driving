import { expect, test } from 'vitest'
import { shareLink } from './sharing'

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
