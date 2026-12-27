import { readFile } from 'node:fs/promises'
import './check-a320.mjs'
import './check-737.mjs'
import assert from 'node:assert/strict'
import { validateBytes } from 'gltf-validator'

const bytes = await readFile(new URL('../public/c172/cockpit.glb', import.meta.url))
const { issues, info } = await validateBytes(bytes)
const { numErrors, numWarnings, messages } = issues
console.log({ numErrors, numWarnings, triangles: info.totalTriangleCount, draws: info.drawCallCount })
if (numWarnings || numErrors) {
  console.log(messages.filter(m => m.severity < 2).slice(0, 12))
  process.exitCode = 1
}

// 在导入器给重名节点重命名之前验证资产。坐标以米计，保留每个机构的独立枢轴。
const { nodes, images, buffers, meshes, accessors, materials, textures } = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
assert([...images, ...buffers].every(item => !item.uri), '模型包含未打包的资源')
const index = new Map(nodes.map((node, i) => [node.name, i]))
assert.equal(index.size, nodes.length, '场景中存在同名对象')
function mesh(name) {
  const node = nodes[index.get(name)]
  assert(node && meshes[node.mesh]?.primitives.length === 1, name + ' 需要独立的单材质网格')
  return node
}
// 接触阴影与底色相乘。有微法线的部件保留第一套 UV，选油器底座只需要一套。
for (const name of ['CabinIvory','CabinVinyl','CabinFelt','Carpet','Pillar','Lining','SeatHide',
  'SeatInsert','SeatGusset','SeatWebbing','PedestalShell','PedestalFace','SelectorPlate']) {
  const { material, attributes } = meshes[mesh(name).mesh].primitives[0]
  const { pbrMetallicRoughness: { baseColorTexture }, normalTexture } = materials[material]
  assert.equal(images[textures[baseColorTexture.index].source].name, 'Cabin AO', name)
  const channel = baseColorTexture.texCoord ?? 0
  assert.equal(channel, name === 'SelectorPlate' ? 0 : 1, name)
  assert.equal(accessors[attributes['TEXCOORD_'+channel]].count, accessors[attributes.POSITION].count, name)
  if (channel) assert(normalTexture && !normalTexture.texCoord, name+' 微法线应使用第一套 UV')
}
for (const [name, x, y, z] of [
  ['Screen', 0, -100, -620], ['MfdScreen', 346, -100, -620],
  ['Yoke', -34, -267, -426], ['RightYoke', 380, -267, -426],
  ['Throttle', 173, -356, -531], ['Mixture', 225, -356, -538],
  ['FuelSelector', 173, -770, -409], ['FuelShutoff', 213, -686, -546],
  ['TrimWheel', 126, -498, -611], ['ParkBrake', -79, -439, -605]
]) {
  const n = mesh(name)
  assert([x,y,z].every((v,i) => Math.abs(n.translation[i] * 1000 - v) < .1), name + ' 原点与交互约定不符')
  if (!name.endsWith('Screen')) continue
  const attrs = meshes[n.mesh].primitives[0].attributes
  const p = accessors[attrs.POSITION]
  assert(Math.abs(p.max[0]-p.min[0]-.211)<1e-5 && Math.abs(p.max[1]-p.min[1]-.158)<1e-5, name)
  assert.equal(accessors[attrs.TEXCOORD_0]?.count, 4, name + ' 需要四个纹理坐标')
}
for (const [parent, child] of [
  ['Key','KeySlot'], ['Yoke','YokeShaft'], ['RightYoke','RightYokeShaft'],
  ['Throttle','ThrottleShaft'], ['Mixture','MixtureShaft'],
  ['PedalL','BrakeL'], ['PedalR','BrakeR'], ['CopilotPedalL','CopilotBrakeL'], ['CopilotPedalR','CopilotBrakeR']
]) {
  mesh(child)
  assert(mesh(parent).children?.includes(index.get(child)), child+' 未随 '+parent+' 运动')
}
console.log('节点、内嵌资源、双屏、安装尺寸与操纵轴检查通过', { nodes: nodes.length, images: images.length })
