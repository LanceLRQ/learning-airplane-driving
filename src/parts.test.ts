import { readFileSync } from 'node:fs'
import { Group, Mesh, MeshStandardMaterial } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { expect, test } from 'vitest'
import { controls, dimmerAngle, parts, names } from './parts'

test('必需部件缺失或重复时不能开始测试', () => {
  const g = new Group()
  expect(() => parts(g)).toThrow('Plate')
  for (const name of names) g.add(Object.assign(new Mesh(), { name }))
  expect(parts(g).Bat.name).toBe('Bat')
  g.add(Object.assign(new Mesh(), { name: 'Bat' }))
  expect(() => parts(g)).toThrow('Bat')
})

test('加载器给重名网格追加序号后，仍按 GLB 原名拒绝重复的 Bat', async () => {
  const bytes = readFileSync(new URL('../public/c172/left-seat.glb', import.meta.url))
  const loader = new GLTFLoader().register(({ json }) => {
    // 在内存中复制真实节点，跳过 Node 环境无法解码的贴图。
    const bat = json.nodes.find((node: { name: string }) => node.name === 'Bat')
    json.scenes[json.scene].nodes.push(json.nodes.length)
    json.nodes.push({ ...bat })
    return { name: 'DuplicateBat', loadMaterial: async () => new MeshStandardMaterial() }
  })
  const { scene } = await loader.parseAsync(new Uint8Array(bytes).buffer, '')
  expect(scene.getObjectByName('Bat')?.userData.name).toBe('Bat')
  expect(scene.getObjectByName('Bat_1')?.userData.name).toBe('Bat')
  expect(() => parts(scene)).toThrow('Bat')
})

function setup() {
  const root = new Group()
  for (const name of names) root.add(Object.assign(new Mesh(), { name }))
  const m = parts(root)
  const c = controls(m)
  function click(object: Mesh, shiftKey = false) {
    const e = { ...hit(object), shiftKey }
    c.down(e, .5)
    return c.up(e)
  }
  return { m, c, click }
}

const hit = (object: Mesh) => ({ object, pointerId: 1, clientX: 0, clientY: 0, shiftKey: false, button: 0 })

test('调光指示线在最小、中间和最大亮度对准刻度', () => {
  for (const [value, angle] of [[0, Math.PI - .58], [.5, Math.PI / 2], [1, .58]])
    expect(Math.PI / 2 + dimmerAngle(value)).toBeCloseTo(angle, 6)
})

test('按下和松开须由同一指针命中同一个实体，且每次只触发一次', () => {
  const { m, c } = setup()
  for (const object of [m.Alt, m.Plate, m.Yoke]) {
    c.down(hit(object), .5)
    expect(c.up({ ...hit(m.Bat), clientX: 2 })).toBeUndefined()
  }
  c.down({ ...hit(m.Bat), button: 2 }, .5)
  expect(c.up(hit(m.Bat))).toBeUndefined()
  c.down(hit(m.Bat), .5)
  c.down({ ...hit(m.Alt), pointerId: 2 }, .5)
  c.cancel(2)
  expect(c.up({ ...hit(m.Bat), pointerId: 2 })).toBeUndefined()
  expect(c.up(hit(m.Bat))).toBe('BAT')
  expect(c.up(hit(m.Bat))).toBeUndefined()
  c.down(hit(m.Alt), .5)
  expect(c.up({ ...hit(m.Alt), clientY: 5 })).toBeUndefined()
  c.down(hit(m.Alt), .5)
  c.cancel()
  expect(c.up(hit(m.Alt))).toBeUndefined()
})

test('调光拖过其他网格时只调亮度，取消后停止拖动', () => {
  const { m, c } = setup()
  c.down(hit(m.Dim), .2)
  expect(c.move({ ...hit(m.Alt), clientY: -70 })).toBeCloseTo(.7)
  expect(c.up(hit(m.Alt))).toBeUndefined()
  c.down(hit(m.Dim), .2)
  c.cancel(1)
  expect(c.move(hit(m.Dim))).toBeUndefined()
})

test('两片航电开关和七个拨杆独立往返于各自两档', () => {
  const { m, click } = setup()
  for (const mesh of [m.Bus1, m.Bus2, m.Beacon, m.Landing, m.Taxi, m.NavLight, m.Strobe, m.FuelPump, m.Pitot]) {
    expect(click(mesh)).toMatch(/ ON$/)
    expect(mesh.rotation.x).toBe(mesh === m.Bus1 || mesh === m.Bus2 ? -.3 : -.65)
    expect(click(mesh)).toMatch(/ OFF$/)
    expect(mesh.rotation.x).toBe(0)
  }
})

test('点火钥匙逐档转动，按住 START，松手、取消或失焦均回 BOTH，反向可退到 OFF', () => {
  const { m, c, click } = setup()
  for (const [i, name] of ['R', 'L', 'BOTH'].entries()) {
    expect(click(m.Key)).toBe('点火钥匙 ' + name)
    expect(m.Key.rotation.z).toBeCloseTo(-.52 * (i + 1))
  }
  for (const release of [() => c.up(hit(m.Key)), () => c.up(hit(m.Plate)), () => c.cancel(1), () => c.cancel()]) {
    expect(c.down(hit(m.Key), .5)).toBe('点火钥匙 START')
    expect(c.cancel(2)).toBeUndefined()
    expect(m.Key.rotation.z).toBeCloseTo(-2.08)
    expect(release()).toBe('点火钥匙 BOTH')
    expect(m.Key.rotation.z).toBeCloseTo(-1.56)
    expect(c.up(hit(m.Key))).toBeUndefined()
  }
  for (const name of ['L', 'R', 'OFF']) expect(click(m.Key, true)).toBe('点火钥匙 ' + name)
  expect(click(m.Key, true)).toBeUndefined()
  expect(m.Key.rotation.z).toBeCloseTo(0)
})
