import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { validateBytes } from 'gltf-validator'

const bytes=await readFile(new URL('../public/a320/cockpit.glb',import.meta.url))
const {issues,info}=await validateBytes(bytes)
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.filter(m=>m.severity<2).slice(0,5)))
const json=bytes.toString('utf8',20,20+bytes.readUInt32LE(12))
assert.doesNotMatch(json,/file:|\/Users\/|\/private\/|\/Volumes\/|[A-Za-z]:\\/)
const {nodes,meshes,materials,accessors,images,buffers,bufferViews}=JSON.parse(json)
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
// FCU 旋钮、独立步进环和灯窗均需随所属机构运动。
for(const [name,x] of [['speed',-112],['hdg',-58],['alt',58],['vs',122]]) {
  position(name,x,-128,-550)
  assert(mesh(name).children.includes(index.get(name+'Line')),name+' 指针脱离转轴')
}
mesh('alt-step')
position('alt-step',58,-128,-554)
assert(mesh('alt-step').children.includes(index.get('alt-stepLine')),'高度步进指针脱离选择环')
for(const name of ['ap-1','ap-2','athr','fd','right-fd']) {
  mesh(name+'Light')
  assert(mesh(name).children.includes(index.get(name+'Light')),name+' 灯窗脱离按键')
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
// 地面能源的指示窗须随键帽下压，不能与板面文字合批。
for (const [base,suffix] of [
  ['apu-master','On'],['apu-start','Avail'],['apu-start','On'],['apu-gen','Off'],['apu-bleed','On'],
  ['fuel-l1','Off'],['fuel-l2','Off'],['fuel-r1','Off'],['fuel-r2','Off'],['elec-pump-yellow','On'],
  ...['elec','apu','bleed','fuel','hyd','eng','door','sts'].map(page=>['ecam-'+page,'Light'])
]) {
  const lamp=base+suffix
  const attrs=meshes[mesh(lamp).mesh].primitives[0].attributes
  assert(mesh(base).children.includes(index.get(lamp)),lamp+' 灯窗脱离按键')
  assert.notEqual(attrs.TEXCOORD_0,undefined,lamp+' 灯窗缺少独立字形')
}
for(const [id,x,y] of [['beacon',-106.5,-244],['nav-logo',-44.5,-244],['dome',106.5,-244],['seat-belts',44.5,-287]]) {
  mesh(id)
  mesh(id+'Label')
  position(id,x,y,2.4)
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
// 常用机构不能与底座合批，防止按错邻件、开盖穿透以及活动件原位留下铭牌。
assert(index.has('Pedestal'),'缺少中央台实体')
position('Pedestal',0,-620,-665)
for (const name of [
  'right-pfd','nd','right-nd','ewd','isis','clock','gear','brakes','fcu','baro','fd','athr','ap-1','ap-2','speed','hdg','alt','vs','reference',
  'apu-gen','gen-1','gen-2','apu-master','apu-start','apu-bleed','pack-1','pack-2','eng-bleed-1','eng-bleed-2','x-bleed',
  'adirs-1','adirs-3','adirs-2','beacon','nav-logo','seat-belts','fuel-l1','fuel-r2','xfr-l','xfr-r',
  'mcdu','right-mcdu','mcdu-l1','mcdu-r6','mcdu-init','mcdu-f-pln','mcdu-clr','mcdu-a','mcdu-9','mcdu-dir',
  'ecam-apu','ecam-elec','ecam-bleed','ecam-fuel','ecam-hyd','rmp','rmp-stby','rmp-swap','rmp-inner','rmp-outer','acp-vhf1',
  'xpdr','xpdr-7','xpdr-clr','eng-mode','eng-1','eng-2','trim-l','trim-r','speed-brake','flaps','park-brk',
  'pedals','right-pedals','efb','right-efb','tiller','right-tiller','right-sidestick','seat','right-seat','Bulkhead'
]) mesh(name)
for(const [base,part] of [['thrust-1','disc-1'],['thrust-2','disc-2'],['sidestick','ap-disc'],['right-sidestick','right-ap-disc'],
  ['gen-1','gen-1Fault'],['gen-2','gen-2Fault'],['thrust-1','thrust-1Reverser'],['thrust-2','thrust-2Reverser'],
  ['mcdu-init','mcdu-initLegend'],['park-brk','park-brkLegend'],['park-brk','park-brkLine'],['trim-l','trim-lTip'],['trim-r','trim-rTip'],['eng-1','eng-1Legend'],['eng-2','eng-2Legend'],['eng-mode','eng-modeLine'],['speed','speedLine']]){
  mesh(part)
  assert(mesh(base).children.includes(index.get(part)),part+' 必须跟随 '+base)
}
// PARK BRK 顺时针旋到 ON 时，文字必须从左向右可读。检查字图横坐标随局部 Y 递增。
const parkLabel=meshes[mesh('park-brkLegend').mesh].primitives[0].attributes
const binary=28+bytes.readUInt32LE(12)
const yAxis=accessors[parkLabel.POSITION],uAxis=accessors[parkLabel.TEXCOORD_0]
const values=[0,1,2,3].map(i=>{
  const y=bytes.readFloatLE(binary+bufferViews[yAxis.bufferView].byteOffset+(yAxis.byteOffset??0)+12*i+4)
  const u=bytes.readFloatLE(binary+bufferViews[uAxis.bufferView].byteOffset+(uAxis.byteOffset??0)+8*i)
  return y*u
})
assert(values.reduce((sum,v)=>sum+v,0)>0,'PARK BRK 在 ON 位铭牌倒置')
// 中央台灯珠独立于面板和按键。键帽、指针和调谐环分别命中。
for(const side of ['','right-']) {
  for(const key of ['vhf1','vhf2']) {
    const lamp=side+'rmp-'+key+'Light'
    mesh(lamp)
    assert(nodes[index.get('Pedestal')].children.includes(index.get(lamp)),lamp+' 选台指示应固定在面板上')
  }
  const transfer=accessors[meshes[mesh(side+'rmp-swapLegend').mesh].primitives[0].attributes.POSITION]
  assert(transfer.max[0]-transfer.min[0]>.008,'RMP 换频双箭头过窄')
  position(side+'mcdu-slash',side?197:-183,-206,3)
  position(side+'mcdu-space',side?212:-168,-206,3)
  for(const key of [...'abcdefghijklmnopqrstuvwxyz0123456789','clr','init','data','f-pln','slash','space',
    ...['l','r'].flatMap(k=>[1,2,3,4,5,6].map(i=>k+i))]) {
    const name=side+'mcdu-'+key
    assert(mesh(name).children.includes(index.get(name+'Legend')),name+' 键帽与印字脱离')
  }
}
for(const id of ['rmp-on','xpdr-switch1','xpdr-switch1Line','efb-power','xpdr-0','xpdr-6']) mesh(id)
// 固定地面情景中双侧 EFIS 的指针须与 ND 的 ARC 和 40 NM 量程相符。
for(const side of ['','right-']) for(const [name,angle] of [['efis',-Math.PI/4],['range',Math.PI/10]]){
  const {attributes}=meshes[mesh(side+name+'Line').mesh].primitives[0]
  const {min,max}=accessors[attributes.POSITION]
  const pointing=Math.atan2(-min[0]-max[0],min[1]+max[1])
  assert(Math.abs(pointing-angle)<.01,side+name+' 与 ND 初始模式和量程不符')
}
for(const [guard,button] of [['idg-1Guard','idg-1'],['idg-2Guard','idg-2'],['ram-airGuard','ram-air']]){
  const cover=mesh(guard),key=mesh(button)
  assert(cover.translation[1]>key.translation[1] && cover.translation[2]>key.translation[2],guard+' 铰链在按键上沿')
  assert(!cover.children?.includes(index.get(button)),button+' 不能随护盖运动')
}
for(const name of ['mcdu','right-mcdu','rmp','efb','fcu','xpdr']){
  const attrs=meshes[mesh(name).mesh].primitives[0].attributes
  assert.equal(accessors[attrs.TEXCOORD_0].count,4,name+' 显示必须保留独立 UV')
}
assert(images.some(image=>image.name==='Cabin AO'),'缺少座舱接触阴影贴图')
for (const name of ['VisorPanelFace','PedestalPanel','TopPanel','seat','ShelfLeather']) {
  const {material,attributes}=meshes[mesh(name).mesh].primitives[0]
  const surface=materials[material]
  assert.notEqual(attributes.TEXCOORD_1,undefined,name+' AO 与微法线需分别采样')
  assert(surface.pbrMetallicRoughness.baseColorTexture && surface.normalTexture,name+' 面板层次')
}
console.log('A320neo 独立网格、内嵌贴图、灯窗、顶板机构和屏幕通过',{
  nodes:nodes.length,images:images.length,triangles:info.totalTriangleCount,draws:info.drawCallCount
})
