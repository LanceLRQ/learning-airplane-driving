import type { PrinciplePath } from '../../Principle'
import { engineReading } from './engineLesson'
import { sides, type Engines } from './engines'
import { powerIndications, type PowerState } from './power'
import { airSettings, mainPumps, pumpLabels, systemIndications, systemLabels, type Systems } from './systems'
import { systemReading } from './systemsLesson'

export type GroundTopic='power'|'air'|'pumps'
export type GroundState=PowerState|Systems|Engines
// 内屏按 instruments.ts 的 1024 × 768 画面划区，同一块屏的地图和相邻行不代读。
type Area=[left:number,top:number,right:number,bottom:number]
type Point=PrinciplePath<{id:string;area?:Area}>['nodes'][number] & {readable:boolean}

export function groundPoint(path:ReturnType<typeof groundPath>,id:string,uv?:{x:number;y:number}) {
  const point=path.nodes.find(n=>n.id===id)
  if(!point?.readable) return
  if(!point.target.area) return id
  if(!uv) return
  const [left,top,right,bottom]=point.target.area
  const x=uv.x*1024,y=uv.y*768
  if(x>=left&&x<right&&y>=top&&y<bottom) return id
}

// 控件显示档位，只有亮度可判读的灯窗、表针和当前页的仪表才接受实物点读。
export function groundPath(state:GroundState,topic:GroundTopic,temperature=false) {
  const nodes:Point[]=[]
  function add(id:string,label:string,detail:string,status:Point['state'],readable=false,area?:Area) {
    nodes.push({id,label,detail,target:{id,area},state:status,readable})
  }
  const s='apu' in state?state:undefined
  const i=s&&systemIndications(s)
  const screen=s?.selfTest?'DISPLAY TEST · 自检中':'屏幕未受电'
  if(!s||!i||topic==='power') {
    const {available,standby,ac,dc,source,apuOffBus,transferOff,pfd}='apu' in state?i!:powerIndications(state)
    add('ground-available','GRD POWER AVAILABLE',available?'蓝灯亮 · 外电可选':'蓝灯灭',available?'on':'off',available||standby)
    add('meters','AC / DC',dc?'BAT '+dc+' V · GRD PWR '+(ac?ac+' V / 400 Hz':'无读数'):'电表无显示',dc?'on':'off',!!dc)
    add('grd-pwr','GRD PWR','瞬时请求 · 回中不能判断是否接入',state.externalInUse?'on':available?'wait':'off')
    add('apu-off-bus','APU GEN OFF BUS',!standby?'无指示电源':apuOffBus?'蓝灯亮 · APU 运行但未接入':'灯灭 · 仍需核实来源',
      !standby?'off':apuOffBus?'wait':'on',standby)
    for(const side of [1,2] as const) {
      const local=i?.lamps['source-'+side]??transferOff
      if(s) add('apu-gen-'+side,systemLabels[`apu-gen-${side}`],s.apuGen[side-1]?'已选用':'未选用',s.apuGen[side-1]?'on':'off')
      for(const lamp of ['source','transfer'] as const) {
        const id=`${lamp}-${side}` as const
        const lit=lamp==='source'?local:transferOff
        add(id,systemLabels[id],!standby?'无指示电源':lit?'亮':'灭',!standby?'off':lit?'wait':'on',standby)
      }
    }
    const ready=i?.readable??pfd
    add('pfd','机长 PFD',ready?'姿态与高度带可见':screen,ready?'on':pfd?'wait':'off',ready)
    return {nodes,source:source??'',question:'外电灯亮，谁在供电？',
      note:(source?'当前交流来源为 '+source+'。':'尚无交流来源。')+'交流表测外电插口。本题简化了配电，两侧 TRANSFER BUS OFF 共用受电结果。分侧核对来源还要看 SOURCE OFF。'}
  }

  const engines='eng' in state?state:undefined
  const sw=s.switches
  if(topic==='air') {
    add('apu-bleed','APU BLEED',!sw['apu-bleed']?'OFF':!i.duct?'ON · 管压不可读':i.air?'ON · APU 正在供气':'ON · APU 未供气',
      i.duct&&i.air?'on':sw['apu-bleed']?'wait':'off')
    for(const [j,live] of i.engineAir.entries()) {
      const id=j?'bleed-2':'bleed-1'
      const supply=!i.readable?'请再核实发动机显示':live?'同侧发动机供气':'等待同侧发动机运转'
      add(id,systemLabels[id],sw[id]?'ON · '+supply:'OFF',!sw[id]?'off':i.readable&&live?'on':'wait')
    }
    add('isolation','ISOLATION VALVE',airSettings.isolation[s.air.isolation]+(i.isolated?' · 两侧隔离':' · 两侧连通'),i.isolated?'off':'on')
    for(const [j,id] of (['pack-1','pack-2'] as const).entries()) {
      const selected=s.air[id]
      const load=!selected?'':!i.duct?' · 管压不可读':i.packs[j]?' · 组件得气':' · 组件未得气'
      add(id,systemLabels[id],airSettings[id][selected]+load,i.packs[j]?'on':selected?'wait':'off')
    }
    const duct=systemReading(s,'duct-press',i)
    add('duct-press','DUCT PRESS',duct??'未受电，管压不可读',!i.duct?'off':i.duct.every(Boolean)?'on':'wait',!!duct)
    if(temperature) {
      add('temp-source','AIR TEMP SOURCE',airSettings['temp-source'][s.air['temp-source']],'on')
      const temp=systemReading(s,'air-temp',i)
      add('air-temp','AIR TEMP',temp??'未受电，温度不可读',temp?'on':'off',!!temp)
    }
    if(engines) {
      for(const [j,side] of sides.entries()) {
        const {grd,idle}=engines[side]
        add('eng-start-'+(j+1),'ENGINE START '+(j+1),grd?'GRD':'OFF',!grd?'off':i.duct?.[j]?'on':'wait')
        add('start-'+(j+1),'启动手柄 '+(j+1),idle?'IDLE':'CUTOFF',idle?'on':'off')
      }
      const primary=engineReading(engines,'nd')
      add('nd','机长内屏 · 双发',primary??screen,primary?'on':'off',!!primary,[518,0,1024,550])
      const oil=engines.eng&&engineReading(engines,'right-nd')
      add('mfd-eng','MFD · ENG',engines.eng?'已选页':'未选页',engines.eng?'on':'off')
      add('right-nd','ENG · OIL PRESS',oil||(i.readable?'请在 MFD 选 ENG':screen),oil?'on':'off',!!oil,[0,302,506,724])
    }
    const pressure=!i.duct?'管压不可读，不能当作零压。':!i.duct[0]&&!i.duct[1]?'左右管均无压。':
      !i.duct[0]?'左管无压，右管有压不能代替左侧供气。':!i.duct[1]?'右管无压，左管有压不能代替右侧供气。':'双侧有压，仍需核实启动请求与发动机响应。'
    return {nodes,question:engines?'为什么一侧能转，另一侧不转？':'气源到达两侧了吗？',
      note:pressure+(engines?'同侧 GRD 请求预转，看 N2 和 MOTORING。提柄后再核对 FF、EGT 与转速。':'PACK 表示组件负载，AUTO 位还要核对隔离阀。')}
  }

  const {standby,lamps}=i
  function pump(id:keyof typeof pumpLabels,lamp:string) {
    const low=lamps[lamp]
    const light=!standby?'无指示电源':low?'亮':'灭'
    add(lamp,pumpLabels[id],(sw[id]?'ON':'OFF')+' · LOW PRESSURE '+light,!standby?'off':low?'wait':sw[id]?'on':'off',standby)
  }
  for(const id of [...mainPumps,'fuel-ctr-1','fuel-ctr-2'] as const) pump(id,id+'Low')
  const qty=systemReading(s,'nd',i)
  add('nd','FUEL QTY',qty??screen,qty?'on':'off',!!qty,[518,566,1024,730])
  for(const j of [0,1,2,3] as const) pump(`hyd-${j}`,'hyd-low-'+j)
  add('mfd-sys','MFD · SYS',s.sys?'已选页':'未选页',s.sys?'on':'off')
  const hyd=systemReading(s,'right-nd',i)
  add('right-nd','SYS · HYD PRESS',hyd??(i.readable?'请在 MFD 选 SYS':screen),hyd?'on':'off',!!hyd,[0,210,506,278])
  return {nodes,question:'泵开关在 ON，就有压力吗？',
    note:(i.source?'当前交流来源为 '+i.source+'。':'交流未接入，电泵没有供电。')+'逐泵核对低压灯，再看 A / B 系统压力。中央箱油量是固定样本，不能推算实际可用油量。'}
}
