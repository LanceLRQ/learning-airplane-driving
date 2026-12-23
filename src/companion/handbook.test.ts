import { expect, test, vi } from 'vitest'

// 断开整机运行时后，副屏仍应能载入图文、仪表和实验。
vi.mock('three',()=>{throw new Error('实用专题不应依赖三维渲染器')})
vi.mock('xstate',()=>{throw new Error('实用专题不应启动座舱状态机')})

test('实用专题、供电图和复习建议可脱离座舱加载',async()=>{
  const {default:Handbook}=await import('./Handbook')
  const {PowerDiagram}=await import('../PowerDiagram')
  const {default:NextPractice}=await import('../NextPractice')
  expect(typeof Handbook).toBe('function')
  expect(typeof PowerDiagram).toBe('function')
  expect(typeof NextPractice).toBe('function')
})
