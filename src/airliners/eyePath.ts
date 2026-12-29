import { type Object3D, Raycaster, Vector3 } from 'three'

// 切换眼点时只在起步投射一次。驾驶盘或座椅挡住直线时，先退到两座之间的空隙。
export function detour(scene:Object3D,from:Vector3,to:Vector3) {
  const distance=from.distanceTo(to)
  if(!distance) return
  const ray=new Raycaster(from,to.clone().sub(from).normalize(),0,distance)
  if(ray.intersectObject(scene,true).length) return new Vector3(0,-.13,-.16)
}
