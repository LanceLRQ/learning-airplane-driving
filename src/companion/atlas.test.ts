import { expect, test } from 'vitest'
import { searchAtlas } from './atlas'
import { details, devices } from '../devices'
import { figures } from './figures'
import { devicePractice } from '../courseRoutes'

test('图鉴保留 34 组和原 60 个细项，补充盘上控件与 21 个断路器，图号、名称、铭牌和别名可用',()=>{
  const all=searchAtlas('  ')
  expect(devices).toHaveLength(34)
  expect(details).toHaveLength(115)
  for (const name of ['右屏飞行程序','右屏激活航段','右屏飞行计划','右屏直飞','右屏飞行管理旋钮','右屏确认','右屏清除','右屏页面菜单','右屏机场栏','右屏频率栏','地图细节','地图量程','发动机菜单','发动机系统页','滑油温度','排气温度','左油箱油量','右油箱油量','发动机工时','累计已用油量','计算剩余油量']) {
    const entry=searchAtlas(name)[0]
    expect(entry.device.view).toBe('mfd')
    expect(entry.spot).toBeTruthy()
    expect(entry.feedback).toBeTruthy()
  }
  expect(details.slice(59,62).map(d=>d.mark)).toEqual(['M BATT S · AMPS','AP DISC','TRIM'])
  expect(new Set(all.map(e=>e.device.name)).size).toBe(all.length)
  expect(all.map(entry=>entry.device)).toEqual([...devices,...details])
  for (const {device,position,purpose,feedback} of all) {
    for (const query of [device.no,device.name,device.mark,...(device.aliases?.split(' ') ?? [])])
      expect(searchAtlas(query).some(entry=>entry.device===device),query).toBe(true)
    expect(position,device.name).toBeTruthy()
    expect(purpose,device.name).toBeTruthy()
    expect(position+purpose+feedback,device.name).not.toMatch(/Shift|单击|拖动|网页/)
  }
  expect(searchAtlas('05').every(entry=>entry.device.no==='05')).toBe(true)
  expect(searchAtlas(' pitot heat ')[0].device.name).toBe('空速管加温')
  expect(searchAtlas('不存在的设备')).toEqual([])
})

test('总卡和圆帽仅辨认，只有 AVN 2 关联原课的右屏供电',()=>{
  const [group,...caps]=searchAtlas('31')
  expect(group.feedback).toContain('未模拟跳闸或复位')
  expect(caps.filter(({device})=>devicePractice(device.name)).map(({device})=>device.entryId)).toEqual(['breaker-3-6'])
  const avn=caps.find(({device})=>device.mark==='AVN 2')!
  expect(avn.classroom).toBe('仅辨认')
  expect(avn.purpose).toMatch(/第 3 排左起第 6 位.*BUS 2.*右屏/)
  expect(devicePractice(avn.device.name)?.href).toBe('#/cockpit/practice/mfd-off')
})

test('脚蹬与脚刹能在同一张图按位置区分，驻车手柄在脚蹬上方',()=>{
  expect(searchAtlas('方向舵脚蹬')[0].spot).toBe('heel')
  expect(searchAtlas('左侧脚刹')[0].spot).toBe('toe')
  expect(searchAtlas('右侧脚刹')[0].spot).toBe('rightToe')
  const {heel,toe,rightToe,brake}=figures
  expect([heel,toe,rightToe].every(s=>s.file===brake.file)).toBe(true)
  expect(toe.box[0]).toBeLessThan(rightToe.box[0])
  expect(toe.box[1]).toBeLessThan(heel.box[1])
  expect(brake.box[1]).toBeLessThan(toe.box[1])
})

test('按起飞构型查图，襟翼指针和中央台配平轮分别定位',()=>{
  expect(searchAtlas('WING FLAPS')[0]).toMatchObject({spot:'flaps',feedback:expect.stringContaining('指针')})
  expect(searchAtlas('ELEV TRIM')[0]).toMatchObject({spot:'trim',position:expect.stringContaining('中央台')})
})

test('红色手柄、电瓶和油压优先列出需要区分的两项，图和读数对应',()=>{
  for (const query of ['红色那个','红把手','红色手柄','红钮']) {
    const [mix,valve]=searchAtlas(query)
    expect(mix).toMatchObject({device:{name:'混合比'},spot:'mix'})
    expect(valve).toMatchObject({device:{name:'燃油切断阀'},spot:'shutoff'})
  }
  expect(searchAtlas('电瓶').slice(0,2).map(e=>e.device.name)).toEqual(['主电池','备用电池'])
  const [oil,flow]=searchAtlas('油压')
  expect(oil).toMatchObject({device:{name:'滑油压力'},spot:'oil'})
  expect(flow).toMatchObject({device:{name:'燃油流量'},spot:'flow'})
  expect(oil.purpose).toContain('润滑')
  expect(flow.purpose).toContain('燃油')
})

test('按冷舱档位和黑油门查图，BOTH 同时列出选油器和点火钥匙',()=>{
  expect.soft(searchAtlas(' both ').map(e=>e.device.name)).toEqual(['选油器','点火钥匙'])
  expect.soft(searchAtlas('ARM')[0]?.device.name).toBe('备用电池')
  expect.soft(searchAtlas('黑油门')[0]?.device.name).toBe('油门')
})

test('冷舱步骤里大红柄的叫法都优先找到混合比',()=>{
  for (const query of ['大红柄','红色大手柄','混合比手柄','红色混合比手柄'])
    expect.soft(searchAtlas(query)[0],query).toMatchObject({device:{name:'混合比'},spot:'mix'})
})

test('按口语、开关组铭牌和图号找到对应设备，优先显示目标本身',()=>{
  for (const [query,name] of Object.entries({
    红色的那个:'混合比',大红杆:'混合比',小红钮:'燃油切断阀',断油手柄:'燃油切断阀',断油阀:'燃油切断阀',
    主电瓶:'主电池',备用电瓶:'备用电池',avionics:'航电电源',图1:'主电源',断路器:'断路器'
  })) expect(searchAtlas(query)[0]?.device.name,query).toBe(name)
})

test('启动要用的设备和读数有图、有观察依据，未装的选装件无定位和反馈',()=>{
  for (const [name,spot] of Object.entries({
    主电源:'battery',主电池:'battery',发电机:'battery',备用电池:'standby',测试指示灯:'standby',
    航电电源:'avionics',主飞行显示器:'pfd',多功能显示器:'two',点火钥匙:'key',停车刹车:'brake',
    油门:'throttle',混合比:'mix',燃油切断阀:'shutoff',选油器:'selector',电动燃油泵:'pump',
    发动机转速:'revs',燃油流量:'flow',滑油压力:'oil',母线电压:'power',电池电流:'power'
  })) {
    const entry=searchAtlas(name)[0]
    expect(entry.device.name).toBe(name)
    expect(entry.spot).toBe(spot)
    expect(figures[entry.spot!]).toBeDefined()
    expect(entry.feedback,name).toBeTruthy()
  }
  const option=searchAtlas('kr 87')[0]
  expect(option.device.view).toBeUndefined()
  expect(option.spot).toBeUndefined()
  expect(option.feedback).toBe('')
  expect(option.purpose).toContain('未安装')
})

test('CDI 和 CRS 的图框分别定位软键和旋钮',()=>{
  for (const mark of ['CDI','CRS']) {
    const entry=searchAtlas(mark)[0]
    expect(entry?.device.view).toBe('display')
    expect(figures[entry.spot!].mark).toBe(mark)
  }
})

test('按 NOSE UP 或 NOSE DN 铭牌能找到对应课堂控件和 FLC 单位',()=>{
  for (const [query,mark] of [['NOSE UP','NOSE +'],['NOSE DN','NOSE −']]) {
    const key=searchAtlas(query).find(x=>x.device.mark===mark)
    expect(key?.purpose).toContain('FLC')
    expect(key?.purpose).toContain('kt')
  }
})
