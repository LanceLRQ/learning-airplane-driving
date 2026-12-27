import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { validateBytes } from 'gltf-validator'

const bytes=await readFile(new URL('../public/737/cockpit.glb',import.meta.url))
const {issues,info}=await validateBytes(bytes)
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.filter(m=>m.severity<2).slice(0,5)))
const json=bytes.toString('utf8',20,20+bytes.readUInt32LE(12))
assert.doesNotMatch(json,/file:|\/Users\/|\/private\/|\/Volumes\/|[A-Za-z]:\\/)
const {nodes,meshes,materials,accessors,images,buffers}=JSON.parse(json)
assert([...buffers,...images].every(b=>!b.uri) && images.length>=6,'737 贴图与几何必须内嵌')
const index=new Map(nodes.map((n,i)=>[n.name,i]))
assert.equal(index.size,nodes.length)
function mesh(name,parent) {
  const node=nodes[index.get(name)]
  const parts=meshes[node?.mesh]?.primitives
  assert.equal(parts?.length,1,name+' 缺少单材质网格')
  if(parent) assert(nodes[index.get(parent)].children.includes(index.get(name)),name+' 应随 '+parent+' 运动')
  return node
}
const primitives=name=>meshes[mesh(name).mesh].primitives[0]
const bounds=name=>accessors[primitives(name).attributes.POSITION]
const material=name=>materials[primitives(name).material]
for (const id of ['bat','bat-guard','grd-pwr','grd-off','ground-available','transfer-1','transfer-2','source-1','source-2',
  'gen-off-1','gen-off-2','apu','apu-off-bus','meters','ac-meter','dc-meter','bus-transfer','standby-power','batLabel','grd-pwrLabel']) mesh(id,'Overhead')
for(const id of ['bat','grd-pwr','apu']) mesh(id+'Cap',id)
for(const id of ['ground-available','transfer-1','transfer-2','source-1','source-2','gen-off-1','gen-off-2','apu-off-bus']) {
  mesh(id+'Text',id)
  assert(material(id+'Text').pbrMetallicRoughness.baseColorTexture,id+' 必须内嵌独立灯字')
}
const guard=mesh('bat-guard'),bat=mesh('bat')
assert(guard.translation[1]>bat.translation[1] && guard.translation[2]>bat.translation[2],'BAT 铰链在拨杆上沿')
assert(mesh('grd-off').translation[1]>mesh('grd-pwr').translation[1],'上拨方向须为 OFF')
for(const prefix of ['transfer','source','gen-off']) {
  const [a,b]=[1,2].map(i=>mesh(prefix+'-'+i).translation)
  assert(a[0]<b[0] && a[1]===b[1],prefix+' 左右灯位')
}
const screens=['pfd','nd','right-nd','right-pfd']
for (const [i,name] of screens.entries()) {
  const {min,max}=bounds(name)
  if(i) assert(mesh(name).translation[0]>mesh(screens[i-1]).translation[0],name+' 屏幕次序')
  assert(Math.abs(max[0]-min[0]-.307)<1e-5 && Math.abs(max[1]-min[1]-.230)<1e-5,name+' 显示区尺寸')
  assert.equal(accessors[primitives(name).attributes.TEXCOORD_0].count,4,name+' 需独立显示 UV')
}
for(const id of ['TopPanel','GlarePad','Seal','PanelFace']) assert(material(id).normalTexture,id+' 缺少微法线')
assert(material('Fastener').pbrMetallicRoughness.metallicFactor>.5,'金属质感')
assert.equal(material('Glass').alphaMode,'BLEND')
console.log('737 MAX 8 · 地面供电',nodes.length,'节点',info.totalTriangleCount,'三角面',images.length,'张内嵌图')
