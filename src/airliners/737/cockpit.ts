import type { View } from '../Cockpit'
import { controls } from './index'
import type { Touch } from './power'

const up:[number,number,number]=[0,.454,.891]
export const panelViews:Record<string,View>={
  回正:{eye:[-.568,0,0],target:[-.315,-.203,-.739],fov:57},
  抬头看顶板:{eye:[-.568,0,0],target:[-.139,.427,-.315],up,fov:58},
  电源近看:{eye:[-.116,.13,-.125],target:[-.116,.448,-.287],up,fov:73},
  PFD:{eye:[-.516,-.173,-.503],target:[-.568,-.31,-.739],fov:55}
}

const parts:Record<string,string>={
  'grd-on':'grd-pwr','grd-off':'grd-pwr','dc-meter':'meters','ac-meter':'meters',
  'transfer-1':'transfer-bus','transfer-2':'transfer-bus','source-1':'source-off','source-2':'source-off',
  'gen-1':'gen','gen-2':'gen','gen-off-1':'gen','gen-off-2':'gen','apu-gen-1':'apu-gen','apu-gen-2':'apu-gen',
  'eng-start-1':'engine-start','eng-start-2':'engine-start','seat-belts':'belts','gearWheel':'gear',
  'ign':'ignition','duct-press':'duct','bleed-1':'eng-bleed','bleed-2':'eng-bleed',
  'pack-1':'packs','pack-2':'packs','wheelPad':'wheel','wheelClip':'wheel','wheelMark':'wheel',
  'cmd-a':'cmd','cmd-b':'cmd','change':'lvl-chg','range':'efis','baro':'efis'
}
const lessons:Record<string,Touch>={
  'bat':'bat','bat-guard':'bat-guard','grd-pwr':'grd-pwr','grd-on':'grd-pwr','grd-off':'grd-off',
  'ground-available':'ground-available','transfer-1':'transfer-1','transfer-2':'transfer-2',
  'source-1':'source-1','source-2':'source-2',
  'apu-off-bus':'apu-off-bus','pfd':'pfd','meters':'meters','ac-meter':'meters','dc-meter':'meters'
}

export function pickPart(name:string) {
  const node=name.replace(/(Text|Cap|Line|Window|Legend\d*)$/,'')
  const part=node.replace(/^right-/,'').replace(/Label$/,'')
  const id=parts[part]??part
  return {node,id,item:controls.find(c=>c.id===id),touch:lessons[node]}
}

// 三维目标通过公共视区的同一条射线拾取。开盖与合盖时准星都跟随实际铰链。
export function aimAt(node:string):View {
  const {id,item}=pickPart(node)
  if(item?.zone==='displays' || item?.zone==='glareshield' || item?.zone==='wheel') {
    const eye:View['eye']=item.zone==='wheel'?[-.51,-.139,-.083]:
      node.startsWith('right-')?[.22,-.135,-.46]:[-.297,-.136,-.464]
    return node==='pfd'?panelViews.PFD:{eye,target:[0,0,0],node,fov:51}
  }
  const offset:View['offset']=id==='bat-guard'?[0,-.014,.016]:node==='grd-pwr'?[0,0,.021]:undefined
  return {...panelViews.电源近看,node,offset,fov:39}
}

export const powerTargets=['bat-guard','grd-pwr','ground-available','transfer-1','transfer-2','pfd',
  'apu-off-bus','bat','grd-off','meters','source-1','source-2'].map(aimAt)

const focusNode:Record<string,string>={
  'transfer-bus':'transfer-1','source-off':'source-1','apu-gen':'apu-gen-1','gen':'gen-1','du':'pfd',
  'engine-start':'eng-start-1','ignition':'ign','eng-bleed':'bleed-1','duct':'duct-press','packs':'pack-1',
  'belts':'seat-belts','cmd':'cmd-a','lvl-chg':'change','mcp':'heading'
}
export function locatePart(id:string) {
  const name=focusNode[id]??id
  if(['bat','bat-guard','grd-pwr','ground-available','meters','transfer-1','source-1','apu-off-bus',
    'bus-transfer','standby-power','gen-1','apu-gen-1','apu','eng-start-1','ign','apu-bleed','bleed-1',
    'duct-press','pack-1','seat-belts','position','beacon','isolation','pfd','nd','isfd','gear','wheel',
    'efis','course','heading','altitude','speed','vs','lnav','vnav','app','hdg-sel','alt-hld','fd','change',
    'cmd-a','at-arm','disengage'].includes(name)) return aimAt(name)
}
