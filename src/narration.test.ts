import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createNarrator, type NarrationState } from './narration'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

class Utterance {
  text: string
  onstart?: () => void
  onend?: () => void
  onerror?: () => void
  constructor(text: string) { this.text = text }
}

const local = { lang:'zh-CN', localService:true, name:'普通话' }

function setup(voices = [local]) {
  const synth = Object.assign(new EventTarget(), {
    getVoices: vi.fn(() => voices),
    speak: vi.fn<(line: Utterance) => void>(),
    cancel: vi.fn(),
  })
  const browser = { speechSynthesis:synth, SpeechSynthesisUtterance:Utterance, setTimeout, clearTimeout }
  const states: NarrationState[] = []
  const narrator = createNarrator(browser as unknown as Window, state => states.push(state))
  return { ...narrator, synth, browser, states }
}

test('仅点击后按原文朗读，等待真正开始，结束后停止不再打断其他声音', () => {
  const { play, stop, synth, states } = setup([{ ...local, lang:'zh-TW' },local])
  stop()
  expect(synth.speak).not.toHaveBeenCalled()
  play('先看主屏。')
  const line = synth.speak.mock.calls[0][0]
  expect(line).toMatchObject({ text:'先看主屏。', voice:local, lang:'zh-CN' })
  expect(states.at(-1)).toBe('preparing')
  line.onstart!()
  vi.advanceTimersByTime(5000)
  expect(states.at(-1)).toBe('speaking')
  line.onend!()
  expect(states.at(-1)).toBe('idle')
  stop()
  expect(synth.cancel).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
})

test('打断后丢弃已排队的旧回调，停止后释放任务', () => {
  const { play, stop, synth, states } = setup()
  play('第一段')
  const { onstart, onerror, onend } = synth.speak.mock.calls[0][0]
  play('第二段')
  expect(synth.cancel).toHaveBeenCalledTimes(1)
  onstart!()
  expect(states.at(-1)).toBe('preparing')
  const line = synth.speak.mock.calls[1][0]
  line.onstart!()
  onend!()
  onerror!()
  expect(states.at(-1)).toBe('speaking')
  stop()
  stop()
  expect(states.at(-1)).toBe('idle')
  expect(line.onerror).toBeNull()
  expect(synth.cancel).toHaveBeenCalledTimes(2)
  expect(vi.getTimerCount()).toBe(0)
})

test('不使用远端、粤语或其他语言，超时后不再等待', () => {
  const { play, synth, states } = setup([
    { ...local, localService:false }, { ...local, lang:'en-US' }, { ...local, lang:'zh-HK' },
    { ...local, lang:'yue-CN' }, { ...local, name:'粤语' },
  ])
  play('判断供电。')
  vi.advanceTimersByTime(5000)
  expect(states.at(-1)).toBe('unavailable')
  expect(synth.speak).not.toHaveBeenCalled()
  expect(synth.cancel).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
})

test.each(['zh-Hans','zh-TW','zh-Hant-TW'])('等待迟到的本机 %s，只播放一次', lang => {
  const { play, stop, synth } = setup([])
  play('找主开关。')
  expect(synth.speak).not.toHaveBeenCalled()
  const voice = { ...local, lang }
  synth.getVoices.mockReturnValue([voice])
  synth.dispatchEvent(new Event('voiceschanged'))
  synth.dispatchEvent(new Event('voiceschanged'))
  expect(synth.speak).toHaveBeenCalledTimes(1)
  expect(synth.speak.mock.calls[0][0]).toMatchObject({ voice, lang })
  stop()
})

test('卸载时仍在等待声音列表，清理监听和超时，不触碰引擎的其他队列', () => {
  const { play, stop, synth, states } = setup([])
  play('读冷舱。')
  stop()
  synth.getVoices.mockReturnValue([local])
  synth.dispatchEvent(new Event('voiceschanged'))
  expect(synth.getVoices).toHaveBeenCalledTimes(1)
  expect(synth.speak).not.toHaveBeenCalled()
  expect(synth.cancel).not.toHaveBeenCalled()
  expect(states.at(-1)).toBe('idle')
  expect(vi.getTimerCount()).toBe(0)
})

test('缺少开始事件时取消排队的朗读，迟来的开始事件无效', () => {
  const { play, synth, states } = setup()
  play('检查电流。')
  const { onstart } = synth.speak.mock.calls[0][0]
  vi.advanceTimersByTime(5000)
  onstart!()
  expect(synth.cancel).toHaveBeenCalledTimes(1)
  expect(states.at(-1)).toBe('unavailable')
})

test('朗读中途失败后可重试，重试时引擎拒绝播放也可降级', () => {
  const { play, synth, states } = setup()
  play('检查电压。')
  const line = synth.speak.mock.calls[0][0]
  line.onstart!()
  line.onerror!()
  expect(states.at(-1)).toBe('unavailable')
  synth.speak.mockImplementation(() => { throw Error('denied') })
  play('重读。')
  expect(synth.speak).toHaveBeenCalledTimes(2)
  expect(states.at(-1)).toBe('unavailable')
  expect(vi.getTimerCount()).toBe(0)
})

test('引擎缺失、接口不全或受到访问限制时报告不可用', () => {
  const { browser, play, states } = setup()
  Reflect.deleteProperty(browser,'speechSynthesis')
  play('检查燃油。')
  expect(states.at(-1)).toBe('unavailable')
  Object.assign(browser,{ speechSynthesis:{} })
  play('检查燃油。')
  expect(states.at(-1)).toBe('unavailable')
  Object.defineProperty(browser,'speechSynthesis',{ get() { throw Error('denied') } })
  play('检查燃油。')
  expect(states.at(-1)).toBe('unavailable')
  expect(vi.getTimerCount()).toBe(0)
})
