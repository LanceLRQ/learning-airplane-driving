import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { validateBytes } from 'gltf-validator'

const bytes = await readFile(new URL('../public/c172/skyhawk.glb', import.meta.url))
const { issues, info } = await validateBytes(bytes)
if (issues.numErrors || issues.numWarnings) console.error(issues.messages.filter(m=>m.severity<2).slice(0,10))
assert.equal(issues.numErrors+issues.numWarnings,0)
const {nodes,meshes,buffers,materials,accessors} = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
assert(!buffers.some(b=>b.uri),'外观必须自包含')
const index = new Map(nodes.map(n=>[n.name,n]))
assert.equal(index.size,nodes.length,'节点重名')
const elevator=index.get('ElevatorR')
assert.deepEqual(elevator.children,[nodes.indexOf(index.get('TrimTab'))],'配平片应随右升降舵')
const box = {}
for (const node of nodes) {
  assert(!node.rotation && !node.scale && !node.matrix && (!node.children || node===elevator),node.name+' 需要已应用变换的网格')
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  for (const part of meshes[node.mesh].primitives) {
    const p = accessors[part.attributes.POSITION]
    assert(part.attributes.NORMAL!=null && materials[part.material], node.name+' 缺失法线或材质')
    for (let i=0;i<3;i++) {
      const offset = (node.translation?.[i] ?? 0)+(node.name==='TrimTab'?elevator.translation[i]:0)
      low[i] = Math.min(low[i],p.min[i]+offset)
      high[i] = Math.max(high[i],p.max[i]+offset)
    }
  }
  box[node.name]={ low,high }
}
const near = (x,y,tolerance,label)=>assert(Math.abs(x-y)<tolerance,label+' 实际 '+x+'，期望 '+y)
for (const name of ['Body','Engine','Windows','Seats','Propeller','GearFront','GearL','GearR',
  'WingL','WingR','StrutL','StrutR','Stabilizer','Fin']) assert(index.has(name),'缺少 '+name)
const bounds=Object.values(box)
const min=[0,1,2].map(i=>Math.min(...bounds.map(b=>b.low[i])))
const max=[0,1,2].map(i=>Math.max(...bounds.map(b=>b.high[i])))
for(const [axis,target] of [11,2.71,8.28].entries()) near(max[axis]-min[axis],target,.03,['翼展','机高','全长'][axis])
near(min[0]+max[0],0,.001,'左右对称')
near(min[1],0,.003,'轮胎接地')
near(min[2],0,.002,'桨帽尖')
near(box.Stabilizer.high[0]-box.Stabilizer.low[0],3.455,.04,'平尾展长')
for (const side of ['L','R']) {
  const main=box['Gear'+side]
  near(main.low[1],0,.003,'主轮')
  assert(box['Flap'+side].high[2]>box['Wing'+side].low[2],'襟翼后缘')
  assert(Math.abs(index.get('Aileron'+side).translation[0])>Math.abs(index.get('Flap'+side).translation[0]),'副翼应在襟翼外侧')
}
near(box.GearFront.low[1],0,.003,'前轮')
near(box.TrimTab.low[0],.34,.001,'右侧配平片内缘')
near(box.TrimTab.high[0],1.12,.001,'右侧配平片外缘')
for (const name of ['TrimTab','AileronL','AileronR','ElevatorL','ElevatorR','FlapL','FlapR','Rudder','Propeller']) {
  const {translation,extras}=index.get(name)
  const {low,high}=box[name]
  assert(translation.length===3 && extras.axis.length===3,name+' 枢轴')
  near(Math.hypot(...extras.axis),1,1e-5,name+' 轴长')
  assert(extras.axis[name==='Rudder'?1:name==='Propeller'?2:0]>.73,name+' 转动方向')
  const pivot=name==='TrimTab'?translation.map((x,i)=>x+elevator.translation[i]):translation
  assert(pivot.every((v,i)=>v>=low[i]-.035 && v<=high[i]+.035),name+' 枢轴超出部件')
}
assert(materials.some(m=>m.name==='Glass' && m.alphaMode==='BLEND'),'玻璃应透明')
console.log('整机 glTF 与三视尺寸、独立铰链检查通过', { nodes:nodes.length, triangles:info.totalTriangleCount, draws:info.drawCallCount })
