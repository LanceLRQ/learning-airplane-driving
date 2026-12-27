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

// 完整舱。前、后电子台和后顶板各有安装平面，转轴及双侧命中不能合批。
for(const p of ['', 'right-']) {
  for(const id of ['ptt','ap-disc','trim-1','trim-2']) mesh(p+id,p+'wheel')
  for(const id of ['seat','pedal-l','pedal-r','shade']) mesh(p+id)
  assert(material(p+'seat').normalTexture)
  assert(material(p+'seat').pbrMetallicRoughness.baseColorTexture)
  mesh(p+'mask','Sides')
  mesh(p+'maskGrip',p+'mask')
  assert(bounds(p+'maskGrip').max[2]<.018,'面罩握片不能挂到风挡')
  for(const id of ['cdu','exec','exec-light','cdu-legs','cdu-rte','cdu-clr','cdu-init','cdu-del','cdu-prev','cdu-next','cdu-dot','cdu-slash','cdu-sign','cdu-sp']) mesh(p+id,'Forward')
  for(const s of ['l','r']) for(let i=1;i<=6;i++) mesh(p+'lsk-'+i+s,'Forward')
  for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') mesh(p+'cdu-'+c+'Legend',p+'cdu-'+c)
  for(const id of ['rtp-active','rtp-standby','rtp-coarse','rtp-fine','rtp-swap','rtp-0','rtp-1','rtp-on-0','rtp-on-1','audio-1','mic-0','audio-0','nav-act']) mesh(p+id,'Aft')
  for(let i=0;i<8;i++) {
    mesh(p+'mic-'+i,'Aft')
    mesh(p+'mic-on-'+i,'Aft')
    mesh(p+'audio-'+i+'Lamp',p+'audio-'+i)
  }
  mesh(p+'trim','Stand')
  mesh(p+'trimStripe',p+'trim')
  assert(bounds(p+'trim').max[2]>.17)
}
for(const id of ['bus-switch','standby-switch','dual-bleed','duct-left','duct-right']) mesh(id,'Overhead')
for(const dial of ['duct-press','air-temp']) {
  const face=mesh(dial,'Overhead')
  assert.equal(material(dial).alphaMode,'BLEND')
  for(const name of dial==='air-temp'?['air-temp-needle']:['duct-left','duct-right']) {
    const hand=mesh(name,'Overhead')
    assert([0,1].every(axis=>Math.abs(hand.translation[axis]-face.translation[axis])<1e-6),name+' 与表面同轴')
    assert(hand.translation[2]<face.translation[2],name+' 必须位于玻璃下方')
  }
}
// 左右压针重合时，两张字牌仍须分置在指针两侧。
const a=bounds('duct-leftLine'),b=bounds('duct-rightLine')
const delta=[0,1].map(i=>(a.min[i]+a.max[i]-b.min[i]-b.max[i])/2)
assert(Math.hypot(...delta)>.0055,'压力归零时 L 和 R 字牌不能相互遮住')
mesh('temp-sourceLine','temp-source')
mesh('apu-flag-1Text','apu-flag-1')
mesh('mfd-sys','Forward')
for(let i=0;i<4;i++) {
  mesh('hyd-'+i+'Cap','hyd-'+i)
  mesh('hyd-low-'+i+'Text','hyd-low-'+i)
}
for(const n of ['1','2']) {
  for(const kind of ['ctr','aft','fwd']) {
    const name='fuel-'+kind+'-'+n
    mesh(name+'Cap',name)
    mesh(name+'LowText',name+'Low')
  }
  const pack=mesh('pack-'+n,'Overhead'),bleed=mesh('bleed-'+n,'Overhead')
  for(let i=0;i<3;i++) {
    const name='bleed-flag-'+n+'-'+i
    const flag=mesh(name,'Overhead')
    mesh(name+'Text',name)
    assert(pack.translation[1]>flag.translation[1] && flag.translation[1]>bleed.translation[1],name+' 应夹在 PACK 和 BLEED 开关之间')
  }
  mesh('irs-mode-'+n,'RearTop')
  mesh('eng-start-'+n,'Overhead')
  mesh('start-'+n,'Stand')
  mesh('start-'+n+'Cap','start-'+n)
  for(const id of ['at-disc-','reverse-','toga-']) mesh(id+n,'thrust-'+n)
}
for(const id of ['thrust-','start-','irs-mode-','eng-start-']) {
  assert(mesh(id+'1').translation[0]<mesh(id+'2').translation[0],id+' 左一右二')
}
for(const id of ['speed-brake','flaps','parking-brake','park-light']) mesh(id,'Stand')
for(const id of ['xpdr','xpdr-mode','xpdr-clr','xpdr-ident','xpdr-select','panel-light','flood-light']) mesh(id,'Aft')
mesh('xpdr-selectCap','xpdr-select')
mesh('xpdr-modeLine','xpdr-mode')
for(let i=0;i<=7;i++) mesh('xpdr-'+i,'Aft')
assert(!index.has('xpdr-8')&&!index.has('xpdr-9'))
assert(mesh('exec').translation[0]<0 && mesh('right-exec').translation[0]>0)
assert(mesh('speed-brake').translation[0]<0 && mesh('flaps').translation[0]>0)
// 面板印字留在固定安装平面，键帽上的随动印字和上方显示窗仍是其它网格。
for(const [mount,labels] of Object.entries({
  Overhead:['engine-start','eng-start-1','eng-start-2','eng-start-1-grd','eng-start-2-cont','ign-l','ign-r','apu','hyd','fuel','air-temp'],
  Visor:['vs-dn','vs-up','course','right-course','speed','heading','altitude','vs','spd-intv','alt-intv','baro','right-baro','range','right-range'],
  Aft:['xpdr-select-1','xpdr-select-2','xpdr-mode-alt','xpdr-mode-off'],
  Stand:['idle','cutoff','start-1','start-2','park','cutout']
})) {
  for(const label of labels) {
    const name=label+'Label'
    mesh(name,mount)
    assert.equal(material(name).name,'Legend',name+' 必须自带可背光英文印字')
    assert.equal(accessors[primitives(name).attributes.TEXCOORD_0].count,4,name+' 应为独立印字')
  }
}
// ATC 选机文字必须避开杆帽左右扫过的范围，ALT / OFF 印字不能伸入代码窗下沿。
for(const n of [1,2]) assert(mesh('xpdr-select-'+n+'Label').translation[1]<mesh('xpdr-select').translation[1]-.008)
const altLabel=mesh('xpdr-mode-altLabel')
assert(altLabel.translation[1]+bounds('xpdr-mode-altLabel').max[1]<mesh('xpdr').translation[1]+bounds('xpdr').min[1]-.001)
for(const id of ['speed-mode','hdg-sel','alt-hld','lnav','vs-mode','cmd-a','cmd-b']) {
  mesh(id,'Visor')
  mesh(id+'Annunciator',id)
}
for(const id of ['heading','speed','altitude','vs','course','right-course']) mesh(id+'Window','Visor')
mesh('at-armLamp','Visor')
const backing=mesh('disengagePlate','Visor')
assert(backing.translation[2]<mesh('disengage').translation[2],'断开杆上移时需挡住黄底')
for(const prefix of ['','right-']) {
  for(const i of [0,1]) {
    const id=prefix+'reset-'+i
    mesh(id+'Text',id)
  }
}
console.log('737 MAX 8 · 整舱',nodes.length,'节点',info.totalTriangleCount,'三角面',images.length,'张内嵌图')
