import { expect, test } from 'vitest'
import { initialAvionics, operateAvionics } from './avionics'
import { initialModes, operateModes } from './modes'
import { avionicsPath } from './avionicsPrinciple'

function detail(path:ReturnType<typeof avionicsPath>,id:string) {
  return path.nodes.find(n=>n.id===id)!.detail
}

test('只读机长 RTP 当前选台，待用、现用、音量和 VHF 1 发话分开判断',()=>{
  const one=initialAvionics('radio-A')
  const first=avionicsPath(one,'radio')
  expect(detail(first,'rtp-active')).toContain('118.100')
  expect(JSON.stringify(first)).not.toMatch(/121\.900|124\.250/)
  const two=operateAvionics(one,'rtp-1')
  const pending=avionicsPath(two,'radio')
  expect(detail(pending,'rtp-active')).toContain('121.900')
  expect(detail(pending,'rtp-standby')).toContain('124.250')
  const swapped=operateAvionics(two,'rtp-swap')
  const off=avionicsPath(swapped,'radio')
  expect(detail(off,'rtp-active')).toContain('124.250')
  expect(detail(off,'audio-1')).toContain('接收关闭')
  expect(detail(off,'mic-on-0')).toContain('亮')
  const on=operateAvionics(swapped,'audio-1')
  expect(avionicsPath(on,'radio').note).toContain('具备课堂试音条件')
  const silent=operateAvionics(operateAvionics(on,'audio-1','back'),'audio-1','back')
  expect(avionicsPath(silent,'radio').note).toContain('静音')
  expect(avionicsPath(operateAvionics(silent,'rtp-0'),'radio').note).not.toContain('124.250')
})

test('失电和自检时不能从航线、调谐器或音量变量补出显示',()=>{
  const dark=initialAvionics('A')
  const boot=operateAvionics(dark,'grd-pwr')
  for(const s of [dark,boot]) for(const topic of ['radio','route'] as const) {
    const path=avionicsPath(s,topic)
    expect(path.nodes.some(n=>n.readable)).toBe(false)
    expect(path.nodes.map(n=>n.detail).join(' ')).not.toMatch(/LUMAB|RINAX|118\.100|121\.900|音量 2/)
    expect(path.note).toContain(s===dark?'未受电':'自检')
  }
})

test('CDU 的 MOD 在执行前不改 ND。退回 IDENT 后不泄露待执行航点',()=>{
  let s=operateAvionics(initialAvionics('B'),'cdu-legs')
  for(const c of 'LUMAB') s=operateAvionics(s,`cdu-${c}`)
  const mod=operateAvionics(s,'lsk-1l')
  const path=avionicsPath(mod,'route')
  expect(detail(path,'cdu')).toMatch(/MOD.*LUMAB/)
  expect(detail(path,'nd')).toContain('VOTEL')
  expect(detail(path,'exec-light')).toContain('亮')
  expect(JSON.stringify(avionicsPath(operateAvionics(mod,'cdu-init'),'route'))).not.toContain('LUMAB')
  const done=avionicsPath(operateAvionics(mod,'exec'),'route')
  expect(detail(done,'nd')).toContain('LUMAB')
  expect(detail(done,'cdu')).toMatch(/ACT.*LUMAB/)
})

test('LNAV 灯亮不表示已截获，航向窗到 090° 也要等待实际航向和 FMA',()=>{
  const armed=operateModes(initialModes('nav'),'lnav')
  const missed=operateModes(armed,'advance')
  expect(detail(avionicsPath(missed,'nav'),'pfd')).toContain('HDG SEL / 预位 LNAV')
  const selected=operateModes(operateModes(missed,'heading'),'heading')
  const path=avionicsPath(selected,'nav')
  expect(detail(path,'heading')).toBe('090°')
  expect(detail(path,'pfd')).toContain('088°')
  expect(operateModes(operateModes(selected,'pause'),'advance').armed).toBe(true)
  expect(detail(avionicsPath(operateModes(selected,'advance'),'nav'),'pfd')).toContain('横向 LNAV')
  const fd=operateModes(selected,'ap-disc')
  expect(avionicsPath(operateModes(fd,'advance'),'nav').note).toContain('手飞')
  expect(avionicsPath(initialModes('manual'),'nav').note).toContain('无有效航段')
})

test('断开 AP 后指引与 A/T 仍可生效，两项断开分别看机长屏',()=>{
  const start=initialModes('ap')
  expect(detail(avionicsPath(start,'cmd'),'pfd')).toContain('AFDS CMD')
  const ap=operateModes(start,'ap-disc')
  const path=avionicsPath(ap,'cmd')
  expect(detail(path,'pfd')).toMatch(/A\/T MCP SPD.*AFDS FD.*有指引杆/)
  expect(detail(path,'reset-0')).toContain('闪亮')
  expect(detail(avionicsPath(operateModes(ap,'at-disc-1'),'cmd'),'pfd')).toContain('A/T —')
})
