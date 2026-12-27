import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { validateBytes } from 'gltf-validator'

const bytes=await readFile(new URL('../public/a320/cockpit.glb',import.meta.url))
const {issues,info}=await validateBytes(bytes)
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.filter(m=>m.severity<2).slice(0,5)))
const json=bytes.toString('utf8',20,20+bytes.readUInt32LE(12))
assert.doesNotMatch(json,/file:|\/Users\/|\/private\/|\/Volumes\/|[A-Za-z]:\\/)
const {nodes,meshes,materials,accessors,images,buffers}=JSON.parse(json)
assert([...buffers,...images].every(b=>!b.uri) && images.length>=4,'A320 贴图与几何必须内嵌')
const index=new Map(nodes.map((n,i)=>[n.name,i]))
assert.equal(index.size,nodes.length)
function mesh(name) {
  const node=nodes[index.get(name)]
  assert.equal(meshes[node?.mesh]?.primitives.length,1,name+' 缺少单材质网格')
  return node
}
function position(name,x,y,z) {
  const node=nodes[index.get(name)]
  assert([x,y,z].every((v,i)=>Math.abs(node.translation[i]*1000-v)<.01),name+' 安装原点')
}
position('Overhead',0,470,-315)
for (const [name,x,y,lenses] of [['bat-1',-11,27,['Off']],['bat-2',11,27,['Off']],['ext-pwr',40,-32,['Avail','On']]]) {
  const key=mesh(name)
  position(name,x,y,4)
  assert(nodes[index.get('Overhead')].children.includes(index.get(name)))
  for(const lens of lenses) {
    mesh(name+lens)
    assert(key.children.includes(index.get(name+lens)),name+lens+' 未跟随按键')
  }
}
for (const [name,x,y] of [['pfd',-600,-283],['sd',0,-493]]) {
  const screen=mesh(name)
  position(name,x,y,-707)
  const attrs=meshes[screen.mesh].primitives[0].attributes
  assert.equal(accessors[attrs.TEXCOORD_0].count,4,name+' 显示 UV')
  const {min,max}=accessors[attrs.POSITION]
  for(const i of [0,1]) assert(Math.abs(max[i]-min[i]-.178)<1e-6,name+' 有效显示区')
}
for(const name of ['ElecPlate','Seal','GlarePad','Lining']) {
  const {material}=meshes[mesh(name).mesh].primitives[0]
  assert(materials[material].normalTexture,name+' 缺少微法线')
}
for (const name of ['ElecLegend','Voltage1','Voltage2','Glass','Fastener']) mesh(name)
console.log('A320neo 独立网格、内嵌贴图、灯窗、顶板机构和屏幕通过',{
  nodes:nodes.length,images:images.length,triangles:info.totalTriangleCount,draws:info.drawCallCount
})
