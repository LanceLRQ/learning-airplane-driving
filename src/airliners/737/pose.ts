import { type Mesh, Vector3 } from 'three'
import type { Move } from '../../mechanics'
import type { PowerState } from './power'
import type { Systems } from './systems'
import type { Motion, Pulse } from './motion'

type Pose={state:PowerState;systems?:Systems;motion?:Motion;pulse?:Pulse}

export function boeingMechanisms(meshes:Record<string,Mesh>) {
  const rest=Object.fromEntries(Object.entries(meshes).map(([name,mesh])=>[name,mesh.position.clone()]))
  let last:Pulse|undefined
  return ({state,systems,motion,pulse}:Pose,move:Move)=>{
    const at=(key:string)=>motion?.[key]??0
    const x=(key:string,angle:number,ms?:number,peak?:number)=>move(key,angle,v=>meshes[key].rotation.x=v,ms,peak)
    const z=(key:string,angle:number)=>move(key,angle,v=>meshes[key].rotation.z=v)
    // 电瓶护盖横轴翻起，STANDBY POWER 和 BUS TRANS 由侧面的铰链开合。
    x('bat-guard',(motion?at('bat-guard'):state.guardOpen)?-1.76:0,230)
    x('bat',(motion?!at('bat'):state.battery)?.39:-.39)
    for(const key of ['standby-power','bus-transfer']) move(key,-1.75*at(key),v=>meshes[key].rotation.y=v,230)
    move('standby-switch',.4*(1+at('standby-switch')),v=>meshes['standby-switch'].rotation.y=v)
    move('bus-switch',.42-.84*at('bus-switch'),v=>meshes['bus-switch'].rotation.y=v)
    z('temp-source',systems?(at('temp-source')?-1:1)*132*Math.PI/180:0)
    for(const p of ['','right-']) {
      x(p+'trim',at('trim')*.56)
      const pointer=p+'trim-pointer'
      move(pointer,at('trim'),v=>{
        const dy=-.006*v
        meshes[pointer].position.y=rest[pointer].y+dy
        meshes[pointer].position.z=rest[pointer].z+Math.sqrt(.135**2-(dy-.024)**2)-Math.sqrt(.135**2-.024**2)
      })
      z(p+'wheel',at('wheel')*-.16)
      const axis=new Vector3(235,0,p?92:-92).normalize()
      move(p+'shade',at(p+'shade')*.93,v=>meshes[p+'shade'].setRotationFromAxisAngle(axis,v),235)
      x(p+'fd',-.78*at(p+'fd'))
      for(const k of ['course','map-light','chart-light','cdu-brt','rtp-coarse','rtp-fine','range','baro','minimums','efis']) {
        z(p+k,-.28*at(p+k))
      }
      for(let i=0;i<16;i++) z(p+'audio-'+i,-.27*at(p+'audio-'+i))
    }
    for(const n of [1,2]) {
      x('start-'+n,-1.16*at('start-'+n),190)
      x('thrust-'+n,-.33*at('thrust-'+n),245)
      z('eng-start-'+n,-Math.PI/4*at('eng-start-'+n))
      z('irs-mode-'+n,[0,-46,-90,-135][at('irs-mode-'+n)]*Math.PI/180)
      x('pack-'+n,.42*at('pack-'+n)-.36)
      x('bleed-'+n,.72*(at('bleed-'+n)-1))
      for(const k of ['ctr','fwd','aft']) x('fuel-'+k+'-'+n,.72*at('fuel-'+k+'-'+n))
    }
    for(let i=0;i<4;i++) x('hyd-'+i,.72*at('hyd-'+i))
    x('isolation',.36+.42*at('isolation'))
    x('beacon',.74*at('beacon'))
    x('apu-bleed',.72*at('apu-bleed'))
    x('at-arm',-.78*at('at-arm'))
    move('disengage',at('disengage'),v=>meshes.disengage.position.y=rest.disengage.y-.011*v)
    x('speed-brake',.31*at('speed-brake'),180)
    x('flaps',.12*at('flaps'),180)
    move('parking-brake',at('parking-brake'),v=>{
      const grip=meshes['parking-brake']
      grip.position.y=rest[grip.name].y-.006*v
      grip.position.z=rest[grip.name].z+.026*v
    },230)
    x('vs',.23*at('vs'))
    for(const k of ['heading','speed','altitude','bank']) z(k,-.29*at(k))
    z('xpdr-mode',[0,-49,-94,-136,-187][at('xpdr-mode')]*Math.PI/180)
    move('xpdr-select',.33*at('xpdr-select'),v=>meshes['xpdr-select'].rotation.y=v)
    z('autobrake',-Math.PI/5*at('autobrake'))
    z('panel-light',-2.16*(at('panel-light')+1))
    z('flood-light',-2.16*at('flood-light'))

    // 状态刷新不会重按。APU START 从当前位置下拨后弹回机型决定的 ON 或 OFF。
    if(motion&&'grd-pwr' in motion) x('grd-pwr',at('grd-pwr')*.43)
    // 已偏转的杆帽只回中。若在首个动画帧前就松手，仍画一次完整瞬拨。
    const returning=last?.held && pulse?.node===last.node && Math.sign(meshes[last.node].rotation.x)===last.sign
    if(last?.held && (!pulse?.held || last.node!==pulse.node)) x(last.node,0)
    if(pulse?.held) x(pulse.node,pulse.sign*.43)
    const hit=pulse!==last&&!pulse?.held&&!returning?pulse:undefined
    last=pulse
    const on=systems?['on','starting','running'].includes(systems.apu):state.apuRunning
    x('apu',on?.37:0,255,hit?.node==='apu'?.74:undefined)
    if(!hit||hit.node==='apu') return
    const {node,sign}=hit
    if(/^(gen-|apu-gen-|grd-pwr)/.test(node)) return x(node,0,255,sign*.43)
    const axis=/(at-disc-[12]|ap-disc|ptt)$/.test(node)?'x':'z'
    const depth=axis==='z'?(node.includes('reset-')?-.00042:-.0023):
      ['at-disc-1','right-ap-disc','ptt'].includes(node)?.003:-.003
    move(node+':press',0,v=>meshes[node].position[axis]=rest[node][axis]+v,180,depth)
  }
}
