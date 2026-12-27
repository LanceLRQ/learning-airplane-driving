import { expect, test } from 'vitest'
import { avionicsAction, avionicsKey, avionicsLamps, avionicsLocation, avionicsMotion, avionicsNodes, avionicsWindows, radioReception } from './avionicsPanel'
import { cduDisplay, initialAvionics, operateAvionics } from './avionics'
import { pickPart } from './cockpit'
import { findControls } from './index'

test('机长各键帽、灯窗和选机拨杆有一一对应实体，副驾驶侧与相邻键不串台',()=>{
  expect(new Set(avionicsNodes).size).toBe(avionicsNodes.length)
  for(const id of avionicsNodes) {
    expect(avionicsAction(id),id).toBe(id)
    expect(pickPart(id).item,id).toBeTruthy()
  }
  for(const [name,id] of [
    ['cdu-ALegend','cdu-A'],['execLegend','exec'],['exec-light','exec-light'],['lsk-6lLegend','lsk-6l'],
    ['audio-1Lamp','audio-1'],['rtp-on-1','rtp-on-1'],['xpdr-modeLine','xpdr-mode'],['xpdr-selectCap','xpdr-select']
  ]) expect(avionicsAction(name)).toBe(id)
  for(const name of ['right-cdu','right-exec','right-rtp-1','right-mic-0','right-cdu-ALegend','xpdr-8','xpdr-9','gpu','advance','cdu-hold','cdu-frame','nav-1']) {
    expect(avionicsAction(name)).toBeUndefined()
  }
})

test('物理键盘大写、数字、退格与行选和实体同名，保留变焦、准星、回正与系统快捷键',()=>{
  const key=(value:string,atc=false,shiftKey=false,code='')=>avionicsKey({key:value,shiftKey,code},atc)
  expect(key('b')).toBe('cdu-B')
  expect(key('8')).toBe('cdu-8')
  expect(key('Backspace')).toBe('cdu-clr')
  expect(key('!',false,true,'Digit1')).toBe('lsk-1l')
  expect(key('^',false,true,'Digit6')).toBe('lsk-6l')
  expect(key('0',true)).toBe('xpdr-0')
  expect(key('8',true)).toBeUndefined()
  expect(key('Backspace',true)).toBe('xpdr-clr')
  for(const k of ['+','-','Home','Enter','[',']','Tab','ArrowUp']) expect(key(k)).toBeUndefined()
})

test('选台灯、收听灯、音量、执行灯与指针随状态变化，错误频率、静音和掉电不接收样本',()=>{
  let s=initialAvionics('radio-C')
  expect(avionicsLamps(s)).toMatchObject({'rtp-on-0':true,'rtp-on-1':false,'audio-1Lamp':true,'mic-on-0':true})
  expect(radioReception(s)).toBeUndefined()
  for(const id of ['rtp-1','rtp-fine','rtp-coarse','rtp-swap','xpdr-select','xpdr-mode'] as const) s=operateAvionics(s,id)
  expect(avionicsMotion(s)).toMatchObject({'rtp-fine':1,'rtp-coarse':1,'xpdr-select':1,'xpdr-mode':1})
  expect(radioReception(s)?.caption).toContain('124.250')
  expect(avionicsLamps(s)).toMatchObject({'rtp-on-1':true,'rtp-on-0':false})
  expect(radioReception(operateAvionics(s,'audio-1'))).toBeUndefined()
  for(const id of ['cdu-legs','cdu-N','cdu-E','cdu-R','cdu-O','cdu-T','lsk-2l'] as const) s=operateAvionics(s,id)
  expect(avionicsLamps(s)['exec-light']).toBe(true)
  s=operateAvionics(s,'grd-off')
  expect(Object.values(avionicsLamps(s)).some(Boolean)).toBe(false)
  expect(radioReception(s)).toBeUndefined()
})

test('机上点查、平板和原站栏目覆盖已开放的航电实物、术语与同名键',()=>{
  for(const [term,id] of [
    ['c d u','cdu'],['航段','legs'],['暂 存 行','scratchpad'],['l s k','lsk'],['生效','exec'],
    ['撤销','erase'],['vhf 2','rtp'],['接收音量','acp'],['调谐','rtp'],['应答机','xpdr'],
    ['四位码','xpdr'],['机长内屏','nd'],['航路页','rte']
  ]) {
    const c=findControls(term).find(item=>item.id===id)
    expect.soft(c?.avionics,term).toBeTruthy()
    expect.soft(c?.sources.length,term).toBeGreaterThan(0)
  }
  expect(findControls('IDENT').map(c=>c.id)).toEqual(expect.arrayContaining(['ident','xpdr']))
})

test('CDU 可见行的 ACT 与 MOD 及页码、ERASE 提示和暂存行同时切换，机长内屏保持有效点',()=>{
  let s=initialAvionics('B')
  for(const id of ['cdu-rte','cdu-next'] as const) s=operateAvionics(s,id)
  expect(cduDisplay(s)).toMatchObject({title:'ACT RTE 1',page:'2/2',erase:false,route:['VOTEL','NEROT','VESIK']})
  for(const id of ['cdu-legs','cdu-L','cdu-U','cdu-M','cdu-A','cdu-B'] as const) s=operateAvionics(s,id)
  expect(cduDisplay(s)).toMatchObject({title:'ACT RTE 1 LEGS',entry:'LUMAB',erase:false})
  s=operateAvionics(s,'lsk-1l')
  expect(cduDisplay(s)).toMatchObject({title:'MOD RTE 1 LEGS',entry:'',erase:true,route:['LUMAB','NEROT','VESIK']})
  expect(s.active).toEqual(['VOTEL','NEROT','VESIK'])
  expect(cduDisplay(operateAvionics(s,'cdu-rte'))).toMatchObject({title:'MOD RTE 1',erase:false})
})

test('两部调谐板显示各自所选电台，选到同一台时读数一致，自检时数字不显示',()=>{
  let s=initialAvionics('radio-A')
  expect(avionicsWindows(s,false)).toEqual({'rtp-active':'118.100','rtp-standby':'119.450',xpdr:'2000'})
  expect(avionicsWindows(s,true)).toMatchObject({'rtp-active':'121.900','rtp-standby':'124.250'})
  s=operateAvionics(s,'rtp-1')
  expect(avionicsWindows(s,false)).toEqual(avionicsWindows(s,true))
  s=operateAvionics(s,'rtp-swap')
  expect(avionicsWindows(s,true)).toMatchObject({'rtp-active':'124.250'})
  s=operateAvionics(operateAvionics(s,'grd-off'),'grd-pwr')
  expect(avionicsWindows(s,false)).toEqual({'rtp-active':'','rtp-standby':'',xpdr:''})
})

test('ATC 档位印字可单独查阅，点 1 / 2 铭牌不输入代码，点 ALT OFF 不旋转',()=>{
  for(const [node,label] of [
    ['xpdr-select-1Label','ATC · 1'],['xpdr-select-2Label','ATC · 2'],
    ['xpdr-mode-altLabel','ALT OFF'],['xpdr-mode-offLabel','ALT OFF']
  ]) {
    expect(pickPart(node)).toMatchObject({id:'xpdr',label})
    expect(avionicsAction(node)).toBeUndefined()
  }
})

test('速查询词定位名义对象，区分 CDU 与 ATC 的 IDENT，监听与发话、当前与待用窗',()=>{
  for(const [id,term,node] of [
    ['ident','IDENT','cdu'],['xpdr','IDENT','xpdr-ident'],['xpdr','ALTOFF','xpdr-mode'],
    ['xpdr','ATC1','xpdr-select'],['rtp','STANDBY','rtp-standby'],['rtp','VHF2','rtp-1'],
    ['acp','监听','audio-1'],['acp','MIC','mic-0'],['erase','ERASE','lsk-6l'],['scratchpad','DEL','cdu-del'],
    ['legs','NEXTPAGE','cdu-next'],['legs','PREVPAGE','cdu-prev']
  ]) expect(avionicsLocation(id,term)?.node,term).toBe(node)
})
