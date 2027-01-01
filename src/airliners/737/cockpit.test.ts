import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three-stdlib'
import { Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { move } from './motion'
import { mechanics } from '../../mechanics'
import { boeingMechanisms } from './pose'
import { initialPower } from './power'
import { detour } from '../eyePath'
import { aimAt, closeViews, locatePart, pickPart, walkTargets } from './cockpit'
import { modeNodes } from './modes'
import { modeAction, modeView } from './modePanel'
import { engineAction, engineNodes } from './enginePanel'
import { systemAction, systemNodes } from './systemPanel'
import { controls,findControls,normalize } from './index'

test('查 CDU 定位中央台，双侧同名键区分左右，屏和行键分开',()=>{
  const view=locatePart(findControls('CDU')[0].id)
  expect(view?.node).toBe('cdu')
  expect(pickPart('cdu').item?.zone).toBe('pedestal')
  expect(pickPart('right-execLegend')).toMatchObject({node:'right-exec',id:'exec',side:'副驾驶侧'})
  expect(pickPart('lsk-6l')).toMatchObject({id:'lsk',side:'机长侧'})
  expect(pickPart('right-cdu')).toMatchObject({id:'cdu',side:'副驾驶侧'})
  expect(aimAt('right-exec').eye[0]).toBeGreaterThan(aimAt('exec').eye[0])
})

test('六区已建实物有定位，游戏 EFB 不设虚构热区',()=>{
  for(const c of controls) {
    if (c.scope==='未证实' && c.id!=='tiller') continue
    expect(locatePart(c.id),c.label).toBeDefined()
  }
  expect(locatePart('checklists')).toBeUndefined()
  expect(locatePart('tablet')).toBeUndefined()
  expect(pickPart('Gap').item).toBeUndefined()
})

test('供电练习不能由同名右屏或相邻仪表触发，操纵座左右号与顶板分开',()=>{
  expect(pickPart('pfd').touch).toBe('pfd')
  for(const node of ['right-pfd','start-1','eng-start-2Line','fuel-fwd-1LowText','speedWindow','at-disc-2']) {
    expect(pickPart(node).touch,node).toBeUndefined()
  }
  expect(pickPart('start-1Cap')).toMatchObject({id:'start-levers',side:'1 号'})
  expect(pickPart('eng-start-2Line')).toMatchObject({id:'engine-start',side:'2 号'})
  expect(pickPart('fuel-fwd-1LowText')).toMatchObject({id:'fuel',node:'fuel-fwd-1Low'})
  expect(pickPart('right-ap-disc').id).toBe('ap-disc')
  expect(pickPart('at-disc-2').id).toBe('at-disc')
  expect(pickPart('trim-1').id).toBe('electric-trim')
  expect(pickPart('right-trim').id).toBe('trim')
})

test('侧台、推力座和后电子台的保护件与配平术语不能串位',()=>{
  for (const [node,id,query] of [
    ['right-mask','oxygen','氧气面罩'],['fire-1','fire','防火手柄'],['cutout-0','cutout','配平切断'],
    ['rudder-trim','aft-trim','方向舵配平'],['right-seat','seat','驾驶座'],['shade','shade','遮阳板']
  ]) {
    expect(pickPart(node).item?.id,node).toBe(id)
    expect(findControls(query)[0]?.id).toBe(id)
  }
})

test('整舱实际网格中，准星先击中目标或遮挡它的护盖，不能越过驾驶盘与邻键',{timeout:30000},async()=>{
  const bytes=readFileSync(new URL('../../../public/737/cockpit.glb',import.meta.url))
  const loader=new GLTFLoader().register(({json})=>({
    name:'Materials', loadMaterial:async(i:number)=>new MeshStandardMaterial({name:json.materials[i].name})
  }))
  const {scene}=await loader.parseAsync(new Uint8Array(bytes).buffer,'')
  scene.traverse(obj=>{
    if('material' in obj && obj.material instanceof MeshStandardMaterial &&
      (obj.material.name==='Contact'||(obj.material.name==='Glass'&&obj.name!=='duct-press'&&obj.name!=='air-temp'))) obj.raycast=()=>{}
  })
  scene.updateMatrixWorld(true)
  // 从脚舱抬头读屏、斜跨中央台时，检查整个眼点路径而非只看两端。
  for(const [a,b] of [
    [aimAt('pedal-l'),closeViews.PFD],[closeViews.PFD,closeViews.配平切断],
    [closeViews.脚舱,aimAt('rtp-swap')],[aimAt('right-pedals'),closeViews.脚舱]
  ]) {
    const from=new Vector3(...a.eye),to=new Vector3(...b.eye)
    const via=detour(scene,from,to)
    for(const end of via?[via,to]:[to]) {
      const ray=new Raycaster(from,end.clone().sub(from).normalize(),0,from.distanceTo(end))
      expect.soft(ray.intersectObject(scene,true)[0]?.object.name,a.eye+' → '+b.eye).toBeUndefined()
      from.copy(end)
    }
  }
  const hit=(view:ReturnType<typeof aimAt>)=>{
    const origin=new Vector3(...view.eye)
    const target=view.node?scene.getObjectByName(view.node)!.localToWorld(new Vector3(...(view.offset??[0,0,0]))):new Vector3(...view.target)
    const ray=new Raycaster(origin,target.sub(origin).normalize())
    return pickPart(ray.intersectObjects(scene.children,true)[0]?.object.name??'').node
  }
  scene.traverse(({name})=>{
    if(!name.endsWith('Label')) return
    const part=pickPart(name)
    expect.soft(part,name).toMatchObject({node:name,touch:undefined})
    expect.soft(systemAction(part.node),name).toBeUndefined()
    expect.soft(move({},part.node),name).toEqual({state:{},message:'仅辨认'})
    expect.soft(hit(aimAt(name)),name+' 定位').toBe(name)
    expect.soft(findControls(part.label,part.item?.zone),name+' 检索').toContain(part.item)
  })
  // 从近看视角投射到面板上的实际印字中心。变换使用安装平面，不能依赖待测的铭牌已存在。
  for(const [view,mount,x,y,z,name] of [
    ['启动选择器','Overhead',4,-287,0,'engine-start'],
    ['启动选择器','Overhead',-49,-346,0,'eng-start-1'],
    ['启动选择器','Overhead',57,-346,0,'eng-start-2'],
    ['启动选择器','Overhead',-66,-303.5,0,'eng-start-1-grd'],
    ['启动选择器','Overhead',74,-303.5,0,'eng-start-2-cont'],
    ['启动手柄','Stand',0,-143,94,'idle'],['启动手柄','Stand',0,-166,94,'cutoff'],
    ['启动手柄','Stand',-16.24,-127,94,'start-1'],['启动手柄','Stand',16.24,-127,94,'start-2'],
    ['遮光板','Visor',-46,-60,-599,'heading'],['遮光板','Visor',34,-60,-599,'altitude'],
    ['遮光板','Visor',-214,-60,-599,'course'],['遮光板','Visor',216,-60,-599,'right-course'],
    ['遮光板','Visor',-84,-90,-599,'spd-intv'],['遮光板','Visor',65,-90,-599,'alt-intv'],
    ['遮光板','Visor',-270,-62,-599,'baro'],['遮光板','Visor',356,-62,-599,'right-baro'],
    ['遮光板','Visor',-291,-93,-599,'range'],['遮光板','Visor',335,-93,-599,'right-range']
  ] as const) {
    const actual=hit({...closeViews[view],node:mount,offset:[x/1000,y/1000,(z+.11)/1000]})
    expect.soft(actual,name+' 印字').toBe(name+'Label')
  }
  // 从实物近景检查印字两端、上沿和中心，防止相邻杆帽盖住半行字。
  for(const [view,name] of [
    ['电源近看','fuelLabel'],['电源近看','grd-on'],['液压与气源','hydLabel'],
    ['液压与气源','anti-ice-wingLabel'],['液压与气源','anti-ice-engineLabel'],
    ['配平切断','cutout-nameLabel'],['配平切断','cutout-normalLabel'],
    ['启动选择器','apuLabel'],['燃油泵','fuel-fwd-1Label'],['燃油泵','fuel-aft-2Label']
  ]) {
    const {geometry}=scene.getObjectByName(name) as Mesh
    geometry.computeBoundingBox()
    const {min,max}=geometry.boundingBox!
    for(const [u,v] of [[.12,.5],[.5,.5],[.88,.5],[.5,.86]]) {
      const x=min.x+(max.x-min.x)*u,y=min.y+(max.y-min.y)*v
      expect.soft(hit({...closeViews[view],node:name,offset:[x,y,min.z]}),view+' '+name+' '+u+','+v).toBe(name)
    }
  }
  for(const view of walkTargets) {
    const name=view.node!
    const guards:Record<string,string>={'bus-switch':'bus-transfer','standby-switch':'standby-power',bat:'bat-guard'}
    expect.soft(hit(view),name).toBe(guards[name]??name)
  }
  for(const node of systemNodes) {
    const actual=hit(aimAt(node))
    expect.soft(systemAction(actual),node+' → '+actual).toBe(node==='bat'?'bat-guard':node)
  }
  for(const node of engineNodes) {
    const actual=hit(aimAt(node))
    expect.soft(engineAction(actual),node+' → '+actual).toBe(node==='bat'?'bat-guard':node)
  }
  for(const node of modeNodes) {
    const actual=hit(modeView(node))
    expect.soft(modeAction(actual),node+' → '+actual).toBe(node)
  }
  for(const [label,name,queries] of [
    ['FIRE WARN','Red',['FIRE WARN','fire','火警','火警灯']],
    ['MASTER CAUTION','Warning',['MASTER CAUTION','主注意灯']]
  ] as const) {
    for(const query of queries) {
      const card=findControls(query)[0]
      expect.soft(card,query).toMatchObject({id:'caution',classroom:'仅辨认'})
      expect.soft(hit(locatePart(card.id,normalize(query))!),query).toBe(name)
    }
    for(const prefix of ['','right-']) {
      const node=hit(aimAt(prefix+name))
      expect.soft(pickPart(node)).toMatchObject({id:'caution',label,side:prefix?'副驾驶侧':'机长侧'})
      expect.soft(move({},node)).toEqual({state:{},message:'仅辨认'})
    }
  }
  expect(hit(locatePart(findControls('FIRE SWITCH')[0].id,'FIRESWITCH')!)).toBe('fire-1')
  for(const card of controls) {
    const view=locatePart(card.id)
    if(!view) continue
    const expected=view.node??(card.id==='pfd'||card.id==='du'||card.id==='fma'?'pfd':card.id)
    const actual=hit(view)
    expect.soft(pickPart(actual).id,card.id+' → '+actual).toBe(expected==='bat'?'bat-guard':pickPart(expected).id)
  }
  for(const [node,angle] of [['start-1',-1.16],['start-2',-1.16],['thrust-1',-.33],['thrust-2',-.33],['flaps',.96],['speed-brake',.93]] as const) {
    scene.getObjectByName(node)!.rotation.x=angle
    scene.updateMatrixWorld(true)
    expect.soft(hit(aimAt(node)),node+' 变位后').toBe(node)
  }
  // 观察护盖两侧边缘和实际杆头。合盖时杆头被挡，翻开后才可直接抓住。
  const meshes:Record<string,Mesh>={}
  scene.traverse(obj=>{if(obj instanceof Mesh) meshes[obj.name]=obj})
  const pose=boeingMechanisms(meshes),drive=mechanics()
  const state=initialPower('apu')
  drive.begin(0)
  pose({state},drive.move)
  scene.updateMatrixWorld(true)
  for(const x of [-.0085,.0085])
    expect(hit({...aimAt('bat-guard'),offset:[x,-.016,.014]})).toBe('bat-guard')
  const cap={...aimAt('bat'),offset:[0,0,.016] as [number,number,number]}
  expect(hit(cap)).toBe('bat-guard')
  state.guardOpen=true
  pose({state},drive.move)
  scene.updateMatrixWorld(true)
  expect(hit(cap)).toBe('bat')
  for(const sign of [1,-1]) {
    drive.begin(1)
    const pulse={node:'grd-pwr',sign,held:true}
    pose({state,pulse},drive.move)
    drive.frame(400)
    pose({state,pulse},drive.move)
    drive.frame(400)
    expect(meshes['grd-pwr'].rotation.x).toBeCloseTo(.43*sign)
    pose({state,pulse:{node:'grd-pwr',sign}},drive.move)
    drive.frame(95)
    expect(Math.abs(meshes['grd-pwr'].rotation.x)).toBeLessThan(.2)
    drive.frame(400)
    expect(meshes['grd-pwr'].rotation.x).toBe(0)
  }
  // 回中途中反向瞬拨，松手早于下一帧也要先经过 OFF 再回中。
  const node='apu-gen-1'
  pose({state,pulse:{node,sign:1,held:true}},drive.move)
  drive.frame(120)
  pose({state,pulse:{node,sign:1}},drive.move)
  drive.frame(40)
  expect(meshes[node].rotation.x).toBeGreaterThan(0)
  pose({state,pulse:{node,sign:-1,held:true}},drive.move)
  pose({state,pulse:{node,sign:-1}},drive.move)
  drive.frame(95)
  expect(meshes[node].rotation.x).toBeLessThan(0)
  drive.frame(400)
  expect(meshes[node].rotation.x).toBe(0)
  for(const [guard,node] of [['bus-transfer','bus-switch'],['standby-power','standby-switch']]) {
    scene.getObjectByName(guard)!.rotation.y=-1.75
    scene.updateMatrixWorld(true)
    expect.soft(hit(aimAt(node)),guard+' 开盖后').toBe(node)
  }
})

test('同一区域的同义卡片保留被点中的确切键、档位与灯名，读窗不会冒充旋钮',()=>{
  for(const [node,label] of [
    ['cdu-ALegend','A'],['right-lsk-3rLegend','3R'],['right-rtp-active','ACTIVE'],['rtp-standby','STANDBY'],
    ['hyd-1Cap','ELEC 2'],['hyd-2Cap','ELEC 1'],['hyd-low-2Text','ELEC 1 · LOW PRESSURE'],
    ['fuel-fwd-2LowText','FWD · LOW PRESSURE'],['xpdr-2Legend','2'],['headingWindow','HEADING 窗'],
    ['right-mic-0Legend','VHF 1'],['right-audio-0Lamp','VHF 1'],['start-2Cap','ENGINE START LEVER']
  ]) expect(pickPart(node).label,node).toContain(label)
  expect(pickPart('right-cdu-vnavLegend').item?.zone).toBe('pedestal')
})

test('调谐与音频发射选择区分键、独立指示和通道，气源灯标出侧别',()=>{
  for(const [node,id,side,label] of [
    ['right-rtp-2Legend','rtp','副驾驶侧','VHF 3'],
    ['rtp-on-1','rtp','机长侧','VHF 2 · 指示灯'],
    ['right-mic-on-4','acp','副驾驶侧','HF 2 · 指示灯'],
    ['nav-CLRLegend','nav','机长侧','CLR'],
    ['bleed-flag-2-0Text','packs','右侧','PACK'],
    ['bleed-flag-1-2Text','eng-bleed','左侧','BLEED'],
    ['right-trim-2','electric-trim','副驾驶侧','STABILIZER TRIM'],
    ['trim-1','electric-trim','机长侧','STABILIZER TRIM'],
    ['chart-light','map-light','机长侧','CHART']
  ]) {
    const hit=pickPart(node)
    expect.soft(hit,node).toMatchObject({id,side})
    expect.soft(hit.label,node).toContain(label)
  }
})

test('座舱和平板同源资料分清试拨、读窗与原练习，检索名覆盖印字',()=>{
  for(const [query,id,feedback] of [
    ['启动选择器','engine-start','GRD'],['发动机启动手柄','start-levers','IDLE'],
    ['iRs','irs','ALIGN'],['同轴调谐','rtp','内圈'],['PANEL','panel','泛光'],
    ['自动油门断开','at-disc','弹回'],['角度选择','heading','预选窗'],
    ['CLR','scratchpad','键帽'],['备用电源','standby-power','护盖']
  ]) {
    const card=findControls(query).find(c=>c.id===id)
    expect.soft(card?.mechanism,query).toContain(feedback)
  }
})

test('两侧驾驶盘的中央衬垫与夹条同盘转动，遮阳板围绕各自铰链定位',()=>{
  for(const side of ['','right-']) {
    for(const detail of ['Pad','Mark','Clip','Marker'])
      expect.soft(pickPart(side+'wheel'+detail).node).toBe(side+'wheel')
    expect.soft(aimAt(side+'shade').node).toBe(side+'shade')
  }
})

test('固定印字只读，左右旋钮及发动机编号保留侧别，共用档位不强加侧别',()=>{
  const state={heading:7,'start-1':1}
  for(const [name,id,label,side] of [
    ['engine-startLabel','engine-start','ENGINE START',undefined],
    ['eng-start-1-grdLabel','engine-start','GRD','1 号'],['eng-start-2-contLabel','engine-start','CONT','2 号'],
    ['start-1Label','start-levers','ENGINE START LEVER','1 号'],['start-2Label','start-levers','ENGINE START LEVER','2 号'],
    ['idleLabel','start-levers','IDLE',undefined],['cutoffLabel','start-levers','CUTOFF',undefined],
    ['headingLabel','heading','HEADING',undefined],['courseLabel','course','COURSE','机长侧'],
    ['right-courseLabel','course','COURSE','副驾驶侧'],['fdLabel','fd','F/D','机长侧'],
    ['right-fdLabel','fd','F/D','副驾驶侧'],['spd-intvLabel','speed','SPD INTV',undefined]
  ] as const) {
    const part=pickPart(name)
    expect.soft(part,name).toMatchObject({node:name,id,label,side,touch:undefined})
    expect.soft(part.item?.id,name).toBe(id)
    for(const action of [undefined,'forward','back','press'] as const)
      expect.soft(move(state,part.node,action),name).toEqual({state,message:'仅辨认'})
  }
})

test('遮光板实物报准确铭牌，按相同设备分区检索定位同一张卡',()=>{
  for(const [node,label,id] of [
    ['spd-intv','SPD INTV','speed'],['alt-intv','ALT INTV','altitude'],['n1Legend0','N1','mcp'],
    ['locLegend1','VOR LOC','mcp'],['co','C/O','speed'],['vs','VERT SPEED','vs']
  ]) {
    const part=pickPart(node)
    expect.soft(part,node).toMatchObject({id,label})
    expect.soft(findControls(label,'glareshield')[0]?.id,label).toBe(id)
  }
  for(const [key,label] of [
    ['baro','BARO'],['range','RANGE'],['minimums','MINS'],['efis','MODE'],['fpv','FPV'],['mtrs','MTRS'],
    ['wxr','WXR'],['sta','STA'],['wpt','WPT'],['arpt','ARPT'],['data','DATA'],['pos','POS'],['terr','TERR'],
    ['vor1','VOR 1'],['vor2','VOR 2']
  ]) {
    for(const prefix of ['','right-']) {
      const part=pickPart(prefix+key)
      expect.soft(part,part.node).toMatchObject({id:'efis',label,side:prefix?'副驾驶侧':'机长侧'})
      expect.soft(findControls(label,'glareshield')[0]?.id,label).toBe('efis')
    }
  }
  expect(findControls('VOR/LOC','glareshield')[0]?.id).toBe('mcp')
  expect(findControls('N1','displays')[0]?.id).toBe('engine')
  expect(findControls('N1','pedestal')[0]?.id).toBe('perf')
})

test('顶板安全带提示共用，左右驾驶座仍分别标注',()=>{
  expect(pickPart('seat').side).toBe('机长侧')
  expect(pickPart('right-seat').side).toBe('副驾驶侧')
  for (const node of ['seat-belts','seat-beltsLabel']) {
    expect.soft(pickPart(node)).toMatchObject({id:'belts',side:undefined})
  }
})
