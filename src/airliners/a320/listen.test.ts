import { expect, test } from 'vitest'
import { avionicsReadings } from './avionics'
import { operations, rest } from './cockpit'
import { checkListen, initialListen, listenHit, listenReadings, type ListenAction, type ListenStart } from './listen'

function practice(start:ListenStart) {
  const history=[initialListen(start)]
  function hit(name:string,action?:ListenAction) {
    const step=listenHit(history.at(-1)!.state,name,action)
    history.push(step)
    return step
  }
  return {history,hit,read: (...names:string[])=>names.forEach(name=>hit(name)),hint:()=>checkListen(history,'help')}
}

test.each(['receive','volume'] as const)('起点 %s 与航电 B 换频结果相同，点读旋钮不改变收听条件',start=>{
  const {history,hit}=practice(start)
  const {state}=history[0]
  expect(state).toMatchObject({vhf:2,transmit:1,receive:start==='volume',volume:start==='volume'?0:1})
  expect(avionicsReadings(state)).toMatchObject({active:'124.100',standby:'125.700'})
  expect(hit('acp-vol2Line').state).toBe(state)
  expect(listenReadings(state).sample).toBe(false)
})

test('左 ACP 只认 VHF 2 接收旋钮，选台灯、上排键和副驾驶侧均不能代替',()=>{
  const {history,hit}=practice('receive')
  const {state}=history[0]
  for(const name of ['rmp-vhf2','rmp-vhf2Light','acp-vhf2','acp-vol1','acp-nav2','right-acp-vol2Line','right-rmp-swap']) {
    const step=hit(name,'toggle')
    expect(step.state).toBe(state)
    expect(step.read).toBeUndefined()
  }
  expect(operations('acp-vol2',rest)).toEqual([])
  expect(operations('acp-vhf2',rest)).toEqual(['press'])
})

test('只调高音量仍不能收听，切换接收保留音量，误调至零立即撤掉试音',()=>{
  const {history,hit}=practice('receive')
  const louder=hit('acp-vol2','up').state
  expect(louder).toMatchObject({receive:false,volume:2})
  expect(listenReadings(louder).sample).toBe(false)
  const on=hit('acp-vol2Line','toggle').state
  expect(on).toMatchObject({receive:true,volume:2,transmit:1})
  expect(listenReadings(on).sample).toBe(true)
  hit('acp-vol2','down')
  const silent=hit('acp-vol2','down').state
  expect(silent).toMatchObject({receive:true,volume:0})
  expect(listenReadings(silent).sample).toBe(false)
  expect(listenReadings(on).sample).toBe(true)
  expect(history[0].state).toEqual(initialListen('receive').state)
})

test('起点已有接收时重复切换会关闭，误换频须恢复左 RMP 两窗',()=>{
  const {hit}=practice('volume')
  expect(hit('acp-vol2','toggle').state).toMatchObject({receive:false,volume:0})
  expect(listenReadings(hit('acp-vol2','up').state).sample).toBe(false)
  expect(listenReadings(hit('acp-vol2','toggle').state).sample).toBe(true)
  const swap=hit('rmp-swapLegend').state
  expect(avionicsReadings(swap)).toMatchObject({active:'125.700',standby:'124.100'})
  expect(listenReadings(swap).sample).toBe(false)
  expect(listenReadings(hit('rmp-swap').state).sample).toBe(true)
})

test.each(['receive','volume'] as const)('起点 %s 要核对初查和复读，旧读数及操作反馈不能替代复读',start=>{
  const {history,hit,read}=practice(start)
  read('rmp','rmp-stby','acp-vol2','acp-vhf1')
  expect(checkListen(history)).not.toBe('')
  hit('acp-vol2',start==='receive'?'toggle':'up')
  expect(checkListen(history)).toContain('ACTIVE')
  read('rmp-vhf2Light','right-rmp','acp-vhf1','acp-vhf2')
  expect(checkListen(history)).toContain('ACTIVE')
  read('rmp')
  expect(checkListen(history)).toContain('接收')
  read('acp-vol2')
  expect(checkListen(history)).toBe('')
  read('rmp-swap','rmp-swap','rmp','acp-vol2')
  expect(checkListen(history)).toContain('发话')
  read('acp-vhf1')
  expect(checkListen(history)).toBe('')
})

test.each(['receive','volume'] as const)('起点 %s 直接调好也有试音，求助应指出缺初查而非继续复读',start=>{
  const {history,hit,read,hint}=practice(start)
  expect(listenReadings(hit('acp-vol2',start==='receive'?'toggle':'up').state).sample).toBe(true)
  expect(hint()).toContain('本段再来')
  read('rmp','rmp-stby','acp-vol2','acp-vhf1')
  expect(checkListen(history)).toContain('初查')
  expect(hint()).toBe(checkListen(history))
})

test.each(['receive','volume'] as const)('起点 %s 求助按实际点读提示，初查后才指引调整，复读不限定顺序',start=>{
  const {history,hit,read,hint}=practice(start)
  expect(hint()).toBe('点读左 RMP 的 ACTIVE 和 STBY/CRS。')
  read('acp-vol2','rmp-stby','right-rmp')
  expect(hint()).toBe('点读左 RMP 的 ACTIVE。')
  read('rmp')
  expect(hint()).toBe('先选「点读」，再点左 ACP 上 VHF 2 发射键正下方的旋钮。')
  read('acp-vol2')
  expect(hint()).toBe(start==='receive'?'选择「切换接收」，再点左 ACP 的 VHF 2 接收旋钮。':'接收已开，只需调高机内音量。')
  hit('acp-vol2',start==='receive'?'toggle':'up')
  expect(hint()).toBe('先选「点读」，复读 ACTIVE、VHF 2 接收和音量、VHF 1 发话。点读左 ACP 上排的 VHF 1 发射键。')
  expect(checkListen(history)).toBe('调整后未复读 · ACTIVE、VHF 2 接收和音量、VHF 1 发话')
  read('acp-vhf1','rmp')
  expect(hint()).toBe('先选「点读」，复读 VHF 2 接收和音量。')
  read('acp-vol2')
  expect(hint()).toBe('复读完成，点「核对本段」。')
  expect(checkListen(history)).toBe('')
  read('rmp-swap')
  expect(hint()).toContain('恢复到 ACTIVE')
  read('rmp-swap','acp-vol2')
  expect(hint()).toBe('复读 ACTIVE、VHF 1 发话。点读左 ACP 上排的 VHF 1 发射键。')
})

test.each(['receive','volume'] as const)('起点 %s 改成另一种无声状态不能算初查，还原后可重读',start=>{
  const {history,hit,read,hint}=practice(start)
  if(start==='volume') hit('acp-vol2','toggle')
  hit('acp-vol2','up')
  read('rmp','rmp-stby','acp-vol2')
  expect(hint()).toContain('本段再来')
  hit('acp-vol2','toggle')
  read('rmp','acp-vol2','acp-vhf1')
  expect(checkListen(history)).toContain('初查')
  if(start==='receive') hit('acp-vol2','toggle')
  hit('acp-vol2','down')
  expect(hint()).toBe('点读左 RMP 的 ACTIVE 和 STBY/CRS。')
  read('rmp','rmp-stby','acp-vol2')
  hit('acp-vol2',start==='receive'?'toggle':'up')
  read('rmp','acp-vol2','acp-vhf1')
  expect(checkListen(history)).toBe('')
})
