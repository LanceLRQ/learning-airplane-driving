import { Mesh, type Object3D } from 'three'

const switches = [
  ['Bus1', '航电总线 1', -.3], ['Bus2', '航电总线 2', -.3],
  ['Beacon', '防撞信标灯', -.65], ['Landing', '着陆灯', -.65], ['Taxi', '滑行灯', -.65],
  ['NavLight', '航行灯', -.65], ['Strobe', '频闪灯', -.65],
  ['FuelPump', '燃油泵', -.65], ['Pitot', '空速管加温', -.65]
] as const
export const names = [
  'Plate', 'Bat', 'Alt', 'Dim', 'Legend', 'Screen', 'Glass', 'Yoke', 'Screw',
  'Key', ...switches.map(([name]) => name)
] as const

export function parts(root: Object3D) {
  const result = {} as Record<typeof names[number], Mesh>
  const nodes = new Map<string, Object3D | null>()
  root.traverse(node => {
    // GLTFLoader 会给重名节点加序号，原名保存在 userData。null 表示原名不唯一。
    const name = node.userData.name ?? node.name
    nodes.set(name, nodes.has(name) ? null : node)
  })
  for (const name of names) {
    const mesh = nodes.get(name)
    if (!(mesh instanceof Mesh) || Array.isArray(mesh.material))
      throw new Error('检查模型节点 ' + name)
    result[name] = mesh
  }
  return result
}

export const dimmerAngle = (dim: number) => (.5 - dim) * (Math.PI - 1.16)

type Hit = Pick<PointerEvent, 'pointerId' | 'clientX' | 'clientY' | 'button' | 'shiftKey'> & { object: Object3D }

export function controls(m: ReturnType<typeof parts>) {
  const toggles = new Map<Object3D, typeof switches[number]>(switches.map(s => [m[s[0]], s]))
  const positions = ['OFF', 'R', 'L', 'BOTH', 'START']
  let key = 0
  let start: Hit | undefined
  let brightness = 0

  function turn(to: number) {
    key = to
    m.Key.rotation.z = -.52 * key
    return '点火钥匙 ' + positions[key]
  }

  function cancel(id?: number) {
    if (id !== undefined && id !== start?.pointerId) return
    start = undefined
    if (key === 4) return turn(3)
  }

  return {
    cancel,
    cursor(obj: Object3D) {
      if (obj === m.Dim) return 'ns-resize'
      return obj === m.Alt || obj === m.Bat || obj === m.Key || toggles.has(obj) ? 'pointer' : ''
    },
    down(e: Hit, dim: number) {
      if (start || e.button !== 0) return
      start = e
      brightness = dim
      if (e.object === m.Key && key === 3 && !e.shiftKey) return turn(4)
    },
    move(e: Hit) {
      if (start?.pointerId === e.pointerId && start.object === m.Dim)
        return brightness + (start.clientY - e.clientY) / 140
    },
    up(e: Hit) {
      const from = start
      if (from?.pointerId !== e.pointerId) return
      const reset = cancel()
      if (reset || e.button !== 0 || e.object !== from.object ||
        Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) > 4) return reset
      if (e.object === m.Bat) return 'BAT'
      if (e.object === m.Alt) return 'ALT'
      if (e.object === m.Key) {
        if (from.shiftKey && key === 0) return
        return turn(key + (from.shiftKey ? -1 : 1))
      }
      const toggle = toggles.get(e.object)
      if (!toggle) return
      const [, label, angle] = toggle
      e.object.rotation.x = e.object.rotation.x ? 0 : angle
      return label + (e.object.rotation.x ? ' ON' : ' OFF')
    }
  }
}
