import { Raycaster, type Camera, type Object3D, type Vector3 } from 'three'
import { devices, details, type Device } from './devices'
import { readings, type Control, type Panel } from './panel'
export { devices, details, findDevices, type Device } from './devices'

function eisScreens(p: Panel) {
  const {pfd,mfd} = readings(p)
  return {display:pfd==='on' && (!!p.controls.Backup || mfd!=='on'),mfd:mfd==='on'}
}

export function resolveDevice(d: Device, p: Panel): Device {
  if (!d.readout) return d
  const screens = eisScreens(p)
  if (!screens.display && !screens.mfd) return {...d,view:'display',note:d.note+' 当前屏幕未就绪。'}
  const right = screens.mfd && !(d.view==='display' && screens.display)
  return {...d,view:right?'mfd':'display',node:right?'MfdScreen':'Screen',
    point:[-85.7,(384-d.readout)*158/768,0]}
}

export function explain(id:Control) {
  return details.find(d=>d.controls?.includes(id)) ?? devices.find(d=>d.controls?.includes(id))
}

export const screenNodes = ['Screen','Glass','MfdGlass','MfdScreen']

// 只对已命中的表面做辨认。两块屏框共用布局，文字和小键可以合并在同一网格里。
export function describeHit(obj:Object3D, hit:Vector3, p:Panel, id?:Control):Device|undefined {
  const name = obj.name
  const x = hit.x*1000, y = hit.y*1000, z = hit.z*1000
  const right = x>200
  if (id) {
    const d = explain(id)!
    if (id==='Roll') {
      const local = obj.worldToLocal(hit.clone()).multiplyScalar(1000)
      if (local.x>81 && local.y>53 && local.z>49) return {...devices[13],node:name,view:name==='Yoke'?'home':'copilot'}
      if (name==='RightYoke') return details.find(item=>item.no==='A5')
    }
    if (name.startsWith('Mfd')) return {...d,node:name,view:'mfd'}
    if (name==='Range') return {...d,node:name,view:'display'}
    if (name.startsWith('Copilot')) return {...d,node:name,view:'console'}
    if (name==='PedalR') return {...d,node:name}
    return d
  }
  const dx = x - (right ? 346 : 0)
  if (screenNodes.includes(name)) {
    const view = right ? 'mfd' : 'display'
    if (dx < -66 && eisScreens(p)[view]) {
      const row = 384-(y+100)*768/158
      const item = details.find(d=>d.readout && Math.abs(row-d.readout)<(d.readout===170 ? 92 : 37)
        && (d.readout!==170 || row<244))
      if (item) return {...item,view}
    }
    return devices[right ? 9 : 4]
  }
  if (name==='TestLamp') return devices[2]
  if (name==='HandMic' || name==='HandMicPTT') return devices[19]
  if (name==='PowerOutlet') return devices[22]
  if (name==='AuxAudio' || Math.hypot(x-143,y+611,z+560)<9) return devices[23]
  if (name==='GoAround') return devices[26]
  if (name.endsWith('FMS') || name.endsWith('FMSInner'))
    return {...details.find(d=>d.mark==='FMS')!,node:name,point:[0,0,6],view:right?'mfd':'display'}
  if (Math.abs(z+618)<16) {
    if (Math.abs(x-516)<16 && Math.abs(y+46)<24) return devices[10]
    if (Math.abs(x-561)<22 && Math.abs(y+51)<13) return devices[11]
    if (Math.abs(x-498)<91 && Math.abs(y+251)<46) return devices[14]
    if (Math.abs(x+113)<51 && Math.abs(y+241)<40) return devices[31]
  }
  if (name==='Button' && Math.abs(dx)<145 && y>-192 && Math.abs(z+610)<6) {
    const key = details.find(d=>d.no==='05' && !d.node && d.point &&
      Math.abs(y-d.point[1])<4 && (d.mark==='SOFTKEY' ? Math.abs(dx)<102 : Math.abs(dx-d.point[0])<7))
    if (key) return {...key,view:right?'mfd':'display',point:[x,y,z]}
  }
  if (Math.abs(z+618)<15 && Math.abs(y+249)<40 && x>49 && x<301)
    return devices[x<132 ? 5 : x<218 ? 7 : 8]
  if (Math.abs(z+616)<16 && Math.abs(x-173)<18 && y>-194 && y<-5) return devices[6]
  if (Math.abs(z+620)<14 && y<-310 && y>-400 && x>-182 && x<105) return devices[30]
}

// 只在查找时从眼点投一条射线。第一个实物在目标前方时隐藏标记，避免透视点选。
const ray = new Raycaster()
export function location(device:Device, scene:Object3D, camera:Camera, point:Vector3) {
  if (!device.point) return
  point.set(...device.point).multiplyScalar(.001)
  if (device.node) {
    const obj = scene.getObjectByName(device.node)!
    if (!obj.layers.isEnabled(0)) return
    obj.localToWorld(point)
  }
  ray.ray.origin.copy(camera.position)
  ray.ray.direction.copy(point).sub(camera.position).normalize()
  const hit = ray.intersectObject(scene,true)[0]
  if (!hit || hit.point.distanceTo(point)>.022) return
  point.project(camera)
  if (Math.abs(point.x)<1 && Math.abs(point.y)<1 && Math.abs(point.z)<1) return point
}
