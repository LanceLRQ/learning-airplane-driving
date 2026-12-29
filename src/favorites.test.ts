import { expect, test } from 'vitest'
import { exportBackup, previewBackup, restoreBackup } from './backup'
import { controls as airbus } from './airliners/a320'
import { controls as boeing } from './airliners/737'
import { deviceId, findDevices } from './devices'
import { favoriteKey, readFavorites, toggleFavorite } from './favorites'

function store() {
  const data=new Map<string,string>()
  return {
    get length(){return data.size},
    getItem:(key:string)=>data.get(key)??null,
    setItem:(key:string,value:string)=>{data.set(key,value)},
    removeItem:(key:string)=>{data.delete(key)},
    key:(i:number)=>[...data.keys()][i]??null
  }
}

test('三机 374 项均有独立收藏身份，主电源、屏框同铭牌、左右座与镜像可分开',async()=>{
  const source=store(),target=store()
  const catalog={
    c172:findDevices('').map(deviceId),a320:airbus.map(c=>c.id),'737':boeing.map(c=>c.id)
  }
  expect(Object.values(catalog).flat()).toHaveLength(374)
  for(const aircraft of ['c172','a320','737'] as const) {
    const ids=catalog[aircraft]
    expect(ids).not.toContain('')
    expect(new Set(ids).size).toBe(ids.length)
    source.setItem(favoriteKey(aircraft),JSON.stringify(ids))
  }
  const copy=await previewBackup(await exportBackup(source),target)
  expect(copy.groups.map(([label])=>label)).toEqual(expect.arrayContaining(['C172 收藏','A320neo 收藏','737 MAX 8 收藏']))
  expect(target.length).toBe(0)
  restoreBackup(copy,target)
  for(const aircraft of ['c172','a320','737'] as const)
    expect([...readFavorites(aircraft,target)]).toEqual(catalog[aircraft])
})

test('C172 重点卡片的收藏身份与图号、控件或读点一致，切换机位不重建身份',()=>{
  const ids={
    防撞信标灯:'Beacon',预选航向:'Heading',发动机转速:'rpm',备用空速表:'06',主电池:'Bat',发电机:'Alt',备用电池:'02',
    '航电汇流条 2':'Bus2',选油器:'22',燃油切断阀:'21',混合比:'19',油门:'26',电动燃油泵:'FuelPump',点火钥匙:'33',
    滑油压力:'oil-pressure',电池电流:'amps'
  }
  for(const [name,id] of Object.entries(ids)){
    const device=findDevices('').find(d=>d.name===name)!
    expect(deviceId({...device,view:'home',node:'Screen'}),name).toBe(id)
  }
  expect(deviceId({no:'05',name:'返回',mark:'Back',note:'临时软键'})).toBe('')
})

test('同名客机条目按机型收藏与取消，恢复旧备份保留收藏，恢复收藏保留原成绩',async()=>{
  const target=store()
  const history='learning-airplane-driving:locate-training:737'
  target.setItem(history,'[{"aircraft":"737","target":"meters","level":"independent","correct":true,"at":3}]')
  const legacy=await exportBackup(target)
  expect(toggleFavorite('a320','pfd',target)).toBe(true)
  expect(toggleFavorite('737','pfd',target)).toBe(true)
  expect(toggleFavorite('737','pfd',target)).toBe(true)
  restoreBackup(await previewBackup(legacy,target),target)
  expect([...readFavorites('a320',target)]).toEqual(['pfd'])
  expect(readFavorites('737',target).size).toBe(0)
  const update=store()
  toggleFavorite('737','bat',update)
  restoreBackup(await previewBackup(await exportBackup(update),target),target)
  expect([...readFavorites('737',target)]).toEqual(['bat'])
  expect(target.getItem(history)).toBe(JSON.parse(legacy).entries[0][1])
})

test('拒绝读取、拒绝写入或本机坏档都不覆盖原收藏',()=>{
  const target=store()
  const denied=():never=>{throw Error('拒绝访问')}
  toggleFavorite('a320','pfd',target)
  expect(toggleFavorite('a320','pfd',{...target,setItem:denied})).toBe(false)
  expect(toggleFavorite('a320','pfd',{...target,getItem:denied})).toBe(false)
  expect([...readFavorites('a320',target)]).toEqual(['pfd'])
  target.setItem(favoriteKey('a320'),'{')
  expect(toggleFavorite('a320','pfd',target)).toBe(false)
  expect(readFavorites('a320',target).size).toBe(0)
  expect(target.getItem(favoriteKey('a320'))).toBe('{')
})

test.each(['["pfd","pfd"]','["bat-1"]','[false]','[""]','{}','['])('737 收藏拒绝重复、串机或格式错误的备份 %s',async raw=>{
  const target=store()
  const file={app:'learning-airplane-driving',version:1,entries:[[favoriteKey('737'),raw]]}
  await expect(previewBackup(JSON.stringify(file),target)).rejects.toThrow(/损坏/)
  expect(target.length).toBe(0)
})
