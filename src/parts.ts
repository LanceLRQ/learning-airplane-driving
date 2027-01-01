import { Mesh, type Object3D, type Vector3 } from 'three'
import { knobWheel } from './knobWheel'
import { immediate, type Move } from './mechanics'
import type { AfcsInput } from './autopilot'
import { turnHpa } from './altimeter'
import { pfdKey, type softkeys } from './transponder'
import { audioButtons, items, momentary } from './catalog'
import { comVolume, comPair, navPair, navVolume, initial, type Command, type FmsInput, type Control, type Panel } from './panel'

const rockers = ['Alt','Bat','Bus1','Bus2'] as const
const rocker = (id:Control)=>rockers.some(name=>name===id)
const switches = ['Beacon','Landing','Taxi','NavLight','Strobe','FuelPump','Pitot'] as const
const knobs = ['Dim','DimStandby','DimPedestal','DimAvionics'] as const
const dials = ['Heading','Course','CourseInner','Altitude','AltitudeInner','Range'] as const
const radioDials = ['NAV','NAVInner','NAVVolume','COM','COMInner','COMVolume'] as const
const overhead = ['FloodLeft','FloodRight','DomeSwitch'] as const
export const names = [
  'Plate', 'Button', 'Screen', 'FMS','FMSInner','MfdFMS','MfdFMSInner', 'Glass', 'MfdScreen', 'MfdGlass', 'Legend', 'StandbyInk', 'AvionicsInk',
  'PedestalInk', 'CompassInk', 'FixedInk', 'Screw', 'TestLamp', 'Backup', 'Key', 'KeyRing', 'Standby',
  ...rockers, ...switches, ...knobs, ...dials, ...radioDials, ...[...dials,...radioDials].map(n => `Mfd${n}` as const),
  'Throttle','Mixture','Flaps','FlapIndicator','AltStatic','CabinHeat','CabinAir','TrimWheel',
  'TrimPointer','ParkBrake','FuelShutoff','FuelSelector','Yoke','RightYoke','YokeMapLamp','YokeMapKnob',
  'PedalL','PedalR','BrakeL','BrakeR','CopilotPedalL','CopilotPedalR','CopilotBrakeL','CopilotBrakeR',
  ...overhead, 'FloodLeftLens', 'FloodRightLens', 'DomeLens', 'CourtesyLens'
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

// GLB 中主屏右缘与音频板左缘之间的分界（米）。
export const pfdRightEdge = .15

export const dimmerAngle = (dim: number) => (.5 - dim) * (Math.PI - 1.16)

export type RadioKnobs=Partial<Record<`${''|'Mfd'}${typeof radioDials[number]}`,number>>

// 只记录实际调节的屏框和轴。换频、选台和自动填频都不会带动手边的旋钮。
export function tuneKnobs(knobs:RadioKnobs,event:Command,before:Panel,after:Panel):RadioKnobs {
  if(event.type!=='COM' && event.type!=='NAV' && event.type!=='SET') return knobs
  if(event.type!=='SET' && event.action!=='outer' && event.action!=='inner') return knobs
  const side=event.screen==='mfd'?'Mfd':''
  if(event.type==='SET' && (event.id==='COMVolume'||event.id==='NAVVolume')) {
    const volume=event.id==='COMVolume'?comVolume:navVolume
    const dial=`${side}${event.id}` as const
    const delta=volume(after)-volume(before)
    return delta?{...knobs,[dial]:(knobs[dial]??initial[event.id])+delta}:knobs
  }
  const radio=event.type==='SET'?event.id:event.type
  if(radio!=='COM'&&radio!=='NAV') return knobs
  const pair=radio==='COM'?comPair:navPair
  const from=pair(before)[1],to=pair(after)[1]
  if(from===to) return knobs
  const name=`${side}${radio}` as const
  const inner=`${name}Inner` as const
  if(event.type==='SET') {
    // 侧栏滑块可同时跨过整兆赫和小数刻度。
    const unit=radio==='COM'?1000:100,tick=radio==='COM'?25:5
    const shortest=(delta:number,size:number)=>delta-Math.round(delta/size)*size
    return {...knobs,[name]:(knobs[name]??0)+shortest(Math.floor(to/unit)-Math.floor(from/unit),radio==='COM'?19:10),
      [inner]:(knobs[inner]??0)+shortest(to%unit-from%unit,unit)/tick}
  }
  const dial=event.action==='inner'?inner:name
  return {...knobs,[dial]:(knobs[dial]??0)+event.steps}
}

// 所有行程使用建模支点。位置与角度只用于绘制，不写回机型。
export function positionParts(m: ReturnType<typeof parts>, p: Panel, move:Move=immediate, radio:RadioKnobs={}) {
  const c = p.controls
  move('AltStatic',c.AltStatic,v=>m.AltStatic.position.z=-.608+.013*v)
  move('Flaps',c.Flaps,v=>m.Flaps.position.y=-.334-.0135*v,180)
  move('FuelShutoff',c.FuelShutoff,v=>m.FuelShutoff.position.z=-.546+.038*(1-v),180)
  move('FuelSelector',c.FuelSelector,v=>m.FuelSelector.rotation.y=-Math.PI/2*v,190)
  move('ParkBrake',c.ParkBrake,v=>{
    // 先拉到底再转动锁止，释放时沿原路返回。
    m.ParkBrake.position.z=-.605+.045*Math.min(1,2*v)
    m.ParkBrake.rotation.z=Math.PI/2*Math.max(0,2*v-1)
  },290)
  for(const id of rockers) move(id,c[id],v=>m[id].rotation.x=-.3*v)
  for(const id of switches) move(id,c[id],v=>m[id].rotation.x=-.65*v)
  for(const id of knobs) move(id,c[id],v=>m[id].rotation.z=dimmerAngle(v))
  for(const id of overhead) move(id,c[id],v=>m[id].position.y=(id==='DomeSwitch'?.310:.312)+.0022*v)
  move('Standby',c.Standby,v=>m.Standby.rotation.x=-.54*v)
  move('Key',c.Key,v=>{
    m.Key.rotation.z=-.52*v
    m.KeyRing.rotation.z=-m.Key.rotation.z
  },135)
  move('Backup',c.Backup,v=>m.Backup.position.z=-.609-.002*v,90)
  move('Throttle',c.Throttle,v=>m.Throttle.position.z=-.583+.052*(1-v),92)
  move('Mixture',c.Mixture,v=>m.Mixture.position.z=-.583+.045*(1-v),92)
  move('CabinHeat',c.CabinHeat,v=>m.CabinHeat.position.z=-.61+.028*v)
  move('CabinAir',c.CabinAir,v=>m.CabinAir.position.z=-.61+.028*v)
  m.FlapIndicator.position.y = -.334 - .00135*p.flapAngle
  move('TrimWheel',c.TrimWheel,v=>{
    m.TrimWheel.rotation.x=3*Math.PI*v
    m.TrimPointer.position.y=-.498-.048*v
  },92)
  move('YokeMapKnob',c.YokeMapKnob,v=>m.YokeMapKnob.rotation.y=-4*v)
  for (const yoke of [m.Yoke,m.RightYoke]) {
    yoke.rotation.z = -Math.PI/2*c.Roll
    yoke.position.z = -.426 + .066*c.Pitch
  }
  for (const side of ['','Copilot'] as const) {
    m[`${side}PedalL`].rotation.x = .31*c.Rudder
    m[`${side}PedalR`].rotation.x = -.31*c.Rudder
    m[`${side}BrakeL`].rotation.x = -.25*c.BrakeL
    m[`${side}BrakeR`].rotation.x = -.25*c.BrakeR
  }
  for(const [name,turns] of [['FMS',p.nearest.outer],['FMSInner',p.nearest.inner],
    ['MfdFMS',p.mfdPage.outer],['MfdFMSInner',p.mfdPage.inner]] as const)
    move(name,turns,v=>m[name].rotation.z=-.24*v)
  for (const side of ['','Mfd'] as const) {
    for(const dial of radioDials) {
      const name=`${side}${dial}` as const
      if(dial==='COMVolume'||dial==='NAVVolume') move(name,radio[name]??initial[dial],v=>m[name].rotation.z=dimmerAngle(v))
      else move(name,radio[name]??0,v=>m[name].rotation.z=-.24*v,105)
    }
    for(const dial of dials) {
      const {id,step}=binding(dial)!
      const tick=step??items[id].scale![2]
      const name=`${side}${dial}` as const
      move(name,Math.floor(c[id]/tick),v=>m[name].rotation.z=-.24*v,105,undefined,id==='Heading'||id==='Course'?360:undefined)
    }
  }
}

// 两屏和音频板共用网格。只索引各键的键帽与字面顶点，保留原射线命中对象。
export function keycaps(m: ReturnType<typeof parts>) {
  function slot(x:number,y:number) {
    if(Math.abs(x-173)<16) return 'audio'+Math.round(x/15)+'-'+Math.round((-17-y)/12.25)
    const side=x>200?'mfd':'pfd'
    const dx=x-(side==='mfd'?346:0)
    if(y< -183) return side+'soft'+Math.round(dx/16.85+5.5)
    if(y> -40) return side+(dx>0?'com':'nav')
    return side+(dx<0?'afcs':'fms')+(Math.abs(dx)>126.5?'outer':'inner')+Math.round((-y-(dx<0?104:134))/11)
  }
  const keys=new Map<string,Array<[typeof m.Button.geometry.attributes.position,number,number]>>()
  for(const mesh of [m.Button,m.AvionicsInk]) {
    const position=mesh.geometry.attributes.position
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i)*1000,y=position.getY(i)*1000,z=position.getZ(i)
      if(z< (mesh===m.Button?-.614:-.611)||z>-.609||y> -12||y< -190||x< -141||x>487) continue
      const id=slot(x,y)
      if(!keys.has(id)) keys.set(id,[])
      keys.get(id)!.push([position,i,z])
    }
  }
  return (point:Vector3,move:Move)=>{
    const id=slot(point.x*1000,point.y*1000)
    const vertices=keys.get(id)
    if(!vertices) return
    move(id,0,offset=>{
      for(const [position,i,z] of vertices) position.setZ(i,z+offset)
      m.Button.geometry.boundsTree?.refit()
      m.Button.geometry.attributes.position.needsUpdate=true
      m.AvionicsInk.geometry.attributes.position.needsUpdate=true
    },180,-.00085)
  }
}

type Binding = { id:Control; screen?:'display'|'mfd'; step?:number; direction?:number }
function binding(name: string): Binding | undefined {
  const key = name.replace(/^(Mfd|Copilot)/,'')
  switch (key) {
    case 'RightYoke': case 'Yoke': return {id:'Roll'}
    case 'PedalL': return {id:'Rudder', direction:-1}
    case 'PedalR': return {id:'Rudder', direction:1}
    case 'NAV': return {id:'NAV',step:100}
    case 'COM': return {id:'COM',step:1000}
    case 'Altitude': return {id:'Altitude',step:1000}
    case 'NAVInner': return {id:'NAV'}
    case 'COMInner': return {id:'COM'}
    case 'AltitudeInner': return {id:'Altitude'}
    case 'Course': return {id:'Baro'}
    case 'CourseInner': return {id:'Course'}
    case 'CabinHeat': case 'CabinAir': return {id:key,direction:-1}
  }
  if (Object.hasOwn(initial,key)) return {id:key as Control}
}

type Hit = Pick<PointerEvent, 'pointerId' | 'clientX' | 'clientY' | 'button' | 'shiftKey'> & { object:Object3D; point?:Vector3 }

// AP 有独立网格，双片配平和话筒键与装饰共用网格。只在实际命中的盘面用局部毫米坐标区分。
export function yokeKey(object:Object3D,point?:Vector3) {
  const yoke = object.name==='Yoke' || object.name==='RightYoke' ? object : object.parent
  if (!yoke || yoke.name!=='Yoke' && yoke.name!=='RightYoke') return
  if (object.name==='YokeAP') return {yoke,mark:'AP DISC'}
  if (!point) return
  const {x,y,z}=yoke.worldToLocal(point.clone()).multiplyScalar(1000)
  if (z>56.8 && Math.abs(x-99)<=12.1 && Math.abs(y-71)<=12.1) return {yoke,mark:'MIC / PTT'}
  if (yoke.name==='Yoke' && z>56.8 && Math.abs(x+101)<=7.8 && Math.abs(y-71)<=10.1) return {yoke,mark:'TRIM'}
}

// 随轴运动的轴帽、钥匙槽和握把共享父机构，双层旋钮和脚刹优先命中自身。
export function identify(object: Object3D,point?:Vector3) {
  if (object.name==='Grip' && point && Math.hypot(point.x-.236,point.y+.277)<.006 && point.z>-.618)
    return {id:'StandbyBaro' as const,node:object}
  if (object.name==='Button' && point && Math.abs(point.z*1000+610)<3) {
    const key=audioButtons.find(([,x,y])=>Math.abs(point.x*1000-x)<=5.5 && Math.abs(point.y*1000-y)<=3.3)
    if (key) return {id:key[0],node:object}
  }
  if (object.name==='Button' && point && Math.abs(point.y*1000+30)<3.3 && Math.abs(point.z*1000+610)<3) {
    const right=point.x>.2
    const x=point.x*1000-(right?346:0)
    if (Math.abs(Math.abs(x)-119)<5.3)
      return {id:x>0?'COM' as const:'NAV' as const,node:object,screen:right?'mfd' as const:'display' as const}
  }
  for (let obj: Object3D | null = object; obj; obj=obj.parent) {
    const hit = binding(obj.name)
    if (hit && ['COM','NAV','COMVolume','NAVVolume','Course','Baro','Heading','Altitude'].includes(hit.id)) hit.screen=obj.name.startsWith('Mfd')?'mfd':'display'
    if (hit?.id==='Roll') {
      const key=yokeKey(object,point)
      if (key?.mark==='MIC / PTT') return {id:obj.name==='Yoke'?'PttL' as const:'PttR' as const,node:obj}
      if (key) return
    }
    if (hit) return {...hit, node:obj}
  }
}
export function afcsKey(object:Object3D,point:Vector3) {
  if (object.name!=='Button' || Math.abs(point.z+.61)>.006) return
  const x=point.x-(point.x>.2 ? .346 : 0)
  if (Math.abs(point.y+.104)<.0035) {
    if (Math.abs(x+.134)<.006) return 'AP'
    if (Math.abs(x+.119)<.006) return 'FD'
  }
  if (Math.abs(point.y+.115)<.0035) {
    if (Math.abs(x+.134)<.006) return 'HDG'
    if (Math.abs(x+.119)<.006) return 'ALT'
  }
  if (Math.abs(x+.134)<.006) {
    if (Math.abs(point.y+.126)<.00345) return 'NAV'
    if (Math.abs(point.y+.137)<.00345) return 'APR'
  }
  if (Math.abs(point.y+.1476)<.00345) {
    if (Math.abs(x+.134)<.006) return 'VS'
    if (Math.abs(x+.119)<.006) return 'FLC'
  }
  if (Math.abs(point.y+.1585)<.00345) {
    if (Math.abs(x+.134)<.006) return 'NOSE +'
    if (Math.abs(x+.119)<.006) return 'NOSE −'
  }
}

// 两屏共用实体网格，限定在实际键帽。只有右屏 CLR 区分长按。
export function fmsKey(object:Object3D,point:Vector3) {
  if (object.name!=='Button' || Math.abs(point.z+.61)>.006) return
  const right=point.x>.2
  const x=point.x-(right ? .346 : 0)
  if (Math.abs(point.y+.134)<.0035) {
    if (Math.abs(x-.119)<.006) return 'direct'
    if (Math.abs(x-.133)<.006) return 'menu'
  }
  if (Math.abs(point.y+.145)<.0035) {
    if (Math.abs(x-.119)<.006) return 'fpl'
    if (Math.abs(x-.133)<.006) return 'proc'
  }
  if (Math.abs(point.y+.156)>.0035) return
  if (Math.abs(x-.119)<.006) return 'clr'
  if (Math.abs(x-.133)<.006) return 'ent'
}
export const fmsDial=(name:string)=>name.endsWith('FMS') || name.endsWith('FMSInner')

export function knobLayer(node?:Object3D) {
  if (node?.name==='COM') return '外圈'
  if (node?.name==='COMInner') return '内帽'
}

export function controls(send: (command: Command) => void) {
  let drag: (Hit & Binding & {node:Object3D; value:number; held:boolean; moved:boolean; scrolled?:boolean; started:number; hpa:boolean; turns?:number; horizontal?:boolean; wheel?:ReturnType<typeof knobWheel>}) | undefined
  let fms:(Hit & {steps:number;moved:boolean;screen:FmsInput['screen'];started:number;pan:boolean;horizontal:number})|undefined
  const turn=(action:FmsInput['action'],steps=1,screen:FmsInput['screen']='display')=>send({type:'FMS',screen,action,steps})
  const set = (id:Control,value:number) => send({type:'SET', id, value})

  function release(pointerId?:number, confirmed=false) {
    if (pointerId===undefined || pointerId===fms?.pointerId) fms=undefined
    if (!drag || pointerId !== undefined && drag.pointerId !== pointerId) return
    const { held,id } = drag
    drag = undefined
    if (id==='PttL' || id==='PttR') send({type:'RELEASE',id})
    else if (held) send(confirmed ? {type:'RELEASE'} : {type:'RELEASE',cause:'interruption'})
  }

  function rotate(from:NonNullable<typeof drag>,steps:number) {
    const {id,screen,value}=from
    const step=from.step ?? items[id].scale![2]
    if (step<1) return
    send({type:'SET',id,screen,value:id==='Baro' && from.hpa?turnHpa(value,steps):value+steps*step})
  }

  return {
    cancel:(pointerId?:number)=>release(pointerId),
    dragging:()=>!!drag || !!fms,
    fms:turn,
    disconnect:()=>send({type:'DISC'}),
    afcs:(screen:FmsInput['screen'],key:AfcsInput['key'])=>send({type:'AFCS',screen,key}),
    eis:(screen:FmsInput['screen'],key:number)=>send({type:'EIS',screen,key}),
    softkey:(page:keyof typeof softkeys,key:number)=>send(pfdKey(page,key)),
    down(e: Hit, c: Panel['controls'], volume=c.COMVolume,navVol=c.NAVVolume,pan=false,hpa=false) {
      if (drag || fms || e.button !== 0) return
      const name=e.object.name
      const clear=e.point && e.point.x>.2 && fmsKey(e.object,e.point)==='clr'
      if (fmsDial(name) || clear || name==='MfdRange' && pan) {
        fms={...e,steps:0,moved:false,screen:clear || name.startsWith('Mfd')?'mfd':'display',
          started:performance.now(),pan:name==='MfdRange',horizontal:0}
        return
      }
      const hit = identify(e.object,e.point)
      if (!hit) return
      const {id} = hit
      const start = id === 'Key' && c.Key === 3 && !e.shiftKey
      const test = id === 'Standby' && e.shiftKey
      drag = { ...e, ...hit, hpa, started:performance.now(), value:id==='COM' || id==='NAV'?0:id==='COMVolume'?volume:id==='NAVVolume'?navVol:c[id], held:start || test || momentary(id), moved:false }
      if (id==='Heading' || knobLayer(hit.node)) drag.wheel=knobWheel()
      if (start) set('Key',4)
      if (test) set('Standby',-1)
      if (id === 'BrakeL' || id === 'BrakeR' || id==='PttL' || id==='PttR') set(id,1)
      if (id === 'Rudder') set(id,hit.direction!)
      return hit.node
    },
    wheel(e:Pick<WheelEvent,'deltaY'|'deltaMode'|'ctrlKey'|'metaKey'>) {
      // 滚动排除松手短按，但不越过连续调节控件的拖动门槛。
      if (fms) fms.moved=true
      if (!drag) return false
      drag.scrolled=true
      if (!drag.wheel || e.ctrlKey || e.metaKey) return false
      // 拖动只累计纵向位移，滚轮直接追加相对步数，避免下次拖动抵消精调。
      const steps=drag.wheel(e)
      if (!steps) return true
      if (drag.id==='Heading') {
        drag.value+=steps
        rotate(drag,drag.turns??0)
      } else send({type:'COM',screen:'display',action:drag.step?'outer':'inner',steps})
      return true
    },
    move(e: Pick<Hit,'pointerId'|'clientX'|'clientY'>) {
      if (fms && fms.pointerId===e.pointerId) {
        const up=fms.clientY-e.clientY
        if (Math.hypot(up,e.clientX-fms.clientX)>4) fms.moved=true
        if (fms.object.name==='Button') return
        const steps=Math.round((fms.pan?-up:up)/(fms.pan?24:9))
        if (fms.pan) {
          const dx=Math.round((e.clientX-fms.clientX)/24)
          if (dx!==fms.horizontal) turn('panX',dx-fms.horizontal,'mfd')
          fms.horizontal=dx
        }
        if (steps!==fms.steps) turn(fms.pan?'panY':fms.object.name.endsWith('FMS')?'outer':'inner',steps-fms.steps,fms.screen)
        fms.steps=steps
        return
      }
      if (!drag || drag.pointerId !== e.pointerId) return
      const {id, value, direction=1} = drag
      const dx = e.clientX - drag.clientX
      const up = drag.clientY - e.clientY
      if (!drag.moved && Math.hypot(dx,up) <= 4) return
      drag.moved = true
      if (id==='COM' || id==='NAV') {
        if (drag.node.name==='Button') return
        const steps=Math.round(up/9)
        if (steps!==value) send({type:id,action:drag.step?'outer':'inner',steps:steps-value,screen:drag.screen!})
        drag.value=steps
      } else if (id==='Heading' || id==='Baro') {
        // BARO 按起手方向计格，跨过内芯时不把横向位移再算一遍。
        if (id==='Baro') drag.horizontal??=Math.abs(dx)>Math.abs(up)
        const steps=Math.round((drag.horizontal?dx:up)/9)
        if (steps!==(drag.turns??0)) rotate(drag,steps)
        drag.turns=steps
      } else if (rocker(id)) {
        if (Math.abs(up)<9 || value===Number(up>0)) return
        drag.value=Number(up>0)
        set(id,drag.value)
      } else if (id==='Throttle' || id==='Mixture') {
        set(id,value+up/(drag.shiftKey?700:140))
        return id
      } else if (id === 'Roll') {
        set(id,dx/120)
        set('Pitch',-up/120)
      } else if (id === 'FuelShutoff' || id === 'ParkBrake' || id === 'AltStatic') {
        if (Math.abs(up) >= 15) set(id,Number(id === 'FuelShutoff' ? up > 0 : up < 0))
      } else if (id === 'FuelSelector') set(id,value+dx/60)
      else if (id === 'Flaps') set(id,value-up/38)
      else if (id === 'TrimWheel') set(id,value-up/140)
      else if (id === 'Standby' && !drag.shiftKey) {
        drag.held = up < -15
        set(id,drag.held ? -1 : up > 15 ? 1 : 0)
      } else if (!drag.held) {
        const scale = items[id].scale
        if (!scale) return
        const distance = Math.abs(dx)>Math.abs(up) ? dx : up*direction
        if (id==='COMVolume' || id==='NAVVolume') send({type:'SET',id,value:value+distance/140,screen:drag.screen})
        else if (scale[2] === .01) set(id,value+distance/140)
        else rotate(drag,Math.round(distance/9))
      }
    },
    up(e: Hit) {
      if (fms && fms.pointerId===e.pointerId) {
        if (!fms.moved && e.button===0 && e.object===fms.object && Math.hypot(e.clientY-fms.clientY,e.clientX-fms.clientX)<=4) {
          if (fms.pan) turn('pointer',1,'mfd')
          else if (fms.object.name==='Button') turn(performance.now()-fms.started>=1000?'home':'clr',1,'mfd')
          else turn(fms.object.name.endsWith('FMS')?'outer':'push',fms.shiftKey?-1:1,fms.screen)
        }
        fms=undefined
        return
      }
      const from = drag
      if (!from || from.pointerId !== e.pointerId) return
      if (from.id==='PttL' || from.id==='PttR') {
        drag=undefined
        set(from.id,0)
        return
      }
      release(e.pointerId,true)
      const hit=identify(e.object,e.point)
      if (from.held || from.moved || from.scrolled || e.button !== 0 || hit?.node !== from.node || hit.id!==from.id ||
        Math.hypot(e.clientX-from.clientX,e.clientY-from.clientY) > 4) return
      const { id,value,shiftKey } = from
      const by = shiftKey ? -1 : 1
      if (id==='COM' || id==='NAV') {
        if (hit.screen!==from.screen) return
        if (from.node.name==='Button' && performance.now()-from.started>=1000) return
        send({type:id,action:from.node.name==='Button'?'swap':from.step?'outer':'push',steps:by,screen:from.screen!})
      } else if (rocker(id)) {
        // 按下时以摇臂支点分出两端。中间 6 mm 保留原单击切换。
        const dy=(from.point?.y ?? from.node.position.y)-from.node.position.y
        const target=Math.abs(dy)<.003 ? 1-value : Number(dy>0)
        if (target!==value) set(id,target)
      } else if (from.node.name==='MfdRange') turn('pointer',1,'mfd')
      else if (id==='NAVVolume' && hit.screen===from.screen) {
        send({type:'NAV',action:'id',steps:1,screen:from.screen!})
      } else if (id === 'Key' || id === 'Flaps' || id === 'FuelSelector') set(id, value+by)
      else if (id === 'TrimWheel') set(id, value+.04*by)
      else if (id==='Course') send({type:'CRS',screen:from.screen})
      else if (id==='Heading') send({type:'HDG',screen:from.screen})
      else if (items[id].scale) rotate(from,by)
      else set(id,1-value)
    }
  }
}
