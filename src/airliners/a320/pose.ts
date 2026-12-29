import type { Mesh } from 'three'
import type { Move } from '../../mechanics'
import { rest, type Motion } from './cockpit'
import { isModes } from './modes'
import { isAvionics, modes } from './avionics'
import { isEngines, inertial } from './engines'
import type { PowerState } from './power'
import type { Systems } from './systems'

export type Pose={state:PowerState;press?:{id:string;action?:Motion['action']};motion?:Motion;systems?:Systems}

export function airbusMechanisms(meshes:Record<string,Mesh>) {
  const origin=Object.fromEntries(Object.entries(meshes).map(([name,mesh])=>[name,mesh.position.clone()]))
  let previous=rest,last:Pose['press']
  return ({state,systems,press,motion=rest}:Pose,move:Move)=>{
    const x=(id:string,angle:number,ms?:number)=>move(id,angle,v=>meshes[id].rotation.x=v,ms)
    const z=(id:string,angle:number)=>move(id,angle,v=>meshes[id].rotation.z=v)
    const park=(on:boolean)=>move('park-brk',Number(on),v=>{
      // 提起、转过四分之一圈、落入档位。中途松开时仍沿同一条轨迹返回。
      const handle=meshes['park-brk']
      handle.position.z=origin['park-brk'].z+.004*Math.min(1,v*5,(1-v)*5)
      handle.rotation.z=-Math.PI/2*Math.max(0,Math.min(1,(v-.2)/.6))
    },320)
    const latches:Record<string,boolean>={'bat-1':state.bat1,'bat-2':state.bat2,'ext-pwr':state.externalInUse}
    if(systems) {
      if(isModes(systems)) {
        for(const [node,turns] of Object.entries(systems.rotation)) z(node,-turns*.31)
        z('alt-step',systems.step===100?.45:-.52)
        for(const id of ['thrust-1','thrust-2']) x(id,systems.lever==='CL'?-.355:-.67,245)
      }
      if(isAvionics(systems)) {
        for(const side of ['','right-']) x(side+'rmp-on',systems.radioOn?-.84:0)
        z('xpdr-switch1',(1-modes.indexOf(systems.mode))*.74)
        z('rmp-outer',-systems.turns.outer*.31)
        z('rmp-inner',-systems.turns.inner*.31)
      }
      if(isEngines(systems)) {
        for(const id of inertial) z(id,systems.ir[id]?0:.84)
        z('eng-mode',systems.ignition?-.92:0)
        x('eng-1',systems.left.master?-.74:0)
        x('eng-2',systems.right.master?-.74:0)
        park(systems.brake)
        move('speed-brake',systems.armed?.014:.001,v=>meshes['speed-brake'].position.z=v,165)
        move('flaps',systems.flap1?-.037:-.017,v=>meshes.flaps.position.y=v,165)
        for(const id of ['trim-l','trim-r']) x(id,systems.trimUp?-.213:0)
      }
      for(const [id,on] of [
        ['beacon',systems.beacon],['nav-logo',systems.nav],['seat-belts',systems.belts],['dome',systems.dome]
      ] as const) x(id,on?-.84:0)
      Object.assign(latches,{'apu-master':systems.master,'apu-bleed':systems.bleed,'apu-gen':systems.generator,
        'elec-pump-yellow':systems.yellowPump,...systems.pumps})
    }

    // 试拨只保留当前机构。换件时上一件归位，护盖保持至主动合上。
    function demonstrate({node,action,angle}:Motion) {
      if(!node||action==='press') return
      if(node==='park-brk') park(!!angle)
      else if(node==='flaps'||node==='speed-brake')
        move(node,action==='retard'?-.072:0,v=>meshes[node].position.y=origin[node].y+v,190)
      else if(/^(eng-[12]|thrust-|trim-|beacon|nav-logo|seat-belts)/.test(node)) x(node,angle,node.startsWith('thrust-')?245:115)
      else z(node,angle)
    }
    if(previous.open && previous.open!==motion.open) x(previous.open,0,230)
    if(motion.open) x(motion.open,-1.81,230)
    if(previous.node && previous.node!==motion.node) demonstrate({...rest,node:previous.node})
    demonstrate(motion)
    const demo=motion!==previous && motion.node && motion.offset?motion.node:undefined
    const hit=demo?{id:demo,action:motion.action}:press!==last?press:undefined
    previous=motion
    last=press
    for(const [id,on] of Object.entries(latches)) {
      move(id+':press',on?-.0008:0,v=>meshes[id].position.z=origin[id].z+v,185,hit?.id===id?-.00185:undefined)
    }
    if(!hit || hit.id in latches) return
    const {id,action}=hit
    const part=meshes[id],base=origin[id]
    const depth=demo?motion.offset:id.startsWith('disc-')?(id==='disc-1'?.002:-.002):action==='pull'?.005:action==='push'?-.003:-.00135
    move(id+':press',0,v=>{
      if(id.startsWith('disc-')) part.position.x=base.x+v
      else if(id==='ap-disc') {
        part.position.y=base.y-v*Math.sin(1.03)
        part.position.z=base.z+v*Math.cos(1.03)
      } else part.position.z=base.z+v
    },185,depth)
  }
}
