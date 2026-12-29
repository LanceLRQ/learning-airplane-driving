import { expect, test } from 'vitest'
import { searchAtlas } from './companion/atlas'
import { findDevices } from './devices'

test('C172 座舱和图鉴按外观、用途、现象、图号及英文铭牌定位相同条目',()=>{
  for(const [query,names] of Object.entries({
    红色手柄:['混合比','燃油切断阀'],红色的那个:['混合比','燃油切断阀'],白色旋柄:['选油器'],黑油门:['油门'],
    发电机:['发电机'],右屏不亮:['航电汇流条 2','多功能显示器'],黑屏:['主飞行显示器','多功能显示器'],
    带转:['点火钥匙','发动机转速'],放电:['电池电流'],调富:['混合比'],预注:['电动燃油泵','混合比'],
    图1:['主电源'],'  fuel shutoff ':['燃油切断阀']
  })) {
    const matches=findDevices(query)
    expect(matches.slice(0,names.length).map(d=>d.name),query).toEqual(names)
    expect(searchAtlas(query).map(e=>e.device),query).toEqual(matches)
    expect(new Set(matches).size).toBe(matches.length)
  }
  expect(searchAtlas('右屏不亮','有限演示').map(e=>e.device.name)).toContain('航电汇流条 2')
  expect(findDevices('外电')).toEqual([])
})
