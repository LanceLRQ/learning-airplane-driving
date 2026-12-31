import { expect, test, vi } from 'vitest'
import { controls, findControls } from './index'
import { locatePart, movement, operations, rest, resolvePart } from './cockpit'

test('完整座舱按铭牌与索引定位，找不到时不能默默跳回左屏',()=>{
  expect(locatePart('MCDU')?.zone).toBe('pedestal')
  expect(locatePart('apu-bleed')?.zone).toBe('overhead')
  expect(locatePart('unknown')).toBeUndefined()
})

test('前方遮挡优先，护盖、按键、头部红钮与握把可以区分',()=>{
  expect(resolvePart('idg-1Guard')?.node).toBe('idg-1Guard')
  expect(resolvePart('idg-1')?.node).toBe('idg-1')
  expect(resolvePart('sidestick')?.node).toBe('sidestick')
  expect(resolvePart('ap-disc')?.node).toBe('ap-disc')
  expect(resolvePart('mcdu-initLegend')?.node).toBe('mcdu-init')
  expect(resolvePart('mcdu')?.node).toBe('mcdu')
  expect(resolvePart('GlarePad')).toBeUndefined()
})

test('旋转、推拉和打开保护盖分开演示，不让盖下件穿透，重置恢复原位',()=>{
  const rotated=movement(rest,'hdg','right')
  expect(rotated.angle).not.toBe(0)
  expect(movement(rotated,'hdg','push').angle).toBe(rotated.angle)
  expect(movement(rest,'hdg','pull').offset).toBeGreaterThan(0)
  expect(movement(rest,'hdg','push').offset).toBeLessThan(0)
  expect(movement(rest,'idg-1','press')).toEqual(rest)
  const open=movement(rest,'idg-1Guard','open')
  expect(movement(open,'idg-1','press').offset).toBeLessThan(0)
  expect(movement(open,'idg-1Guard','close').open).toBeUndefined()
  expect(movement(rest,'pedals','pull')).toEqual(rest)
})

test('同名按键各回到所属面板，游戏 EFB 不强行映射到座舱',()=>{
  expect(resolvePart('mcdu-clrLegend')?.id).toBe('mcdu-clr')
  expect(resolvePart('ecam-clr-upper')?.id).toBe('ecam')
  expect(resolvePart('xpdr-clr')?.id).toBe('xpdr')
  expect(resolvePart('right-4-1')?.id).toBe('ventilation')
  expect(resolvePart('right-pfd')?.id).toBe('fo')
  expect(locatePart('checklists')).toBeUndefined()
  expect(movement(rest,'idg-1Label','press')).toEqual(rest)
  expect(movement(rest,'thrust-1','push')).toEqual(rest)
})

test('启动选择、应答机、俯仰配平和停车制动都能独立选择',()=>{
  expect(resolvePart('eng-modeLine')?.id).toBe('eng-mode')
  expect(resolvePart('xpdr-1')?.id).toBe('xpdr')
  expect(resolvePart('trim-lStripe')?.id).toBe('trim')
  expect(movement(rest,'park-brk','right').angle).not.toBe(0)
  expect(movement(rest,'apu-bleedLabel','press')).toEqual(rest)
})

test('识别画面只在固定通电情景显示，上电课保持自检和 SD 原证据',async()=>{
  const { displayPage }=await import('./instruments')
  expect(displayPage('pfd',false)).toBe('test')
  expect(displayPage('sd',false)).toBe('sd')
  expect(displayPage('right-pfd',true)).toBe('pfd')
  expect(displayPage('mcdu',false)).toBeUndefined()
  expect(displayPage('mcdu',true)).toBe('mcdu')
  expect(displayPage('right-rmp-stby',true)).toBe('rmp-stby')
  expect(displayPage('fcu',true)).toBe('fcu')
})

test('定位采用可见部件，避开开关铰链、踏板间隙和推力盘轴心',()=>{
  expect(locatePart('idg')?.view.node).toBe('idg-1')
  expect(locatePart('ram-air')?.view.node).toBe('ram-air')
  expect(locatePart('pedals')?.view.offset?.[0]).toBeLessThan(0)
  expect(locatePart('thrust')?.view.offset?.[2]).toBeGreaterThan(.2)
  expect(locatePart('fma')?.view.offset?.[1]).toBeGreaterThan(.06)
})

test('滑轨从前端起，自动动作先后拉再复位，带手柄的开关按当前位置往返',()=>{
  for (const node of ['flaps','speed-brake']) {
    expect(operations(node,rest)[0]).toBe('retard')
    expect(operations(node,movement(rest,node,'retard'))[0]).toBe('advance')
  }
  expect(operations('eng-1',movement(rest,'eng-1','advance'))[0]).toBe('retard')
  expect(operations('park-brk',movement(rest,'park-brk','right'))[0]).toBe('left')
})

test('近看沿用所点的实际侧别和部件，不能用左台眼点透过中控台瞄准右台',()=>{
  expect(resolvePart('right-mcdu-initLegend')?.view.eye[0]).toBeGreaterThan(0)
  expect(resolvePart('right-mcdu-initLegend')?.view.node).toBe('right-mcdu-init')
  expect(resolvePart('right-sidestickHead')?.view.eye[0]).toBeGreaterThan(0)
  expect(resolvePart('right-4-1')?.view.eye).toEqual(locatePart('ventilation')?.view.eye)
  expect(resolvePart('idg-2Guard')?.view.node).toBe('idg-2')
  expect(resolvePart('ap-disc')?.view.offset).toBeUndefined()
  expect(resolvePart('disc-1')?.view.offset).toBeUndefined()
})

test('旋钮外圈和推力杆右侧断开键分别避开内圈与手柄遮挡',()=>{
  expect(resolvePart('rmp-outer')?.view.offset?.[1]).toBeLessThan(-.009)
  expect(resolvePart('right-rmp-outer')?.view.offset?.[1]).toBeLessThan(-.009)
  expect(resolvePart('disc-2')?.view.eye[0]).toBeGreaterThan(0)
  expect(resolvePart('right-brightness-nd')?.view.eye[0]).toBeGreaterThan(0)
  expect(resolvePart('right-pedals')?.view.eye[0]).toBeGreaterThan(0)
  expect(resolvePart('ElecLegend')?.view.node).toBe('ElecPlate')
})

test('同一面板回读具体键位和旋钮内外圈',()=>{
  expect(resolvePart('rmp-stby')?.label).toBe('RMP · STBY/CRS')
  expect(resolvePart('rmp-outer')?.label).toBe('RMP · 外圈')
  expect(resolvePart('rmp-inner')?.label).toBe('RMP · 内圈')
  expect(resolvePart('ecam-apuLegend')?.label).toBe('ECAM · APU')
  expect(resolvePart('xpdr-clr')?.label).toBe('ATC / XPDR · CLR')
  expect(resolvePart('acp-vhf2')?.label).toBe('ACP · VHF2')
})

test('左右反推片只供辨认，不能代替下方主推力手柄',()=>{
  for(const id of ['thrust-1','thrust-2']){
    const lever=movement(rest,id,'advance')
    expect(lever.node).toBe(id)
    const plate=id+'Reverser'
    expect(resolvePart(plate)?.id).toBe('thrust')
    expect(resolvePart(plate)?.node).toBe(plate)
    expect(operations(plate,rest)).toEqual([])
    expect(movement(rest,plate,'advance')).toBe(rest)
    expect(movement(lever,plate,'retard')).toBe(lever)
  }
})

test('两侧 GEN 的 FAULT 灯窗随各自的键帽按下，固定铭牌不能代按',()=>{
  for(const id of ['gen-1','gen-2']){
    expect(resolvePart(id+'Fault')?.node).toBe(id)
    expect(movement(rest,id+'Fault','press')).toEqual(movement(rest,id,'press'))
    expect(movement(rest,id+'Label','press')).toBe(rest)
  }
})

test('副驾驶同类件保留所属设备，右侧指示窗以外的部件不串到 FO ND / PFD',()=>{
  for(const [node,id] of [['pedals','pedals'],['efis','efis'],['efis-2','efis'],['baro','baro'],['qnh','baro'],
    ['fd','fd'],['ls','approach'],['warn','warning'],['brightness-pfd','brightness'],['sidestick','sidestick'],
    ['efb','efb'],['rmp','rmp'],['acp-vhf1','acp'],['mcdu-init','init'],['tiller','tiller']]){
    const name='right-'+node
    const part=resolvePart(name)!
    expect(part.item.mirrorOf).toBe(id)
    expect(part.id).toBe('right-'+id)
    expect(part.item.position).toContain('副驾驶')
    expect(part.item.position).not.toMatch(/机长|左窗下|左 MCDU/)
    expect(part.view.node).toBe(name)
    expect(part.view.eye[0]).toBeGreaterThan(0)
    expect(operations(name,rest)).toEqual([])
  }
  expect(resolvePart('right-nd')?.id).toBe('fo')
  expect(resolvePart('right-pfd')?.id).toBe('fo')
  expect(resolvePart('right-4-1')?.item.position).not.toContain('副驾驶')
  expect(resolvePart('sidestick')?.item.position).toContain('机长左手')
})

test('停机时两块速度带指针不对准飞行速度，导航显示为零地速和 ARC',async({onTestFinished})=>{
  const { display }=await import('./instruments')
  const state={bat1:true,bat2:true,externalAvailable:true,externalInUse:true,apu:false}
  const labels:[string,number,number][]=[]
  const draw=()=>{}
  const context={beginPath:draw,stroke:draw,save:draw,restore:draw,clip:draw,moveTo:draw,lineTo:draw,fillRect:draw,arc:draw,
    fillText:(value:string,x:number,y:number)=>labels.push([value,x,y])}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
  onTestFinished(()=>{vi.unstubAllGlobals()})
  for(const page of ['pfd','isis']){
    labels.length=0
    display(page,state).dispose()
    const speed=labels.filter(([,x])=>x<100)
    expect(speed.some(([v,,y])=>v==='---' && Math.abs(y-398)<16)).toBe(true)
    expect(speed.every(([v,,y])=>!Number(v) || y<380)).toBe(true)
  }
  labels.length=0
  display('nd',state).dispose()
  expect(labels.map(([text])=>text)).toContain('GS  0    TAS ---')
  expect(labels.map(([text])=>text)).toContain('ARC')
})

test('查找 FO 设备名称时双屏、面板、踏板和亮度各归其类',()=>{
  for(const [query,id] of [['FO ND','fo'],['FO PFD','fo'],['FO EFIS','right-efis'],['FO 脚托','right-pedals'],['FO 照明','right-brightness']]){
    expect(locatePart(query)?.id).toBe(id)
  }
})

test('左右查词、实物、分享地址指向同一张卡，旧地址保留原位置',()=>{
  for(const [query,node] of [
    ['FO 照明','right-brightness-pfd'],['副驾驶屏幕亮度','right-brightness-pfd'],['右侧亮度','right-brightness-pfd'],
    ['FO 脚托','right-pedals'],['副驾驶脚托','right-pedals'],['FO PEDALS','right-pedals'],['右侧踏板','right-pedals'],
    ['FO EFIS','right-efis'],['副驾电子飞行仪表控制板','right-efis'],
    ['右侧平板','right-efb'],['FO EFB','right-efb'],['副驾驶侧杆','right-sidestick'],
    ['FO SIDE STICK PRIORITY','right-priority'],['FO PRIORITY','right-priority'],['右侧扬声器','right-brightness-loudspkr'],
    ['机长侧杆','sidestick'],['左侧平板','efb'],['侧杆优先权','priority'],['LOUD SPKR','brightness-loudspkr']
  ]){
    const item=findControls(query)[0]
    expect(locatePart(query)?.view.node,query).toBe(node)
    expect(resolvePart(node)?.item).toBe(item)
    expect(locatePart(item.id)?.view.node).toBe(node)
  }
  expect(locatePart('efb')?.view.node).toBe('efb')
  expect(locatePart('efis')?.view.node).toBe('efis')
  expect(locatePart('brightness')?.view.node).toBe('brightness-pfd')
  expect(new Set(controls.map(c=>c.label+' · '+c.name)).size).toBe(controls.length)
  for(const item of controls.filter(c=>c.mirrorOf)){
    const view=locatePart(item.id)!.view
    expect(view.eye[0],item.id).toBeGreaterThan(0)
    expect(resolvePart(view.node!)?.item,item.id).toBe(item)
    expect(findControls(item.name)[0]).toBe(item)
    expect(findControls('副驾驶侧')).toContain(item)
  }
})

test('侧杆优先权窗、扬声器音量和相邻的告警键、调光旋钮分别读回',()=>{
  for(const side of ['','right-']){
    for(const [node,label] of [['priority','SIDE STICK PRIORITY'],['brightness-loudspkrLine','LOUD SPKR'],
      ['warn','MASTER WARN / MASTER CAUT'],['brightness-nd','PFD / ND BRT']]){
      const item=resolvePart(side+node)!.item
      expect(item.label).toBe(label)
      expect(item.scope).toBe('仅辨认')
      expect(operations(side+node,rest)).toEqual([])
    }
  }
})

test('各课堂从三处只读面打开对应速查，认识座舱也不会按下相邻电源键',()=>{
  for(const [name,id] of [['external-read','ext-pwr'],['voltage-1','bat-1'],['voltage-2','bat-2']]) {
    expect(resolvePart(name)).toMatchObject({id,node:name,view:{node:name}})
    expect(operations(name,rest)).toEqual([])
    expect(movement(rest,name,'press')).toBe(rest)
  }
})

test('顶板亮灯按实际字样只读，和按键、固定铭牌分开',()=>{
  for(const [node,light] of [['ext-pwr','Avail'],['ext-pwr','On'],['bat-1','Off'],['bat-2','Off'],
    ['apu-master','On'],['apu-start','On'],['apu-start','Avail'],['apu-bleed','On'],['apu-gen','Off']]) {
    const name=node+light
    const part=resolvePart(name)!
    expect(part.id).toBe(node)
    expect(part.lamp).toBe(part.label+' · '+light.toUpperCase())
    expect(operations(name,rest)).toEqual([])
    expect(resolvePart(node)?.lamp).toBeUndefined()
    if(node.startsWith('apu-')) {
      expect(operations(node+'Label',rest)).toEqual([])
      expect(operations(node,rest)).toEqual(['press'])
    }
  }
})

test('左 ACP 按加听或接收旋钮定位到第二台接收件，泛查仍指面板代表键',()=>{
  for(const term of ['接收旋钮','加听']) {
    expect(locatePart('acp',term)?.view.node).toBe('acp-vol2')
    expect(locatePart('right-acp',term)?.view.node).toBe('right-acp-vol2')
  }
  expect(locatePart('机长接收旋钮')?.view.node).toBe('acp-vol2')
  expect(locatePart('副驾驶接收旋钮')?.view.node).toBe('right-acp-vol2')
  expect(locatePart('acp')?.view.node).toBe('acp-vhf1')
})
