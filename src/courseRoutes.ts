import { items } from './catalog'
import { lessons, lessonByFinding, lessonTitles } from './courses'
import { avionicsExams, exams, radioExams, radioTargets, type Paper } from './groundProgress'
import type { ExamRound } from './groundExam'
import type { RadioRound } from './radioExam'
import type { Start } from './panel'

type Scene=Exclude<Start,'powered'|'cold'>
type Practice={scene:Scene;title:string;devices:string[]} & (
  {alternate?:never;choices?:never;alternateDevices?:never} |
  {alternate:Scene;choices:[string,string];alternateDevices?:string[]}
)

// 只列 C172 的固定起点。课程中心和离线图鉴共用，不载入三维场景。
export const sections={cold:'冷舱',ground:'地面',radio:'无线电',avionics:'航电',autopilot:'自动驾驶',integrated:'综合练习'}
type Section=keyof typeof sections
export const practiceGroups:Record<Exclude<Section,'cold'|'integrated'>,Practice[]>={
  ground:[
    {scene:'mfd-off',title:'右屏黑了',devices:['航电电源','航电汇流条 1','航电汇流条 2','主电源','主电池','第二路航电断路器']},
    {scene:'mfd-boot',title:'右屏正在自检',devices:['显示备份']},
    {scene:'standby',title:'单屏备份',devices:['备用电池','母线电压','电池电流']},
    {scene:'dry-start',title:'只带转，没点着',devices:['发动机转速','电动燃油泵']},
    {scene:'primed-start',title:'预注后启动',devices:['点火钥匙','混合比','燃油流量']},
    {scene:'fuel-cut',title:'运转中断油',devices:['燃油切断阀']},
    {scene:'magnetos',title:'单磁电机对照',devices:[]},
    {scene:'shutdown',title:'正常关车',devices:['油门','选油器']},
    {scene:'lights',title:'灯光与空速管加温',devices:['电气开关排','防撞信标灯','着陆灯','滑行灯','航行灯','频闪灯','空速管加温']},
    {scene:'configuration',title:'地面构型检查',devices:['襟翼手柄','升降舵配平','左座驾驶盘','右座驾驶盘','方向舵脚蹬']}
  ],
  radio:[
    {scene:'com1',alternate:'com1-alt',choices:['现用 118.300','现用 124.850'],title:'COM1 单台',devices:['通信换频','通信待用频率']},
    {scene:'com2',alternate:'com2-alt',choices:['待用 119.800','待用 121.850'],title:'COM2 双台',devices:[]},
    {scene:'monitor',title:'监听与发话',devices:['音频面板','驾驶盘通话键','左座通话键','右座通话键','通信音量','一号发话台','监听第二台']},
    {scene:'transmit',title:'改用 COM2',devices:['二号发话台']},
    {scene:'nav',title:'NAV 识别',devices:['导航换频','导航待用频率','导航音量','监听导航一台','监听导航二台']},
    {scene:'xpdr',alternate:'xpdr-alt',choices:['延时登记','第四位立即登记'],title:'XPDR 应答机',devices:['屏幕软键']}
  ],
  avionics:[
    {scene:'nearest',alternate:'nearest-alt',choices:['SIMB · COM2','SIMC · COM1'],title:'左屏查频',devices:['最近机场','主飞行显示器','确认','清除']},
    {scene:'map',alternate:'map-alt',choices:['查 SIMB','查 SIMC'],title:'右屏与地图',devices:['多功能显示器','地图量程','地图细节','右屏机场栏','右屏频率栏','右屏清除']},
    {scene:'map-start',title:'右屏启动',devices:['右屏确认']},
    {scene:'altimeter',alternate:'altimeter-alt',choices:['调至 29.96','调至 29.86'],title:'气压与高度',devices:['气压设定','备用表气压','备用高度表','主屏选项']},
    {scene:'cdi',alternate:'cdi-alt',choices:['VOR1 · LAB','VOR2 · EDU'],title:'导航源',devices:['导航源','航道']},
    {scene:'eis',alternate:'eis-alt',choices:['初设 40 gal','初设 46 gal'],title:'发动机与油量',devices:['发动机菜单','发动机系统页','滑油压力','左油箱油量','右油箱油量','累计已用油量','计算剩余油量']},
    {scene:'direct',alternate:'direct-alt',choices:['飞向 SIMB','飞向 SIMC'],title:'列表直飞',devices:['直飞'],alternateDevices:['右屏直飞']},
    {scene:'waypoint',alternate:'waypoint-alt',choices:['标识 ABC','城市 ADA'],title:'输入航点',devices:['飞行管理旋钮'],alternateDevices:['右屏飞行管理旋钮']},
    {scene:'fpl',alternate:'fpl-alt',choices:['修改计划','新建计划'],title:'飞行计划',devices:['飞行计划'],alternateDevices:['右屏飞行计划']},
    {scene:'leg',alternate:'leg-alt',choices:['三点计划','空计划'],title:'恢复航段',devices:['页面菜单','右屏页面菜单','右屏激活航段']},
    {scene:'proc',alternate:'proc-alt',choices:['先加载','直接激活'],title:'程序辨认',devices:['右屏飞行程序'],alternateDevices:['飞行程序']}
  ],
  autopilot:[
    {scene:'pilot',alternate:'pilot-alt',choices:['仅有 FD','AP 已接通'],title:'指引与接通',devices:['自动驾驶','飞行指引']},
    {scene:'hold',alternate:'hold-alt',choices:['转向 008°','转向 352°'],title:'航向与高度保持',devices:['预选航向','预选高度','航向模式','高度保持']},
    {scene:'climb',alternate:'climb-alt',choices:['VS 爬升','FLC 下降'],title:'爬降与截获',devices:['垂直速度模式','抬头调整','低头调整'],alternateDevices:['高度改变模式']},
    {scene:'track',alternate:'track-alt',choices:['NAV 跟随','APR 进近'],title:'导航与进近',devices:['导航模式'],alternateDevices:['进近模式']},
    {scene:'disconnect',alternate:'disconnect-alt',choices:['手动断开','指引失效'],title:'断开与恢复',devices:['自动驾驶断开键']}
  ]
}
const practices:Practice[]=[...Object.values(practiceGroups).flat(),{scene:'baro-check',title:'主备高度差',devices:[]}]
const scenes=practices.flatMap(p=>p.alternate?[p.scene,p.alternate]:[p.scene])
export function practiceTitle(scene:Scene) {
  const entry=practices.find(p=>p.scene===scene||p.alternate===scene)!
  return entry.title+(entry.alternate?(entry.scene===scene?' · A 组':' · B 组'):'')
}
export const practiceHash=(scene:Scene)=>'#/cockpit/practice/'+scene
export function practiceRoute(hash:string) {
  return scenes.find(scene=>practiceHash(scene)===hash)
}
export function courseSection(hash:string) {
  if (hash==='#/courses/integrated/com2' || hash==='#/courses/integrated/mfd') return 'integrated'
  return (Object.keys(sections) as Section[]).find(id=>hash==='#/courses/'+id)
}
export function devicePractice(name:string,current?:Start) {
  for (const entry of practices) {
    const alternate=entry.alternateDevices?.includes(name)
    if (alternate || entry.devices.includes(name)) {
      const scene=alternate && entry.alternate || entry.scene
      return {href:practiceHash(scene),current:current!==undefined&&(current===entry.scene||current===entry.alternate),label:'带练 · '+entry.title+(alternate?' · B 组':'')}
    }
  }
}

const avionicsScenes:Record<keyof typeof avionicsExams,Scene>={
  freqA:'nearest',freqB:'map-alt',altA:'altimeter',altB:'altimeter-alt',cdiA:'cdi',cdiB:'cdi-alt',eisA:'eis',eisB:'eis-alt',
  directA:'direct',directB:'direct-alt',fplA:'fpl',fplB:'fpl-alt',legA:'leg',legB:'leg-alt',procA:'proc',procB:'proc-alt',
  pilotA:'pilot',pilotB:'pilot-alt',holdA:'hold',holdB:'hold-alt',trackA:'track',trackB:'track-alt',disconnectA:'disconnect',disconnectB:'disconnect-alt'
}

// 地面、无线电各卷的固定机况不同于普通带练，沿用本卷单项补练。
const groundTargets:Record<Paper,NonNullable<ExamRound['drill']>[]>={
  dual:['Bat','Bus1','Bus2','ParkBrake','Backup','Key','reading'],
  reserve:['Standby','Landing','Flaps','ParkBrake','Bat','Key','reading'],
  stop:['Mixture','Throttle','Bus1','Bus2','Key','ParkBrake','Bat','FuelShutoff','reading'],
  charge:['Alt','Taxi','Flaps','ParkBrake','Key','reading']
}
const radioIssues:Record<RadioRound['paper'],NonNullable<RadioRound['drill']>[]>={
  comA:['com','ptt'],comB:['com','ptt'],navA:['nav','station'],navB:['nav','station'],
  xpdrA:['code','mode','read'],xpdrB:['code','mode','read']
}
export const communicationChapters={
  comA:{chapter:'workshop/radio-a',radio:2,mic:1},
  comB:{chapter:'workshop/radio-b',radio:1,mic:2}
} as const

export function communicationGuide(paper:RadioRound['paper'],target?:RadioRound['drill']) {
  if(paper!=='comA'&&paper!=='comB') return
  const {chapter,radio}=communicationChapters[paper]
  return {chapter,control:target==='com'?'05:COM ↔':target==='ptt'?'Listen'+radio:undefined}
}

const coldDrills=lessons.slice(1).map(target=>({kind:'cold' as const,paper:'cold' as const,target}))
const paperDrills=[
  ...(Object.keys(groundTargets) as Paper[]).flatMap(paper=>groundTargets[paper].map(target=>({kind:'ground' as const,paper,target}))),
  ...(Object.keys(radioIssues) as RadioRound['paper'][]).flatMap(paper=>radioIssues[paper].map(target=>({kind:'radio' as const,paper,target})))
]
const drills=[...coldDrills,...paperDrills]
const drillHash=(drill:typeof drills[number])=>'#/cockpit/drill/'+drill.paper+'/'+drill.target
export function drillRoute(hash:string) {
  return drills.find(drill=>drillHash(drill)===hash)
}
export function coldPractice(mistakes:string[]) {
  const lesson=mistakes.map(title=>lessonByFinding.get(title)).find(Boolean)
  const drill=coldDrills.find(d=>d.target===lesson)
  if (lesson && drill) return {href:drillHash(drill),label:'补练 · '+lessonTitles[lesson]}
}
export function paperPractice(paper:keyof typeof avionicsExams|Paper|RadioRound['paper'],mistakes:string[]=[]) {
  const options=paperDrills.filter(d=>d.paper===paper)
  if (!options.length) {
    const id=paper as keyof typeof avionicsExams
    return {href:practiceHash(avionicsScenes[id]),label:'带练 · '+avionicsExams[id]}
  }
  const matched=mistakes.map(mistake=>options.find(d=>d.kind==='radio'?radioTargets[d.target]===mistake:
    mistake.endsWith(' · '+(d.target==='reading'?'判读':items[d.target].mark)))).find(Boolean)
  const drill=matched ?? options[0]
  const name=drill.kind==='radio'?radioExams[drill.paper]:exams[drill.paper]
  const action=matched?'补练':mistakes.length?'普通再练':'再练'
  return {href:drillHash(drill),label:action+' · '+name}
}

export function afterC172Pass(paper:'cold'|Parameters<typeof paperPractice>[0]) {
  if(paper==='cold') return {href:'/companion/#1',label:'带到游戏练'}
  if(paper==='comA'||paper==='comB') return {href:'/companion/#'+communicationChapters[paper].chapter,label:'带到游戏练'}
  return {href:paperPractice(paper).href,label:'练习同类任务'}
}

export const diagnosticGroups=[
  {title:'右屏黑了',ids:['mfd-a','mfd-b']},
  {title:'COM2 无声',ids:['com2-a','com2-b']},
  {title:'有航线却没跟随',ids:['route-a','route-b']},
  {title:'预选高度变了却没爬降',ids:['altitude-a','altitude-b']}
] as const
export type DiagnosticId=typeof diagnosticGroups[number]['ids'][number]
export const diagnosticVariant=(id:DiagnosticId)=>id.slice(-1).toUpperCase()+' 组'
export function integrationTitle(id:DiagnosticId|'turnaround') {
  if(id==='turnaround') return '地面综合练习'
  const group=diagnosticGroups.find(group=>group.ids.some(question=>question===id))!
  return group.title+' · '+diagnosticVariant(id)
}
export const diagnosticHash=(id:DiagnosticId)=>'#/cockpit/diagnostics/'+id
export const diagnosticIds=()=>diagnosticGroups.flatMap(group=>[...group.ids])
export function alternateDiagnostic(id:DiagnosticId) {
  const pair=diagnosticGroups.find(group=>group.ids.some(key=>key===id))!
  return pair.ids[0]===id?pair.ids[1]:pair.ids[0]
}
export const diagnosticRoute=(hash:string)=>diagnosticIds().find(id=>hash===diagnosticHash(id))

export const observationTopics={com2:'COM2 无声',mfd:'右屏暂时读不到'}
export type ObservationTopic=keyof typeof observationTopics
export const observationHash=(topic:ObservationTopic)=>'#/cockpit/observe/'+topic
export const observationRoute=(hash:string)=>(Object.keys(observationTopics) as ObservationTopic[]).find(t=>hash===observationHash(t))
export function diagnosticReturn(hash:string) {
  const topic=observationRoute(hash)
  if(topic) return '#/courses/integrated/'+topic
}

export const turnaroundHash='#/cockpit/turnaround'

export type C172Contrast={key:'mfd'|'start'|'rpm'|'charge';side:'a'|'b'}
export function contrastRoute(hash:string):C172Contrast|undefined {
  const route=/^#\/cockpit\/contrast\/(mfd|start|rpm|charge)\/(a|b)$/.exec(hash)
  if (route) return {key:route[1],side:route[2]} as C172Contrast
}
