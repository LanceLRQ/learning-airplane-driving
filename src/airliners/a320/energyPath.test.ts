import { expect, test } from 'vitest'
import { resolvePart } from './cockpit'
import { initialPower } from './power'
import { initialSystems, operateSystems, type Systems } from './systems'
import { initialEngines, operateEngines } from './engines'
import { energyPath, energyPoint, energyView, type EnergyTopic } from './energyPath'

function detail(state:Systems,topic:EnergyTopic,id:string) {
  return energyPath(state,topic).nodes.find(n=>n.id===id)!.detail
}

test('外电可用与实际来源分开，ELEC 以当页为准，失电和自检都没有交流来源读数',()=>{
  const p=initialPower('apu')
  expect(energyPath(p,'power').nodes).toEqual(expect.arrayContaining([
    expect.objectContaining({id:'external-read',detail:expect.stringContaining('AVAIL')}),
    expect.objectContaining({id:'ELEC',detail:expect.stringContaining('APU GEN')})
  ]))
  const ready=initialSystems('bleed')
  expect(detail(ready,'power','ELEC')).not.toContain('APU GEN')
  const elec=operateSystems(ready,'ecam-elec')
  expect(detail(elec,'power','ELEC')).toContain('APU GEN')
  const cold=initialSystems('cold')
  const boot=operateSystems(cold,'ext-pwr')
  for (const s of [cold,boot]) {
    expect(energyPoint(s,'sd')).toBeUndefined()
    expect(energyPoint(s,'ewd',{x:.75,y:.5})).toBeUndefined()
    expect(detail(s,'power','ELEC')).not.toMatch(/EXT PWR|APU GEN/)
  }
  expect(detail(boot,'power','ELEC')).toContain('SELF TEST')
  expect(detail(operateSystems(boot,'advance'),'power','ELEC')).toContain('EXT PWR')
})

test('选择外电也要逐侧读发电机，真实供电按本侧优先',()=>{
  const one=operateEngines(initialEngines('one'),'ecam-elec')
  expect(detail(one,'power','ELEC')).toContain('AC 1 · GEN 1')
  expect(detail(one,'power','ELEC')).toContain('AC 2 · APU GEN')
  const ext=operateEngines(operateEngines(one,'gpu'),'ext-pwr')
  expect(detail(ext,'power','ELEC')).toContain('AC 1 · GEN 1')
  expect(detail(ext,'power','ELEC')).toContain('AC 2 · EXT PWR')
})

test('缺气请求仍未转，供气恢复后仍需重试，右发列区分带转、点火、AVAIL 和稳定',()=>{
  let s=initialEngines('air')
  expect(detail(s,'start','BLEED')).toContain('--')
  expect(detail(s,'start','memo')).toContain('APU AVAIL')
  expect(energyPoint(s,'ewd',{x:.25,y:.5})).toBeUndefined()
  expect(energyPoint(s,'ewd',{x:.74,y:.5})).toBe('right')
  expect(energyPoint(s,'ewd',{x:.74,y:.84})).toBe('memo')
  s=operateEngines(s,'apu-bleed')
  expect(detail(s,'start','BLEED')).toContain('35 PSI')
  expect(detail(s,'start','memo')).toContain('APU BLEED')
  expect(detail(s,'start','right')).toContain('N2 0.0')
  s=operateEngines(operateEngines(s,'eng-2'),'eng-2')
  expect(detail(s,'start','right')).toMatch(/N2 12\.0.*FF 0/)
  s=operateEngines(s,'advance')
  expect(detail(s,'start','right')).toMatch(/N2 46\.0.*FF 190/)
  s=operateEngines(s,'advance')
  expect(detail(s,'start','right')).toContain('AVAIL')
  expect(energyPath(s,'start').note).not.toContain('已稳定')
  s=operateEngines(s,'advance')
  expect(detail(s,'start','right')).toMatch(/N2 68\.3.*FF 320/)
  expect(energyPath(s,'start').note).toContain('已稳定')
  expect(energyPoint(initialSystems('bleed'),'ewd',{x:.74,y:.5})).toBeUndefined()
})

test('翼泵、电泵和黄色液压独立，换页后只读当前页面，断电后隐藏所有压力和油量',()=>{
  const pumps=initialSystems('pumps')
  expect(detail(pumps,'pumps','FUEL')).toContain('R 2')
  expect(detail(pumps,'pumps','HYD')).not.toContain('PSI')
  expect(energyPoint(pumps,'sd')).toBe('FUEL')
  const hyd=operateSystems(pumps,'ecam-hyd')
  expect(detail(hyd,'pumps','HYD')).toContain('0 PSI')
  expect(detail(hyd,'pumps','FUEL')).not.toContain('R 2')
  const on=operateSystems(hyd,'elec-pump-yellow')
  expect(detail(on,'pumps','HYD')).toContain('3000 PSI')
  expect(energyPoint(on,'sd')).toBe('HYD')
  const off=operateSystems(on,'ext-pwr')
  expect(energyPath(off,'pumps').nodes.map(n=>n.detail).join(' ')).not.toMatch(/PSI|6200|R 2/)
  const eng=operateEngines(initialEngines('after'),'ecam-hyd')
  expect(detail(eng,'pumps','HYD')).toContain('ENG 2')
  const bleed=operateEngines(eng,'ecam-bleed')
  expect(detail(bleed,'start','BLEED')).toContain('35 PSI')
  expect(detail(operateEngines(bleed,'apu-bleed'),'start','BLEED')).toContain('39 PSI')
})

test('顶板仅读灯窗，不把按键动作当作点读，发动机可见时也不从隐藏页推断来源',()=>{
  const s=initialEngines('air')
  expect(energyPoint(s,'apu-start')).toBeUndefined()
  expect(energyPoint(s,'apu-startAvail')).toBe('apu-start')
  expect(energyPoint(s,'apu-bleedOn')).toBeUndefined()
  const air=operateEngines(s,'apu-bleed')
  expect(energyPoint(air,'apu-bleed')).toBeUndefined()
  expect(energyPoint(air,'apu-bleedOn')).toBe('apu-bleed')
  expect(detail(air,'start','ELEC')).not.toContain('APU GEN')
})

test('各起点的图节点均能落到原座舱实物，三处上屏读点分开瞄准',()=>{
  for(const s of [initialPower('apu'),initialSystems('pumps'),initialEngines('air')]) {
    for(const topic of ['power','start','pumps'] as const) {
      for(const node of energyPath(s,topic).nodes) {
        const view=energyView(node.target)
        expect(resolvePart(view.node!)?.node).toBe(view.node)
        if(view.node==='ewd') {
          const [x,y]=view.offset!
          expect(energyPoint(s,'ewd',{x:.5+x/.178,y:.5-y/.178})).toBe(node.id)
        }
      }
    }
  }
})
