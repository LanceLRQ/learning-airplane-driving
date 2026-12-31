import type { View } from '../Cockpit'
import { controls } from './index'
import type { Touch } from './power'

const up:[number,number,number]=[0,.454,.891]
const down:[number,number,number]=[0,0,-1]
export const panelViews:Record<string,View>={
  回正:{eye:[-.568,0,0],target:[-.315,-.203,-.739],fov:57},
  抬头看顶板:{eye:[-.568,0,0],target:[-.139,.427,-.315],up,fov:58},
  电源近看:{eye:[-.116,.13,-.125],target:[-.116,.448,-.287],up,fov:73},
  PFD:{eye:[-.516,-.173,-.503],target:[-.568,-.31,-.739],fov:55},
  遮光板:{eye:[-.16,-.051,-.118],target:[-.073,-.095,-.595],fov:54},
  中央台:{eye:[-.31,-.046,.08],target:[-.05,-.529,-.275],up:down,fov:78},
  驾驶盘:{eye:[-.568,-.138,-.047],target:[-.568,-.348,-.403],fov:49},
  侧窗:{eye:[-.568,0,0],target:[-.931,-.067,-.12],fov:83}
}
export const closeViews:Record<string,View>={
  ...panelViews,
  四屏全景:{eye:[-.058,.003,.189],target:[0,-.273,-.737],fov:63},
  前倾读屏:{eye:[-.472,-.082,-.318],target:[-.395,-.31,-.739],fov:62},
  副驾驶侧:{eye:[-.26,.021,.124],target:[.399,-.261,-.65],fov:67},
  燃油泵:{eye:[-.27,.06,-.325],target:[-.27,.35,-.465],up,fov:46},
  液压与气源:{eye:[.179,.044,-.037],target:[.19,.421,-.313],up,fov:56},
  启动选择器:{eye:[-.148,.041,-.42],target:[-.032,.285,-.583],up,fov:45},
  后顶板:{eye:[-.071,.056,.031],target:[0,.566,.18],up:[0,0,1],fov:57},
  双侧终端:{eye:[-.083,-.178,-.448],target:[0,-.53,-.62],up:down,fov:57},
  推力与配平:{eye:[-.288,-.159,-.023],target:[0,-.486,-.296],up:down,fov:62},
  启动手柄:{eye:[-.03,-.337,.061],target:[0,-.506,-.133],up:down,fov:51},
  配平切断:{eye:[.032,-.236,-.1],target:[.09,-.527,-.154],up:down,fov:24},
  后电子台:{eye:[-.069,-.02,.136],target:[0,-.578,.18],up:down,fov:64},
  脚舱:{eye:[-.367,-.459,-.193],target:[-.55,-.734,-.614],fov:56},
  机长侧台:{eye:[-.567,-.058,-.103],target:[-.875,-.334,-.343],up:down,fov:79},
  副驾驶侧台:{eye:[.55,-.051,-.12],target:[.862,-.333,-.278],up:down,fov:79},
  座椅与后舱:{eye:[-.087,.042,-.278],target:[.36,-.236,.425],fov:76}
}

const parts:Record<string,string>={
  'apu-flag-1':'apu-low','air-temp-needle':'air-temp',
  'grd-on':'grd-pwr','grd-off':'grd-pwr','dc-meter':'meters','ac-meter':'meters',
  'transfer-1':'transfer-bus','transfer-2':'transfer-bus','source-1':'source-off','source-2':'source-off',
  'drive-1':'drive','drive-2':'drive',
  'gen-1':'gen','gen-2':'gen','gen-off-1':'gen','gen-off-2':'gen','apu-gen-1':'apu-gen','apu-gen-2':'apu-gen',
  'eng-start-1':'engine-start','eng-start-2':'engine-start','seat-belts':'belts','gearWheel':'gear',
  'ign-l':'ignition','ign-both':'ignition','ign-r':'ignition',
  'ign':'ignition','duct-press':'duct','duct-left':'duct','duct-right':'duct','bleed-1':'eng-bleed','bleed-2':'eng-bleed',
  'pack-1':'packs','pack-2':'packs',
  'vs-dn':'vs','vs-up':'vs','at-armLamp':'at-arm',disengagePlate:'disengage',
  'cmd-a':'cmd','cmd-b':'cmd','change':'lvl-chg','range':'efis','baro':'efis','bank':'heading',
  'cws-a':'cws','cws-b':'cws','vs-mode':'vs','speed-mode':'speed',co:'speed',n1:'mcp',loc:'mcp',
  'spd-intv':'speed','alt-intv':'altitude',Red:'caution',Warning:'caution',
  'bus-switch':'bus-transfer','standby-switch':'standby-power','standby-off':'standby-power','feed-open':'crossfeed',
  'alt-140':'alt-cabin','alt-215':'alt-cabin','pressure-mode':'alt-cabin','taxi':'external-lights',
  idle:'start-levers',cutoff:'start-levers',park:'parking-brake','cutout-name':'cutout','cutout-normal':'cutout',
  'start-1':'start-levers','start-2':'start-levers','park-light':'parking-brake','trim-pointer':'trim',
  'trim-1':'electric-trim','trim-2':'electric-trim','at-disc-1':'at-disc','at-disc-2':'at-disc',
  'brake-pressure':'autobrake','brake-disarm':'autobrake','anti-skid':'autobrake','exec-light':'exec',
  'cdu-rte':'rte','cdu-legs':'legs','cdu-next':'legs','cdu-prev':'legs','cdu-frame':'cdu',
  'cdu-n1':'perf','cdu-init':'ident','cdu-vnav':'cdu','cdu-brt':'cdu',
  'flood-light':'panel','panel-light':'panel','map-light':'map-light','chart-light':'map-light',
  'rudder-trim':'aft-trim','aileron-trim-0':'aft-trim','aileron-trim-1':'aft-trim',
  'pedal-l':'pedals','pedal-r':'pedals','mask':'oxygen','cutout-0':'cutout','cutout-1':'cutout'
}
const groups:[RegExp,string][]=[
  [/^lsk-/,'lsk'],[/^cdu-([A-Z0-9]|dot|sign|space|sp|del|clr|slash)$/,'scratchpad'],[/^cdu-/,'cdu'],
  [/^mfd-/,'mfd'],[/^(?:aux-)?rtp-/,'rtp'],[/^(audio|mic|acp)-/,'acp'],[/^nav-/,'nav'],[/^xpdr-/,'xpdr'],
  [/^(thrust|reverse|toga)-/,'thrust'],[/^fire-/,'fire'],[/^fuel-ctr/,'center-fuel'],[/^fuel-(fwd|aft)/,'fuel'],
  [/^bleed-flag-[12]-0$/,'packs'],[/^bleed-flag-/,'eng-bleed'],
  [/^valve-[12]-/,'fuel-valves'],[/^hyd-/,'hyd'],[/^irs-/,'irs'],[/^(landing|turnoff|logo|wing|wheel-light)/,'external-lights'],[/^(window-|probe-)/,'heat'],
  [/^(anti-ice|ice)-/,'anti-ice'],[/^pressure-/,'alt-cabin'],[/^gear-/,'gear'],[/^reset-/,'disconnect-lights'],
  [/^(brightness-|background|lights|flood$|lower)/,'brightness'],[/^(minimums|vor[12]|fpv|mtrs|wxr|sta|wpt|arpt|data|pos|terr)$/,'efis']
]
const placards:Record<string,string>={
  'engine-start':'ENGINE START',idle:'IDLE',cutoff:'CUTOFF',park:'PARK','cutout-name':'STAB TRIM','cutout-normal':'NORMAL',cutout:'CUTOUT',
  'ign-l':'IGN L','ign-r':'IGN R','ign-both':'BOTH','pack-1':'L PACK','pack-2':'R PACK','bleed-1':'1 BLEED','bleed-2':'2 BLEED',
  'window-heat':'WINDOW HEAT','probe-heat':'PROBE HEAT','anti-ice-wing':'WING ANTI-ICE','anti-ice-engine':'ENGINE ANTI-ICE',
  'alt-140':'FLT ALT','alt-215':'LAND ALT',landing:'LANDING',turnoff:'RUNWAY TURNOFF',taxi:'TAXI',logo:'LOGO',wing:'WING','wheel-light':'WHEEL',
  'landing-l':'LANDING L','landing-r':'LANDING R','turnoff-l':'RUNWAY TURNOFF L','turnoff-r':'RUNWAY TURNOFF R',
  'start-1':'ENGINE START LEVER','start-2':'ENGINE START LEVER','eng-start-1':'ENGINE START','eng-start-2':'ENGINE START',
  'rtp-active':'RTP · ACTIVE','rtp-standby':'RTP · STANDBY','rtp-swap':'RTP · 换频',
  'rtp-coarse':'RTP · 外圈','rtp-fine':'RTP · 内圈','nav-act':'NAV · ACT','nav-stby':'NAV · STBY',
  'xpdr-mode':'ATC / TCAS · 方式','xpdr-ident':'ATC · IDENT','xpdr-clr':'ATC · CLR','xpdr':'ATC · 代码窗',
  'cdu-init':'INIT REF','cdu-dot':'.','cdu-sign':'+/-','cdu-slash':'/','cdu-n1':'N1 LIMIT',
  'xpdr-select-1':'ATC · 1','xpdr-select-2':'ATC · 2','xpdr-mode-alt':'ALT OFF','xpdr-mode-off':'ALT OFF',
  'xpdr-select':'ATC · 1 / 2','cdu-rte':'RTE','cdu-legs':'LEGS','exec-light':'EXEC · 指示灯',
  'mfd-eng':'MFD · ENG','mfd-sys':'MFD · SYS','mfd-tfr':'MFD · ENG TFR',
  'bus-switch':'BUS TRANSFER · 拨杆','standby-switch':'STANDBY POWER · 选择器',
  'bus-transfer':'BUS TRANSFER · 护盖','standby-power':'STANDBY POWER · 护盖',
  'gearWheel':'LANDING GEAR','park-light':'PARK BRAKE · 指示灯','panel-light':'PANEL','flood-light':'FLOOD',
  'map-light':'MAP','chart-light':'CHART','acp-ptt':'ACP · R/T / I/C','acp-volume':'ACP · VOL',
  'thrust-1':'THRUST LEVER','thrust-2':'THRUST LEVER','reverse-1':'反推手柄','reverse-2':'反推手柄',
  'toga-1':'TO/GA','toga-2':'TO/GA','trim-pointer':'STAB TRIM · 指针',
  'pedal-l':'左 RUDDER PEDAL','pedal-r':'右 RUDDER PEDAL','irs-mode-1':'IRS L','irs-mode-2':'IRS R',
  'fire-0':'1 · 防火手柄','fire-1':'APU · 防火手柄','fire-2':'2 · 防火手柄',
  'vs-dn':'DN','vs-up':'UP','at-armLamp':'A/T ARM 灯','reset-0':'A/P 灯','reset-1':'A/T 灯',
  'cmd-a':'CMD A','cmd-b':'CMD B','cws-a':'CWS A','cws-b':'CWS B','bank':'BANK ANGLE',
  'spd-intv':'SPD INTV','alt-intv':'ALT INTV',n1:'N1',loc:'VOR LOC',cmd:'A/P ENGAGE',
  minimums:'MINS',efis:'MODE',range:'RANGE',baro:'BARO',vor1:'VOR 1',vor2:'VOR 2',fpv:'FPV',mtrs:'MTRS',
  wxr:'WXR',sta:'STA',wpt:'WPT',arpt:'ARPT',data:'DATA',pos:'POS',terr:'TERR',
  'co':'C/O','vs':'VERT SPEED','vs-mode':'V/S','speed-mode':'SPEED','Red':'FIRE WARN','Warning':'MASTER CAUTION'
}
const radioKeys=['VHF 1','VHF 2','VHF 3','HF 1','AM','HF 2']
const audioChannels=['VHF 1','VHF 2','VHF 3','HF 1','HF 2','FLT','SVC','PA','SPKR','NAV 1','NAV 2','ADF 1','ADF 2','MKR','DME 1','DME 2']

function readLabel(part:string,label?:string) {
  if(placards[part]) return placards[part]
  if(/^cdu-|^lsk-/.test(part)) return (part.startsWith('lsk-')?'LSK · ':'CDU · ')+part.slice(4).toUpperCase()
  if(/^xpdr-\d$/.test(part)) return 'ATC · '+part.at(-1)
  if(/^nav-/.test(part)) return 'NAV · '+part.slice(4).toUpperCase()
  if(/^bleed-flag-/.test(part)) return ['PACK','WING-BODY OVERHEAT','BLEED'][Number(part.at(-1))]
  const channel=/^(rtp|mic|audio)-(on-)?(\d+)$/.exec(part)
  if(channel) {
    const name=channel[1]==='audio'?'ACP':channel[1].toUpperCase()
    const channels=channel[1]==='rtp'?radioKeys:audioChannels
    return name+' · '+channels[Number(channel[3])]+(channel[2]?' · 指示灯':'')
  }
  if(/^acp-\d$/.test(part)) return 'ACP · '+['ALT','NORM','MASK','BOOM'][Number(part.at(-1))]
  if(/^irs-key-/.test(part)) return 'IRS · '+['1','2','3','4','5','6','7','8','9','CLR','0','ENT'][Number(part.slice(8))]
  if(/^valve-[12]-[01]$/.test(part)) return (part.endsWith('0')?'ENG':'SPAR')+' VALVE CLOSED'
  if(/^hyd-(low-)?\d$/.test(part)) return 'HYD · '+['ENG 1','ELEC 2','ELEC 1','ENG 2'][Number(part.at(-1))]+(part.includes('low')?' · LOW PRESSURE':'')
  if(/^fuel-(ctr|fwd|aft)/.test(part)) return 'FUEL PUMPS · '+part.split('-')[1].toUpperCase()+(part.endsWith('Low')?' · LOW PRESSURE':'')
  return label
}

const lessons:Record<string,Touch>={
  'bat':'bat','bat-guard':'bat-guard','grd-pwr':'grd-pwr','grd-on':'grd-pwr','grd-off':'grd-off',
  'ground-available':'ground-available','transfer-1':'transfer-1','transfer-2':'transfer-2',
  'source-1':'source-1','source-2':'source-2',
  'apu-off-bus':'apu-off-bus','pfd':'pfd','meters':'meters','ac-meter':'meters','dc-meter':'meters'
}

export function pickPart(name:string) {
  // 保留独立显示窗，防止读数触发下方的选择器。随动印字和杆帽才回到父件。
  const node=name==='at-armLamp'?name:name.replace(/wheel(Pad|Clip|Mark|Marker)$/,'wheel').replace(/(Text|Cap|Line|Legend\d*|Annunciator|Lamp|Stripe|Hub|Cross-?\d|Grip(?:-?\d)?|Filter)$/,'')
  const setting=/^(eng-start-[12]|apu)-(grd|off|cont|flt|on|start)Label$/.exec(node)
  const part=setting?.[1]??node.replace(/^right-/,'').replace(/(Label|Window)$/,'')
  const id=parts[part]??groups.find(([pattern])=>pattern.test(part))?.[1]??part
  const item=controls.find(c=>c.id===id)
  const engine=/^(?:eng-start|start|thrust|reverse|at-disc|toga|bleed|gen|gen-off|drive|valve)-([12])(?:-[01])?$/.exec(part)
  const pair=/^(?:transfer|source|apu-gen|pack|irs-mode|bleed-flag|fuel-(?:fwd|aft|ctr))-([12])/.exec(part)
  const side=engine?engine[1]+' 号':pair?(pair[1]==='1'?'左侧':'右侧'):
    /^(landing|turnoff)-[lr]$/.test(part)?(part.endsWith('-l')?'左侧':'右侧'):
    node.startsWith('right-')?'副驾驶侧':id==='efis'||id==='caution'?'机长侧':
    /^(?:cdu|exec|lsk-|rtp-|nav-|audio-|acp-|mic-|wheel$|ap-disc|ptt|pedal-|trim(?:$|-)|seat$|shade|pfd|nd$|map-light|chart-light|mask|course|fd$)/.test(part)?'机长侧':undefined
  const label=(setting?.[2].toUpperCase()??readLabel(part,item?.label)??'')+(node.endsWith('Window')?' 窗':'')
  return {node,id,item,side,label,touch:lessons[node]}
}

// 航电和模式课在记录 ND 动作前，按 instruments.ts 的机长内屏地图裁切范围判断。
export function ndMiss(id:string,u?:number) {
  if(id!=='nd') return
  if(u===undefined) return '机长内屏 · 未命中地图'
  if(u>=515/1024) return '机长内屏 · 发动机区'
}

// 三维目标通过公共视区的同一条射线拾取。铰链及转轴有局部偏移时，准星跟随实际握持点。
export function aimAt(node:string):View {
  const {id,item}=pickPart(node)
  const d=node.startsWith('right-')?1:-1
  let eye:View['eye']=[-.116,.13,-.125]
  let axis:View['up']=up
  let offset:View['offset']
  let fov=39
  if(item?.zone==='displays'||item?.zone==='glareshield'||item?.zone==='wheel') {
    axis=undefined
    if(id==='pedals') eye=[d*.562,-.503,-.384]
    else if(item.zone==='wheel') eye=[d*.539,-.206,-.145]
    else if(item.zone==='glareshield') eye=[d*(id==='caution'?.45:id==='efis'?.306:id==='course'||id==='fd'?.21:.067),-.095,-.361]
    else eye=[d*(id==='pfd'?.56:id==='nd'?.221:id==='brightness'?.456:id==='disconnect-lights'?.416:.043),-.246,-.477]
    if(node==='bank') offset=[.012,0,.004]
    if(id==='ptt') {eye=[d*.78,-.254,-.255];offset=[d*.004,0,.008]}
    if(id==='ap-disc') offset=[-d*.004,0,-.009]
    if(node==='vs') offset=[0,0,.014]
    if(id==='gear'&&node==='gear') offset=[0,0,.047]
    if(node==='pfd') return panelViews.PFD
    fov=id==='pfd'||id==='nd'?56:43
  } else if(item?.zone==='side') {
    axis=down
    eye=[d*.703,-.076,id==='tiller'?-.439:-.278]
    if(id==='oxygen') offset=[.02,.023,0]
    if(id==='shade') return {eye:[d*.568,0,0],node,offset:[d*.1175,-.021,.084],target:[0,0,0],fov:41}
    if(id==='seat') return {eye:[-.07,-.025,-.19],target:[d*.568,-.327,.211],fov:67}
  } else if(item?.zone==='pedestal') {
    axis=down
    if(['rtp','acp','nav','xpdr','panel','fire','aft-trim'].includes(id)) {
      if(node.endsWith('rtp-coarse')) offset=[.011,0,.009]
      eye=[d*(['rtp','nav','acp'].includes(id)?.151:.046),-.302,
        id==='fire'?-.036:id==='panel'?.362:id==='xpdr'||id==='aft-trim'?.188:id==='acp'?.178:.066]
    } else if(['start-levers','parking-brake','thrust','at-disc','trim','cutout','speed-brake','flaps'].includes(id)) {
      eye=[-.04,-.282,.05]
      if(id==='cutout') eye=closeViews.配平切断.eye
      if(id==='start-levers') offset=[0,-.017,.026]
      if(id==='parking-brake'&&node==='parking-brake') offset=[0,.025,.035]
      if(id==='trim') {eye=[d*.326,-.212,-.137];offset=[0,0,.172]}
      if(id==='at-disc') eye=[node.endsWith('1')?-.256:.256,-.268,-.116]
      if(node.startsWith('thrust-')) offset=[0,-.119,.215]
      if(node.startsWith('reverse-')) offset=[0,.085,.028]
      if(id==='flaps'||id==='speed-brake') {
        eye=[id==='flaps'?.151:-.151,-.202,-.273]
        offset=[id==='flaps'?.017:-.017,.094,.218]
      }
    } else {
      eye=[d*(id==='mfd'||id==='autobrake'?.025:.18),-.274,-.487]
      fov=51
    }
  } else {
    if(id==='irs'&&node!=='irs') {eye=[-.116,.223,.132];axis=[0,0,1]}
    else if(['fuel','center-fuel','crossfeed'].includes(id)) eye=[-.27,.072,-.298]
    else if(['engine-start','ignition','apu','beacon','position','external-lights'].includes(id)) eye=[-.097,.02,-.419]
    else if(id==='air-temp'||id==='temp-source') {eye=[.271,.274,.055];fov=29}
    else if(id==='anti-ice') eye=closeViews.液压与气源.eye
    else if(['hyd','heat'].includes(id)) eye=[.112,.083,-.046]
    else if(['eng-bleed','duct','packs','apu-bleed','isolation','alt-cabin','dual-bleed'].includes(id)) eye=[.258,.085,-.14]
    if(id==='bat-guard') offset=[0,-.014,.016]
    if(node==='grd-pwr') offset=[0,0,.021]
    if(node==='bus-transfer'||node==='standby-power') offset=[.016,0,.016]
    if(node==='bus-switch'||node==='standby-switch') offset=[0,0,.014]
  }
  return {eye,target:[0,0,0],node,offset:node.endsWith('Label')?undefined:offset,up:axis,fov}
}

export const powerTargets=['bat-guard','grd-pwr','ground-available','transfer-1','transfer-2','pfd',
  'apu-off-bus','bat','grd-off','meters','source-1','source-2'].map(aimAt)

const focusNode:Record<string,string>={
  drive:'drive-1','fuel-valves':'valve-1-0',
  'apu-low':'apu-flag-1','fuel-qty':'nd','hyd-display':'right-nd',
  'transfer-bus':'transfer-1','source-off':'source-1','apu-gen':'apu-gen-1','gen':'gen-1','du':'pfd',
  'engine-start':'eng-start-1','ignition':'ign','eng-bleed':'bleed-1','duct':'duct-press','packs':'pack-1',
  'belts':'seat-belts','cmd':'cmd-a','lvl-chg':'change','mcp':'heading','cws':'cws-a',
  'external-lights':'landing-l','heat':'window-heat-0','anti-ice':'anti-ice-0','alt-cabin':'alt-140',
  'disconnect-lights':'reset-0','brightness':'brightness-17','caution':'Warning',
  fuel:'fuel-fwd-1','center-fuel':'fuel-ctr-1',hyd:'hyd-1',irs:'irs-mode-1',engine:'nd','start-valve':'nd',fma:'pfd',
  ident:'cdu','pos-init':'cdu',perf:'cdu-n1',rte:'cdu-rte',legs:'cdu-legs',lsk:'lsk-1l',scratchpad:'cdu',
  erase:'cdu',mfd:'mfd-eng','start-levers':'start-1',thrust:'thrust-1','at-disc':'at-disc-1',
  rtp:'rtp-active',acp:'mic-0',nav:'nav-act',panel:'panel-light',fire:'fire-1','aft-trim':'rudder-trim',
  cutout:'cutout-0','electric-trim':'trim-1',pedals:'pedal-l',oxygen:'mask'
}
export function locatePart(id:string,term='') {
  if(!controls.some(c=>c.id===id)||id==='tablet'||id==='checklists') return
  let node=focusNode[id]??id
  if(id==='caution'&&['FIRE','FIREWARN','火警','火警灯'].includes(term)) node='Red'
  if(id==='scratchpad' && (term==='DEL'||term==='CLR')) node='cdu-'+term.toLowerCase()
  if(/^(右|二号)|2$/.test(term)&&['apu-gen','transfer-bus','source-off','engine-start','start-levers'].includes(id))
    node=node.slice(0,-1)+'2'
  return aimAt(node)
}

export const walkTargets=['eng-start-1','eng-start-2','start-1','start-2','bus-transfer','bus-switch',
  'apu-gen-1','apu-gen-2','heading','hdg-sel','trim','right-trim','parking-brake','thrust-1','at-disc-1',
  'at-disc-2','speed-brake','flaps','cdu','cdu-rte','exec','right-exec','rtp-swap','right-rtp-swap',
  'mic-0','xpdr-ident','ap-disc','right-ap-disc','pedal-l','tiller','irs-mode-1','panel-light','flood-light',
  'standby-power','standby-switch','bat-guard','bat','grd-pwr','grd-off','fuel-fwd-1','fuel-fwd-2',
  'hyd-1','hyd-2','pack-1','pack-2','isolation','apu-bleed','gen-1','gen-2',
  'bleed-1','bleed-2','duct-press','dual-bleed','irs-mode-2','autobrake','thrust-2','wheel','right-wheel',
  'speed','altitude','vs','course','right-course','fd','right-fd','at-arm','disengage',
  'rtp-coarse','rtp-fine','right-rtp-coarse','right-rtp-fine','right-mic-0','xpdr-mode','shade','right-shade'].map(aimAt)
