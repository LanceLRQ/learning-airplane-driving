// 眼点以左座为原点，坐标单位米。镜头绕眼点转，横移只发生在换座或探身时。
export const at = (yaw: number, pitch: number, fov: number, x=0, y=0, z=0, lean=0) =>
  ({ yaw, pitch, fov, x, y, z, lean })
export type Pose = ReturnType<typeof at> & { shoulder?:number; base?: {y:number; z:number; dz:number; fov:number} }
export const rest = at(-.157, -.222, 58)
export const views = {
  home: rest,
  power: at(.32, -.29, 32, -.065, -.07, -.16, 1),
  display: at(0, -.065, 32, 0, -.07, -.16, 1),
  lower: at(.21, -.41, 32, 0, -.07, -.16, 1),
  ignition: at(.096, -.092, 31, -.174, -.314, -.204, .75),
  breakers: at(0, .119, 32, -.054, -.398, -.21, 1),
  map: at(.068, .444, 28, -.03, -.414, -.19, .9),
  air: at(-.112, .079, 29, .445, -.387, -.182, .72),
  center: at(0, .025, 37, .173, -.135, -.181, .86),
  altimeter: at(-.204, 0, 21, .181, -.249, -.23, 1.35),
  engine: at(-.093, -.31, 36, .172, -.19, -.153, .85),
  console: at(-.061, -.9, 52, .154, -.226, -.182, .7),
  pedals: at(.106, -.421, 47, 0, -.355, -.105, .62),
  copilot: at(.135, -.205, 58, .346),
  mfd: at(0, -.065, 32, .346, -.07, -.16, 1),
  overhead: at(-.14, 1.27, 71, .106, -.029, -.014),
  left: at(1.53, -.26, 79, .065),
  right: at(-1.53, -.26, 79, .27),
  front: at(-.03, -.145, 32, 0, .125, -.188),
  chair: at(-2.195, -.553, 65, 0, 0, -.128),
  rear: at(-Math.PI, -.652, 67.35, .173, .03, .335),
  dome: at(-Math.PI, .705, 70, .173, .03, .335)
}
export type View = keyof typeof views
export const viewNames: Record<View, string> = {
  home: '驾驶位', power: '电源面板', display: '主飞行显示器', lower: '开关排',
  ignition:'点火与断路器', breakers:'断路器排', map:'驾驶盘下方', air:'座舱通风', center:'音频面板',
  altimeter:'备用高度表', engine: '发动机控制', console: '中央台', pedals: '脚舱', copilot: '副驾驶位',
  mfd: '多功能显示器', overhead: '前顶灯', left: '左舱门', right: '右舱门',
  front: '前风挡', chair: '副座座椅', rear: '后排座椅', dome: '后舱顶灯'
}

export type PracticeView={view:View|'free';pose?:Pose;yoke:boolean}

export function validView(camera:PracticeView) {
  if (!camera || typeof camera.yoke!=='boolean' || typeof camera.view!=='string') return false
  if (camera.view!=='free' && !Object.hasOwn(views,camera.view)) return false
  const p=camera.pose
  if (!p) return p===undefined && camera.view!=='free'
  return [p.x,p.y,p.z,p.fov,p.yaw,p.pitch,p.lean].every(Number.isFinite) &&
    Math.abs(p.x)<=1 && Math.abs(p.y)<=1 && Math.abs(p.z)<=1 && p.fov>=20 && p.fov<=90 &&
    (p.shoulder===undefined || p.shoulder===1 || p.shoulder===-1) &&
    (!p.base || [p.base.y,p.base.z,p.base.dz,p.base.fov].every(Number.isFinite))
}
