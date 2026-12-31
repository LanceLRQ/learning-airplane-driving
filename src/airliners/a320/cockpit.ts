import type { View } from '../Cockpit'
import { controls, findControls, type Control } from './index'

const seat:[number,number,number]=[-.6,0,0]
const up:[number,number,number]=[0,.454,.891]
const forward:[number,number,number]=[0,0,-1]
export const panelViews:Record<string,View>={
  回正:{eye:seat,target:[-.286,-.245,-.76],fov:59},
  抬头看顶板:{eye:seat,target:[0,.47,-.315],up,fov:52},
  电源近看:{eye:[-.084,.09,-.117],target:[0,.47,-.315],up,fov:28},
  PFD:{eye:[-.57,-.18,-.207],target:[-.6,-.283,-.707],fov:34},
  SD:{eye:[-.259,-.263,-.284],target:[0,-.493,-.707],fov:36}
}
export const walkViews:Record<string,View>={
  回正:panelViews.回正,
  顶板:{eye:[-.16,.014,-.099],target:[0,.47,-.315],up,fov:72},
  FCU:{eye:[-.071,-.132,-.015],target:[-.058,-.09,-.532],fov:34},
  主板:{eye:[-.38,-.15,.006],target:[-.284,-.324,-.709],fov:55},
  中央台:{eye:[-.188,-.056,.127],target:[0,-.635,-.224],up:forward,fov:65},
  侧台:{eye:seat,target:[-1.01,-.17,-.151],fov:72},
  脚舱:{eye:[-.602,-.256,-.168],target:[-.645,-.853,-.646],fov:54},
  副驾:{eye:[-.411,.024,-.048],target:[.603,-.344,-.362],fov:57},
  后舱:{eye:[-.308,.012,-.042],target:[.242,-.18,.59],fov:74}
}

export const closeViews:Record<string,View>={
  ...panelViews,
  ...walkViews,
  顶板上部:{eye:[-.07,.235,.055],target:[0,.561,-.134],up,fov:37},
  引气与灯光:{eye:[-.078,.122,-.36],target:[0,.395,-.44],up,fov:45},
  EFIS:{eye:[-.384,-.073,-.243],target:[-.254,-.086,-.551],fov:29},
  中央仪表:{eye:[-.244,-.218,-.083],target:[0,-.38,-.706],fov:44},
  MCDU:{eye:[-.269,-.292,-.302],target:[-.19,-.636,-.55],up:forward,fov:38},
  ECAM:{eye:[-.092,-.303,-.391],target:[.01,-.633,-.559],up:forward,fov:31},
  双发手柄:{eye:[-.151,-.216,-.077],target:[0,-.55,-.32],up:forward,fov:46},
  启动面板:{eye:[0,.202,.352],target:[-.004,-.686,-.164],up:forward,fov:11.45},
  无线电:{eye:[-.265,-.341,-.186],target:[-.22,-.653,-.423],up:forward,fov:36},
  应答机:{eye:[-.063,-.242,-.128],target:[.22,-.686,-.195],up:forward,fov:21},
  襟翼与驻车:{eye:[-.153,-.273,.093],target:[0,-.677,.005],up:forward,fov:42},
  侧杆:{eye:[-.711,-.109,.011],target:[-.978,-.31,-.153],fov:45},
  机载平板:{eye:[-.594,.035,-.028],target:[-1.034,-.012,-.197],fov:32}
}

// 每张卡有一个代表实体。两套设备各自命中，MCDU、ECAM、XPDR 的 CLR 不能互相代替。
const anchors:Record<string,string>={
  fma:'pfd',warning:'warn',speaker:'brightness-loudspkr',brightness:'brightness-pfd',elec:'ElecPlate',idg:'idg-1',
  generators:'gen-1','air-cond':'x-bleed','fuel-pumps':'fuel-l1',
  'fuel-transfer':'xfr-l',hyd:'hyd-1','elec-pump':'elec-pump-blue',adirs:'adirs-1',
  'ext-lt':'strobe','int-lt':'seat-belts',fire:'fire-97','man-start':'right-5-1',recorder:'left-5-1',
  oxygen:'left-6-2',safety:'left-2-1',ice:'ice-43','overhead-sides':'left-8-2',calls:'left-7-1',
  'cargo-smoke':'right-3-1',ventilation:'right-4-1','engine-avail':'ewd',fo:'right-pfd',ap:'ap-1',approach:'appr',
  'mcdu-status':'mcdu-data',lsk:'mcdu-l1',init:'mcdu-init','f-pln':'mcdu-f-pln',dir:'mcdu-dir','rad-nav':'mcdu-rad-nav',
  ecam:'ecam-elec',switching:'switching-1',thrust:'thrust-1',trim:'trim-l',acp:'acp-vhf1',tcas:'tcas-2',
  wxr:'wxr-mode',flood:'flood-1',gpu:'efb',payload:'efb',send:'efb'
}

const areas:Record<string,string>={
  captain:'主板',overhead:'电源近看',center:'中央仪表',glareshield:'FCU',pedestal:'MCDU',side:'机载平板'
}
const near:Record<string,string>={
  PFD:'pfd fma nd brightness speaker',SD:'sd',脚舱:'pedals',副驾:'fo',EFIS:'baro efis fd priority',
  顶板上部:'hyd elec-pump elec-pump-yellow fuel-pumps fuel-transfer adirs fire',
  引气与灯光:'apu-bleed air-cond ram-air apu-master apu-start beacon nav-logo ext-lt int-lt ice',
  顶板:'safety oxygen recorder calls cargo-smoke man-start ventilation overhead-sides',
  ECAM:'switching ecam',双发手柄:'thrust trim',启动面板:'eng-mode eng-1 eng-2',无线电:'rmp acp flood wxr',
  应答机:'xpdr tcas',襟翼与驻车:'flaps speed-brake rud-trim park-brk door-lock',侧杆:'sidestick tiller'
}
// 视线落到实体表面。机械枢轴仍位于杆根、铰链或轮心。
const offsets:Record<string,[number,number,number]>={
  pedals:[-.084,0,.013],thrust:[0,-.071,.246],trim:[0,0,.166],
  'eng-1':[0,-.011,.031],'eng-2':[0,-.011,.031],'eng-mode':[0,0,.018],
  'park-brk':[0,0,.04],'speed-brake':[0,0,.059],flaps:[0,0,.057],
  fma:[0,.075,0],'alt-step':[-.014,0,.005],sidestick:[0,.017,.083],'rmp-outer':[0,-.011,.007]
}
function viewFor(item:Control,node:string):View {
  const base=node.replace(/^right-/,'')
  const group=item.mirrorOf??item.id
  const name=Object.keys(near).find(k=>near[k].split(' ').includes(group)) ?? areas[item.zone]
  const view=closeViews[name]
  // 右侧复制件沿中线镜像俯身眼点。顶板左右列编号独立，保持共同观察方向。
  const mirror=node==='disc-2' || !!item.mirrorOf
  const [x,y,z]=view.eye
  const offset:View['offset']=base.endsWith('Reverser')?[0,-.018,.248]:
    base==='ap-disc'||base.startsWith('disc-')?undefined:offsets[base]??offsets[group]
  return {...view,node,eye:[mirror?-x:x,y,z],offset,fov:Math.min(view.fov,item.zone==='overhead'?23:31)}
}
export function locatePart(query:string,term=query) {
  const item=controls.find(x=>x.id===query) ?? findControls(query)[0]
  if(!item || item.id==='checklists') return
  // 同一组的速查卡共用文字，定位时仍应落到搜索指定的那只泵、开关或页键。
  const key=term.normalize('NFKC').toLowerCase().replace(/[\s.-]/g,'')
  const id=item.mirrorOf??item.id
  let node=item.id==='right-approach'?'ls':anchors[id]??id
  if(id==='ext-pwr' && /铭牌|灯|avail/.test(key)) node='external-read'
  if((id==='bat-1'||id==='bat-2') && key.includes('电压')) node='voltage-'+id.at(-1)
  if(id==='fo' && key.endsWith('nd')) node='right-nd'
  if(id==='idg' && key==='idg2') node='idg-2'
  if(id==='ap' && key==='ap2') node='ap-2'
  if(id==='sidestick' && ['apdisc','ap断开','断开自动驾驶','侧杆红钮'].includes(key)) node='ap-disc'
  if(id==='thrust' && (key.startsWith('a/thrdisc') || key==='自动推力断开')) node=key.endsWith('2')?'disc-2':'disc-1'
  if(id==='alt' && ['高度步进','步进环','100/1000'].includes(key)) node='alt-step'
  if(id==='lsk' && /^(mcdu)?[lr][1-6]$/.test(key)) node='mcdu-'+key.slice(-2)
  if(id==='f-pln' && /^(insert\*?|\*?erase)$/.test(key)) node=key.startsWith('insert')?'mcdu-r6':'mcdu-l6'
  if(id==='xpdr' && key.includes('模式')) node='xpdr-switch1'
  if(id==='xpdr' && key.endsWith('clr')) node='xpdr-clr'
  if(id==='acp' && /(接收旋钮|加听)$/.test(key)) node='acp-vol2'
  if(id==='rmp') {
    if(/^vhf[12]$/.test(key)) node='rmp-'+key
    if(key==='待用'||key==='stby/crs') node='rmp-stby'
    if(key==='rmp内圈'||key==='rmp外圈') node=key==='rmp内圈'?'rmp-inner':'rmp-outer'
    if(key==='换频'||key==='交换') node='rmp-swap'
    if(key==='rmpon') node='rmp-on'
  }
  if(item.id==='fuel-pumps') {
    const pump=/^([lr])tkpump([12])$/.exec(key)
    if(pump) node='fuel-'+pump[1]+pump[2]
  }
  if(item.id==='int-lt' && (key==='dome'||key==='顶灯')) node='dome'
  if(item.id==='ecam' && /^(ecam)?(elec|apu|bleed|fuel|hyd|eng|sts|door)$/.test(key)) node='ecam-'+key.replace(/^ecam/,'')
  if(item.id==='ecam' && ['状态页','status','发动机页','舱门页'].includes(key))
    node=key==='发动机页'?'ecam-eng':key==='舱门页'?'ecam-door':'ecam-sts'
  if(item.id==='adirs' && /^ir[123]$/.test(key)) node='adirs-'+key.slice(-1)
  if(item.id==='rud-trim' && ['配平复位','reset','rudtrimreset'].includes(key)) node='rud-trim-reset'
  return {...item,view:viewFor(item,item.mirrorOf?'right-'+node:node)}
}

const families:[RegExp,string][]=[
  [/^right-[16]-|^left-[18]-/,'overhead-sides'],[/^left-[234]-/,'safety'],[/^left-5-/,'recorder'],
  [/^left-6-/,'oxygen'],[/^left-7-/,'calls'],[/^right-3-/,'cargo-smoke'],[/^right-4-/,'ventilation'],[/^right-5-/,'man-start'],
  [/^(warn|caut)$/,'warning'],[/^brightness-loudspkr$/,'speaker'],[/^brightness-/,'brightness'],[/^idg-/,'idg'],[/^gen-/,'generators'],
  [/^external-read$/,'ext-pwr'],[/^(voltage-1|Voltage1)$/,'bat-1'],[/^(voltage-2|Voltage2)$/,'bat-2'],
  [/^(commercial|galy|ac-ess|bus-tie|Elec|TopBus)/,'elec'],[/^(eng-bleed|pack-|air-|x-bleed)/,'air-cond'],
  [/^fuel-[lr]/,'fuel-pumps'],[/^(xfr-|fuel-mode|fuel-feed)/,'fuel-transfer'],[/^(rat|hyd-)/,'hyd'],
  [/^elec-pump-/,'elec-pump'],[/^(adr|ir|adirs)-/,'adirs'],[/^fire-/,'fire'],
  [/^(strobe|wing-lt|rwy|land-|nose)/,'ext-lt'],[/^(integ|dome|ann-lt|ice-lt|seat-belts|smoking|emergency|exit)/,'int-lt'],
  [/^ice-/,'ice'],[/^(brk-|steering)/,'gear'],[/^alt-step$/,'alt'],[/^(mach|metric|exped)$/,'fcu'],[/^ap-[12]$/,'ap'],
  [/^(qnh|baro)/,'baro'],[/^(range|efis-|adf-)/,'efis'],[/^(ls|loc|appr)$/,'approach'],
  [/^mcdu-data$/,'mcdu-status'],[/^mcdu-[lr][1-6]$/,'lsk'],[/^mcdu-/,'mcdu'],[/^switching-/,'switching'],
  [/^ecam-/,'ecam'],[/^(thrust-|disc-)/,'thrust'],[/^trim-/,'trim'],[/^rmp-/,'rmp'],[/^acp-/,'acp'],
  [/^xpdr-/,'xpdr'],[/^tcas-/,'tcas'],[/^wxr-/,'wxr'],[/^flood-/,'flood'],[/^rud-trim-/,'rud-trim'],
  [/^gravity-gear$/,'door-lock'],[/^efb-/,'efb'],[/^ap-disc$/,'sidestick']
]
const keyNames:Record<string,string>={
  rmp:'ACTIVE','rmp-stby':'STBY/CRS','rmp-outer':'外圈','rmp-inner':'内圈','rmp-swap':'换频',
  'ecam-config':'T.O CONFIG','ecam-canc':'EMER CANC','ecam-fctl':'F/CTL',
  'ecam-clr-upper':'左 CLR','ecam-clr-lower':'右 CLR'
}
export function resolvePart(name:string) {
  const node=name.replace(/(Legend|Label|Line|Off|On|Avail|Light|Tip|Pin|Head|Trigger|Rubber|Stripe|Fault|Collar|Grip|Latch|Button)$/,'')
  const raw=node.replace(/Guard$/,'')
  const base=raw.replace(/^right-(?!\d)/,'')
  const key=raw==='right-pfd'||raw==='right-nd'?'fo':base.replace(/^mcdu-(init|f-pln|dir|rad-nav)$/,'$1')
  const family=families.find(([re])=>re.test(base))?.[1]
  const source=controls.find(c=>c.id===key) ?? controls.find(c=>c.id===family)
  if(!source) return
  const right=raw!==base && key!=='fo'
  const item=right?controls.find(c=>c.mirrorOf===source.id):source
  if(!item) return
  const keyName=keyNames[base] ?? /^(?:rmp|ecam|acp|xpdr)-(vhf[123]|[0-7]|[a-z]+)$/.exec(base)?.[1].toUpperCase()
  const label=keyName?item.label+' · '+keyName:item.label
  // 只读亮着的字窗，灯灭时拾取仍落到后面的键帽。
  const light=/^(?:bat-[12]|ext-pwr|apu-\w+)(On|Off|Avail)$/.exec(name)?.[1]
  const lamp=light && label+' · '+light.toUpperCase()
  return {node,id:item.id,item,label,lamp,right,view:viewFor(item,raw==='Elec'?'ElecPlate':raw)}
}

export const actionName={press:'按下',push:'推入',pull:'拉出',left:'左转',right:'右转',open:'翻开保护盖',close:'合上保护盖',advance:'向前',retard:'向后'}
export type Action=keyof typeof actionName
export type Motion={node?:string;open?:string;angle:number;offset:number;action?:Action}
export const rest:Motion={angle:0,offset:0}
const covered=['idg-1','idg-2','ram-air']
export function operations(name:string,state:Motion):Action[] {
  if(name.endsWith('Label')||name.startsWith('right-')) return []
  const part=resolvePart(name)
  if(!part || part.lamp) return []
  const {node,id}=part
  if(node.endsWith('Guard')) return covered.includes(node.slice(0,-5))?[state.open===node?'close':'open']:[]
  if(covered.includes(node)) return state.open===node+'Guard'?['press']:[]
  if(['speed','hdg','alt','vs','baro'].includes(node)) return ['right','left','push','pull']
  const last=state.node===node?state.action:undefined
  if(node==='park-brk'||node==='alt-step') return last==='right'?['left','right']:['right','left']
  if(/^(eng-mode|efis|range|rud-trim|rmp-(inner|outer)|xpdr-switch\d|trim-[lr]|adirs-\d)$/.test(node)) return ['right','left']
  if(node==='flaps'||node==='speed-brake') return last==='retard'?['advance','retard']:['retard','advance']
  if(/^(eng-[12]|thrust-[12]|beacon|nav-logo|seat-belts)$/.test(node)) return last==='advance'?['retard','advance']:['advance','retard']
  if(/^(apu-|gen-|fuel-|xfr-|mcdu-|ecam-|efis-|ap-[12]|athr|reference|fd|rmp-(vhf|swap)|acp-vhf|xpdr-[0-7]|xpdr-clr)/.test(node)
     && !['ecam-upper','ecam-lower','ecam-canc'].includes(node)) return ['press']
  if(id==='sidestick' && node==='ap-disc') return ['press']
  return []
}

// 只改变当前可见机构的姿态。换件时上一件回中，保护盖独立保留到主动合上。
export function movement(state:Motion,name:string,action:Action):Motion {
  if(!operations(name,state).includes(action)) return state
  const node=resolvePart(name)!.node
  const open=state.open
  if(action==='open'||action==='close') return {...rest,open:action==='open'?node:undefined}
  if(node==='alt-step') return {open,node,action,offset:0,angle:action==='right'?-.52:.45}
  if(node==='park-brk') return {open,node,action,offset:0,angle:action==='right'?-Math.PI/2:0}
  const angle=state.node===node?state.angle:0
  if(action==='right'||action==='left') {
    // 有指针的选择器按各自面板刻度和止挡移动。
    const step=node==='efis'?Math.PI/4:node==='range'?Math.PI/5:node==='eng-mode'?.92:
      node.startsWith('adirs-')?.84:node.startsWith('xpdr-switch')?.74:Math.PI/8
    const next=angle+(action==='left'?step:-step)
    const stops=node==='efis'?[-1,3]:node==='range'?[-3,2]:/^(eng-mode|adirs-|xpdr-switch|rud-trim)/.test(node)?[-1,1]:undefined
    return {open,node,action,offset:0,angle:stops?Math.max(stops[0]*step,Math.min(stops[1]*step,next)):next}
  }
  if(action==='advance'||action==='retard') {
    const forward=node.startsWith('thrust-')?-.355:node.startsWith('eng-')?-.74:-.84
    return {open,node,action,offset:0,angle:action==='advance'?forward:0}
  }
  return {open,node,action,angle,offset:action==='pull'?.004:action==='push'?-.002:-.0014}
}
