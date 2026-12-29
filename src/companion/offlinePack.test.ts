import { expect, test } from 'vitest'
import { offlineGroup, verifiedResponse } from './offlinePack'

test('同一张机型图只属于一个机型，伴学程序和公共封面共享',()=>{
  expect(offlineGroup('/companion/air-a320-bat1.webp')).toBe('a320')
  expect(offlineGroup('/companion/air-737-bat.webp')).toBe('737')
  expect(offlineGroup('/companion/double.webp')).toBe('c172')
  expect(offlineGroup('/companion/c172-self.webp')).toBe('c172')
  for (const url of ['/wing.svg','/assets/companion.js','/academy/home.webp','/companion/index.html']) {
    expect(offlineGroup(url)).toBe('shared')
  }
})

test('缓存内容逐字节校验，同长度损坏、错误状态和缺失均视为待修复',async()=>{
  const digest='ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0='
  expect(await verifiedResponse(new Response('abc'),digest)).toBe(true)
  expect(await verifiedResponse(new Response('abd'),digest)).toBe(false)
  expect(await verifiedResponse(new Response('abc',{status:500}),digest)).toBe(false)
  const unreadable=new Response(new ReadableStream({start(stream){stream.error(new Error('读缓存失败'))}}))
  expect(await verifiedResponse(unreadable,digest)).toBe(false)
  expect(await verifiedResponse(undefined,digest)).toBe(false)
})
