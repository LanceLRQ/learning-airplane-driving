import { Mesh, type Object3D, type Vector3 } from 'three'
import type { AfcsInput } from './autopilot'
import { turnHpa } from './altimeter'
import { pfdKey, type softkeys } from './transponder'
import { audioButtons, items, momentary } from './catalog'
import { comVolume, comPair, navPair, navVolume, initial, type Command, type FmsInput, type Control, type Panel } from './panel'

const rockers = ['Alt','Bat','Bus1','Bus2'] as const
const switches = ['Beacon','Landing','Taxi','NavLight','Strobe','FuelPump','Pitot'] as const
const knobs = ['Dim','DimStandby','DimPedestal','DimAvionics'] as const
const dials = ['Heading','Course','CourseInner','Altitude','AltitudeInner','Range','NAV','NAVInner',
  'NAVVolume','COM','COMInner','COMVolume'] as const
const overhead = ['FloodLeft','FloodRight','DomeSwitch'] as const
export const names = [
  'Plate', 'Screen', 'FMS','FMSInner','MfdFMS','MfdFMSInner', 'Glass', 'MfdScreen', 'MfdGlass', 'Legend', 'StandbyInk', 'AvionicsInk',
  'PedestalInk', 'CompassInk', 'FixedInk', 'Screw', 'TestLamp', 'Backup', 'Key', 'KeyRing', 'Standby',
  ...rockers, ...switches, ...knobs, ...dials, ...dials.map(n => `Mfd${n}` as const),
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

export const handles = ['AltStatic','Flaps','FuelShutoff','FuelSelector','ParkBrake'] as const

export function positionHandles(m: ReturnType<typeof parts>, c: Panel['controls']) {
  m.AltStatic.position.z = -.608 + .013*c.AltStatic
  m.Flaps.position.y = -.334 - .0135*c.Flaps
  m.FuelShutoff.position.z = -.546 + .038*(1-c.FuelShutoff)
  m.FuelSelector.rotation.y = -Math.PI/2*c.FuelSelector
  // 手柄先拉到底，再转动锁止。释放时沿原路返回。
  m.ParkBrake.position.z = -.605 + .045*Math.min(1,2*c.ParkBrake)
  m.ParkBrake.rotation.z = Math.PI/2*Math.max(0,2*c.ParkBrake-1)
}

// 所有行程都以建模支点为基准。不要根据上一帧的矩阵累加，回放和重置会跳过中间帧。
export function positionParts(m: ReturnType<typeof parts>, p: Panel) {
  const c = p.controls
  positionHandles(m,c)
  for (const id of rockers) m[id].rotation.x = -.3*c[id]
  for (const id of switches) m[id].rotation.x = -.65*c[id]
  for (const id of knobs) m[id].rotation.z = dimmerAngle(c[id])
  for (const id of overhead) m[id].position.y = (id === 'DomeSwitch' ? .310 : .312) + .0022*c[id]
  m.Standby.rotation.x = -.54*c.Standby
  m.Key.rotation.z = -.52*c.Key
  m.KeyRing.rotation.z = -m.Key.rotation.z
  m.Backup.position.z = -.609 - .002*c.Backup
  m.Throttle.position.z = -.583 + .052*(1-c.Throttle)
  m.Mixture.position.z = -.583 + .045*(1-c.Mixture)
  m.CabinHeat.position.z = -.61 + .028*c.CabinHeat
  m.CabinAir.position.z = -.61 + .028*c.CabinAir
  m.FlapIndicator.position.y = -.334 - .00135*p.flapAngle
  m.TrimWheel.rotation.x = 3*Math.PI*c.TrimWheel
  m.TrimPointer.position.y = -.498 - .048*c.TrimWheel
  m.YokeMapKnob.rotation.y = -4*c.YokeMapKnob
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
  m.FMS.rotation.z=-.24*p.nearest.outer
  m.FMSInner.rotation.z=-.24*p.nearest.inner
  m.MfdFMS.rotation.z=-.24*p.mfdPage.outer
  m.MfdFMSInner.rotation.z=-.24*p.mfdPage.inner
  const standby=comPair(p)[1], nav=navPair(p)[1]
  for (const side of ['','Mfd'] as const) {
    for (const dial of dials) {
      const {id,step} = binding(dial)!
      const tick = step ?? items[id].scale![2]
      const value = dial==='COMInner' ? standby%1000 : dial==='COM' ? standby :
        dial==='NAVInner' ? nav%100 : dial==='NAV' ? nav :
        id==='COMVolume' ? comVolume(p) : id==='NAVVolume' ? navVolume(p) : c[id]
      const angle = id.endsWith('Volume') ? dimmerAngle(value) : -.24*Math.floor(value/tick)
      m[`${side}${dial}`].rotation.z = angle
    }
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

export function controls(send: (command: Command) => void) {
  let drag: (Hit & Binding & {node:Object3D; value:number; held:boolean; moved:boolean; started:number; hpa:boolean}) | undefined
  let fms:(Hit & {steps:number;moved:boolean;screen:FmsInput['screen'];started:number;pan:boolean;horizontal:number})|undefined
  const turn=(action:FmsInput['action'],steps=1,screen:FmsInput['screen']='display')=>send({type:'FMS',screen,action,steps})
  const set = (id:Control,value:number) => send({type:'SET', id, value})

  function cancel(pointerId?: number) {
    if (pointerId===undefined || pointerId===fms?.pointerId) fms=undefined
    if (!drag || pointerId !== undefined && drag.pointerId !== pointerId) return
    const { held,id } = drag
    drag = undefined
    if (id==='PttL' || id==='PttR') send({type:'RELEASE',id})
    else if (held) send({ type:'RELEASE' })
  }

  function rotate(from:NonNullable<typeof drag>,steps:number) {
    const {id,screen,value}=from
    const step=from.step ?? items[id].scale![2]
    if (step<1) return
    send({type:'SET',id,screen,value:id==='Baro' && from.hpa?turnHpa(value,steps):value+steps*step})
  }

  return {
    cancel,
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
      if (start) set('Key',4)
      if (test) set('Standby',-1)
      if (id === 'BrakeL' || id === 'BrakeR' || id==='PttL' || id==='PttR') set(id,1)
      if (id === 'Rudder') set(id,hit.direction!)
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
      cancel()
      const hit=identify(e.object,e.point)
      if (from.held || from.moved || e.button !== 0 || hit?.node !== from.node || hit.id!==from.id ||
        Math.hypot(e.clientX-from.clientX,e.clientY-from.clientY) > 4) return
      const { id,value,shiftKey } = from
      const by = shiftKey ? -1 : 1
      if (id==='COM' || id==='NAV') {
        if (hit.screen!==from.screen) return
        if (from.node.name==='Button' && performance.now()-from.started>=1000) return
        send({type:id,action:from.node.name==='Button'?'swap':from.step?'outer':'push',steps:by,screen:from.screen!})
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
