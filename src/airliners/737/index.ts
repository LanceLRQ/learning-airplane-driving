export const zones={
  displays:{name:'主显示',view:'看正前方四块大屏'},
  glareshield:{name:'遮光板',view:'沿风挡下缘看横排控制板'},
  overhead:{name:'顶板',view:'从风挡上缘抬头'},
  pedestal:{name:'中央台',view:'向右下看两座之间，靠主屏的一端为前'},
  wheel:{name:'操纵盘',view:'低头看机长驾驶盘和下方脚舱'},
  side:{name:'侧板',view:'转向左侧窗'}
}
export type Zone=keyof typeof zones
type Source={title:string;url:string}
export type Control={
  id:string
  zone:Zone
  label:string
  name:string
  aliases?:string
  scope:'可操作'|'可读'|'仅辨认'|'未证实'
  position:string
  english:string
  note:string
  verify:string
  practice?:string
  sources:Source[]
}

// 只用 MMEL 核对 MAX 设备名称。PDF 页序与印刷编号分别来自原件。
function device(page:number,printed:string):Source {
  return {title:'FAA MMEL 7a · PDF '+page+' · 印刷 '+printed,
    url:'https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page='+page}
}
function panel(slug:string,heading:string):Source {
  return {title:'AviationHunt · '+heading,url:'https://www.aviationhunt.com/'+slug+'/'}
}
function layout(anchor:string,heading:string):Source {
  return {title:'MAX 分区 · '+heading,url:'https://www.aviationhunt.com/b737-max-cockpit-panels/#'+anchor}
}
function mcp(section:string) {
  return panel('b737-mode-control-panel','MCP §'+section)
}
function stand(heading:string) {
  return panel('boeing-737-control-stand',heading)
}
function bus(heading:string) {
  return panel('b737-ground-power-and-bus-switching-panel',heading)
}
function bleed(heading:string) {
  return panel('b737-bleed-air-control-panel',heading)
}
function cdu(anchor:string,heading:string):Source {
  return {title:'SimTuts · 通用 CDU · '+heading,url:'https://simtuts.com/guides/boeing-737-cdu-fmc-explained#'+anchor}
}
function phase(heading:string):Source {
  return {title:'Flight Checklist · 2026-08-21 · '+heading,url:'https://flightchecklist.app/msfs/boeing-737-max/documents'}
}
const powerUp=phase('02 Electrical Power-Up')
const start=phase('08 Engine Start')
const preflight=phase('05 CDU Preflight')
const update={title:'微软 1.2.7.0 · APU GEN',url:'https://www.flightsimulator.com/release-notes-1-2-7-0-available-now-msfs-2024/'}
const su1={title:'微软 SU1 · 1.3.23.0',url:'https://www.flightsimulator.com/msfs2024-sim-update-1/'}
const su2={title:'微软 SU2 · 1.4.20.0',url:'https://www.flightsimulator.com/msfs2024-sim-update-2/'}
const su3={title:'微软 SU3 · 1.5.27.0',url:'https://www.flightsimulator.com/sim-update-3-msfs-2024/'}
const su4={title:'微软 SU4 · 1.6.32.0',url:'https://www.flightsimulator.com/sim-update-4-msfs-2024/'}
const boeing={title:'波音 · Flight deck enhancements',url:'https://www.boeing.com/commercial/737max/by-design'}
const fma={title:'Fly Away Simulation · FMA',url:'https://flyawaysimulation.com/ask/answers/fly-boeing-737-max-msfs-2024/#what-should-the-flight-mode-annunciator-show'}
const display=panel('b737-display-units','Display Units')
const unit=cdu('the-physical-unit','The physical unit')
const edit=cdu('the-one-boeing-concept-to-nail-exec-and-staged-modifications','EXEC')
const lights=panel('b737-cockpit-lighting-control','P1 / P8 / P21 / P23')
const windows=device(87,'2.22-11-03.1')
const switches=device(90,'2.22-11-05.1')
const modes=device(91,'2.22-11-05.2')
const ground=device(166,'2.24-41-01.1')
const engineStart=panel('b737-engine-start-panel','ENGINE START Switches')
const forward=layout('p5fwd','P5 FWD')
const main=layout('p1p3','P1 / P3')
const front=layout('p9','P9')
const aft=layout('p8','P8')
const trim=panel('b737-aileron-and-rudder-trim-panel','Control Wheel / Rudder Pedals')

// 分级说明资料可支持哪种观察。查词不含机型状态或操作逻辑。
export const controls:Control[]=[
  {id:'grd-pwr',zone:'overhead',label:'GRD PWR',name:'地面电源开关',aliases:'地面电源|外电|外接电源|GPU|Ground Power|外部电源',scope:'可操作',
    practice:'点杆帽向 ON 瞬拨。点上侧 OFF 字样撤选。松手回中，继续核对供电结果。',
    position:'前顶板左半，发电机拨杆上方，紧邻 GRD POWER AVAILABLE 灯。',english:'Request ground power, then check both transfer buses.',
    note:'外电可用时向 ON 瞬拨，请求接入。松手回中后看两侧 TRANSFER BUS OFF，再低头看用电设备。已有其他电源时，屏幕可能一直亮着。',
    verify:'同一冷舱分别有、无地面电源，记录可用灯、两路供电与屏幕。SU2 修过电瓶关闭时的外电问题，别预设 BAT 必须先开。',
    sources:[bus('GRD PWR Switch'),ground,su2,powerUp]},
  {id:'ground-available',zone:'overhead',label:'GRD POWER AVAILABLE',name:'地面电源可用灯',aliases:'GPU|外接电源|外电|GRD PWR AVAIL|地面电源',scope:'可读',
    practice:'点灯窗读回。本题接入后蓝字仍亮，机外撤源才灭。',
    position:'顶板地面电源拨杆旁的小灯窗。',english:'Available power may still be off the buses.',
    note:'灯亮提示外部来源可用。要确认已带载，还需对照选用来源、汇流条指示和设备。机外有电源车也不能替舱内作答。',
    verify:'保持起点不变，分别记录叫车、接线、接入前后灯窗与设备，核对灯是否保持。',sources:[bus('GRD POWER AVAILABLE Light'),ground,powerUp]},
  {id:'bat',zone:'overhead',label:'BAT',name:'电瓶开关',aliases:'电池|Battery|护盖',scope:'可操作',
    practice:'开盖后点拨杆切换 ON 和 OFF。直流样例读数见上方 DC VOLTS。',
    position:'电表区带护盖的拨杆，与量测选择器分开。',english:'Check the battery switch and the DC indication.',
    note:'电瓶有电时，分开观察护盖、拨杆和直流读数。电瓶供电不能证明地面交流电已接入。',
    verify:'在没有外电和已有外电的两种起点核对开盖方式、开关位置和亮起的设备。',sources:[panel('b737-ac-dc-metering-panel','BAT Switch'),powerUp,su2]},
  {id:'bat-guard',zone:'overhead',label:'BAT GUARD',name:'电瓶护盖',aliases:'电池盖|电瓶开关护盖|护盖|Battery Guard',scope:'可操作',
    position:'前顶板电表下方，BAT 拨杆外侧的黑色翻盖。BAT GUARD 是检索名，面板印 BAT。',english:'Closing the guard selects ON. Lifting it leaves the switch in place.',
    practice:'点翻盖合上或掀开。盖下的拨杆需开盖后才能单独拨动。',
    note:'合盖时将开关带到 ON。再翻开护盖，拨杆仍留在原位。想判断供电还要读表。',
    verify:'核对默认机按键命中、合盖联动与拨杆反馈。',sources:[panel('b737-ac-dc-metering-panel','Battery Switch'),forward,powerUp]},
  {id:'standby-power',zone:'overhead',label:'STANDBY POWER',name:'备用电源选择',aliases:'STANDBY PWR OFF|备用供电|护盖',scope:'可操作',
    position:'两侧发电机驱动保护开关之间的带盖选择器。',english:'Read the switch position and the standby power light.',
    note:'AUTO 允许按供电条件切换。对照现有电源和 STANDBY PWR OFF 指示，护盖位置本身不能证明有电。',
    verify:'核对带盖件的交互和同一档位下更换供电来源后的灯窗。',sources:[panel('b737-generator-drive-and-standby-power-panel','STANDBY POWER'),powerUp]},
  {id:'meters',zone:'overhead',label:'AC / DC',name:'交流与直流电表',aliases:'AC|DC|电压|电流|频率|AC Meters Selector|GRD PWR 表位',scope:'可操作',
    practice:'点电表读数。固定选择 BAT 与 GRD PWR，数值仅供比较。',
    position:'前顶板左半，BAT 附近两枚量测旋钮和上方表窗。',english:'Select the source to measure, then read its units.',
    note:'电表受电后分别看电压、电流或频率。AC 转至 GRD PWR 是换量测对象，能读到电压也不能证明它在供电。',
    verify:'只转量测旋钮，核对目标、电表单位和汇流条状态是否分别变化。',sources:[panel('b737-ac-dc-metering-panel','AC / DC Meters Selector')]},
  {id:'transfer-bus',zone:'overhead',label:'TRANSFER BUS OFF',name:'转换汇流条断电指示',aliases:'母线|汇流排|供电',scope:'可读',
    practice:'分别点左右上排的灯窗。仅在指示电路受电时解释灯态。',
    position:'发电机开关上方的左右两组灯窗。',english:'Check the left and right transfer buses separately.',
    note:'指示系统有电时，分侧找未受电的转换汇流条。还要看来源与用电设备。全舱断电时灯灭无法证明有电。',
    verify:'对比无来源、首次供电与换源三个画面，分别核对两侧灯和屏幕。',sources:[bus('TRANSFER BUS OFF Lights'),su2]},
  {id:'source-off',zone:'overhead',label:'SOURCE OFF',name:'供电来源指示',aliases:'电源未选|电源选择',scope:'可读',
    practice:'只读。样件中两路同时选用或解除供电，未演示跨供。',
    position:'电源区两组 TRANSFER BUS OFF 下方。',english:'Which source is selected on each side?',
    note:'指示电路受电后查看各侧是否选有来源。另一侧可能跨供，因此还要单独查看汇流条。',
    verify:'换用 APU 或发动机发电，记录同侧 SOURCE OFF 和 TRANSFER BUS OFF 的组合。',sources:[bus('SOURCE OFF Lights')]},
  {id:'bus-transfer',zone:'overhead',label:'BUS TRANSFER',name:'汇流条转换控制',aliases:'母线转换|跨供|护盖',scope:'仅辨认',
    position:'地面电源附近、两组供电灯之间的带盖件。',english:'Identify the guarded bus transfer switch.',
    note:'有多个供电路径时，此件涉及汇流条之间的转换方式。接入外电另找 GRD PWR。',
    verify:'对照初态、AUTO 标记与左右灯组，不据护盖推断已发生转换。',sources:[bus('BUS TRANSFER Switch'),forward]},
  {id:'apu',zone:'overhead',label:'APU',name:'辅助动力装置启动',aliases:'APU START|辅助动力|Auxiliary Power Unit',scope:'可操作',
    position:'前顶板靠风挡一排，发动机启动选择器附近。',english:'Check the APU itself before checking its generator or bleed air.',
    note:'具备启动电源和燃油时，拨到 START 发出请求，释放后回到 ON。还要看 APU 自身指示，再分查发电和引气。',
    verify:'比较发出请求与已可用两种状态，记录告警、供电和引气读数，不按秒数认定成功。',sources:[panel('b737-apu-switch-and-lights','APU Switch'),update,powerUp]},
  {id:'apu-gen',zone:'overhead',label:'APU GEN',name:'辅助动力发电机接入',aliases:'辅助发电|APU 发电',scope:'可操作',
    position:'电源区四枚发电机拨杆的内侧两枚。',english:'Two bus switches share one APU generator.',
    note:'同一台 APU 的发电机可用后，按侧请求接入。看 APU GEN OFF BUS 和两侧汇流条，再查用电设备。',
    verify:'对照只选一侧和加入发动机发电后的灯组，复核跨供。不要据此判断气路。',sources:[bus('APU Generator Switches'),device(160,'2.24-21-01.1'),update,powerUp]},
  {id:'apu-off-bus',zone:'overhead',label:'APU GEN OFF BUS',name:'辅助发电机离线灯',scope:'可读',
    practice:'点读共用灯窗。在 APU 已供电的起点，改用外电后留意它的变化。',
    position:'内侧两枚 APU GEN 共用的指示窗。',english:'Check generator availability as well as bus status.',
    note:'发电机可用但尚未带载时可见此提示。熄灭也可能源于发电机不可用，要再查 APU 与汇流条。',
    verify:'分别记录 APU 未启动、可用和供电后的同一灯窗。',sources:[bus('APU Generator Off Bus Light'),device(162,'2.24-28-02.1'),update]},
  {id:'gen',zone:'overhead',label:'GEN 1 / GEN 2',name:'左右发动机发电机',aliases:'发动机发电|GEN OFF BUS|GEN',scope:'可操作',
    position:'电源区最外侧两枚发电机拨杆与各自的灯。',english:'Match each generator to its engine and bus.',
    note:'同侧发动机稳定且发电机可用时，分侧请求接入。核对 GEN OFF BUS、汇流条供电与负载。屏幕常亮时也可能已换源。',
    verify:'保留一种替代供电，对照两侧发动机和发电机状态，记录是否自动切换。',sources:[bus('Generator Switches'),device(157,'2.24-11-01.1'),device(161,'2.24-28-01.1'),phase('09 After Start')]},
  {id:'apu-bleed',zone:'overhead',label:'APU BLEED',name:'辅助动力装置引气',aliases:'APU 引气|引气|BLEED|气源',scope:'可操作',
    position:'右半顶板气源区下方，两侧发动机引气开关之间。',english:'Read duct pressure on the side that needs air.',
    note:'APU 已可用且气路相通时，选择引气后读 DUCT PRESS 对应侧。APU GEN 只能说明电源选择。',
    verify:'保持 APU 发电不变，比较引气选用前后两侧管压。另查隔离阀和其他气源。',sources:[bleed('APU BLEED Air Switch'),device(445,'2.49-52-01.1'),start]},
  {id:'eng-bleed',zone:'overhead',label:'1 BLEED / 2 BLEED',name:'发动机引气',aliases:'引气|BLEED|ENG BLEED|气源',scope:'可操作',
    position:'APU BLEED 两侧，左 1 右 2。',english:'Check each engine bleed source against duct pressure.',
    note:'相应发动机能供气且阀路允许时，选择该侧引气并读左右管压。开关位置无法单独说明气源来自哪侧。',
    verify:'比较单侧可用与双侧可用时的管压和隔离状态。',sources:[bleed('Engine BLEED Air Switch'),device(410,'2.36-11-01.1')]},
  {id:'dual-bleed',zone:'overhead',label:'DUAL BLEED',name:'双路引气提示灯',scope:'仅辨认',
    position:'右侧引气面板，在发动机与 APU 引气控制附近。',english:'Check the bleed sources and isolation valve together.',
    note:'指示有电时，对照 APU 引气阀、发动机引气选择和隔离阀。灯名本身不能证明两侧已有足够管压。',
    verify:'记录本机已有灯光与气路配置，具体点亮条件另核。',sources:[bleed('DUAL BLEED Light'),forward]},
  {id:'duct',zone:'overhead',label:'DUCT PRESS',name:'引气管道压力',aliases:'管压|DUCT PRESSURE',scope:'可读',
    position:'右半顶板气源区的双针仪表。',english:'Trace each pointer to its own duct.',
    note:'先确认仪表有效，再分左右读针。气源能用、管路连通和实际有压力要各自核实。',
    verify:'只改变气路连通条件，观察两针是否仍一致。',sources:[bleed('DUCT PRESSURE Indicator'),device(422,'2.36-21-01.1')]},
  {id:'packs',zone:'overhead',label:'L PACK / R PACK',name:'空调组件',aliases:'左空调|右空调|空调包',scope:'可操作',
    position:'右半顶板气源区，隔离阀两旁。',english:'Read each pack separately from the isolation valve.',
    note:'有供气时按侧看 OFF、AUTO 或 HIGH。组件使用气源，需核对管压和组件指示，不能把 AUTO 当作阀门反馈。',
    verify:'记录同一气源下两侧组件选择和读数，不按单一档位推断发动机能否启动。',sources:[panel('b737-air-conditioning-control-panel','PACK Switch'),device(65,'2.21-51-01.1')]},
  {id:'isolation',zone:'overhead',label:'ISOLATION VALVE',name:'引气隔离阀',aliases:'隔离活门|气路',scope:'可操作',
    position:'两个 PACK 选择器之间。',english:'Can the available air reach the other duct?',
    note:'该阀影响两侧气路连通。读 CLOSE、AUTO、OPEN 及两侧管压。AUTO 的实际结果还受系统条件影响。',
    verify:'在相同单侧供气下对照两侧管压，保留各组件与引气选择。',sources:[bleed('ISOLATION VALVE Switch'),device(420,'2.36-13-02.1')]},
  {id:'fuel',zone:'overhead',label:'FUEL PUMPS',name:'主油箱燃油泵',aliases:'FWD|AFT|LOW PRESSURE|油泵|FUEL PUMP',scope:'可操作',
    position:'顶板左侧燃油区，按两翼和 FWD、AFT 分组。',english:'Check fuel quantity and the selected pump’s pressure light.',
    note:'有油且泵有供电时，按油源对照开关与同组 LOW PRESSURE。油量充足也可能没有泵压。',
    verify:'保留两侧油量，单独比较一组泵的开关和低压灯。',sources:[panel('b737-fuel-control-panel','Main Tank FUEL PUMP'),device(244,'2.28-22-01.1'),device(256,'2.28-42-01.1')]},
  {id:'center-fuel',zone:'overhead',label:'CTR',name:'中央油箱泵',aliases:'中央燃油泵|CTR PUMPS|LOW PRESSURE',scope:'仅辨认',
    position:'顶板燃油区中间，独立于左右主油箱泵。',english:'Check the center tank quantity before interpreting its pump lights.',
    note:'先看中央油箱的油量与泵供电，再认各泵开关和低压指示。不能照搬主油箱的亮灭规律。',
    verify:'对照中央油箱空与有油时的提示，自动关泵条件另核。',sources:[panel('b737-fuel-control-panel','Center Tank'),device(246,'2.28-22-03.1')]},
  {id:'crossfeed',zone:'overhead',label:'CROSSFEED',name:'燃油交输',aliases:'交输阀|VALVE OPEN',scope:'仅辨认',
    position:'燃油区两侧供油图线之间的旋钮。',english:'Find the crossfeed valve indication.',
    note:'交输影响供油路径。有电时分别看旋钮方向和 VALVE OPEN，泵压仍需按泵核对。',
    verify:'对照游戏面板的管线、位置指示与阀门反馈。',sources:[panel('b737-fuel-control-panel','CROSSFEED Selector')]},
  {id:'hyd',zone:'overhead',label:'HYD PUMPS',name:'液压泵',aliases:'液压系统|LOW PRESSURE|ELEC|液压电泵|HYDRAULIC',scope:'可操作',
    position:'气源区左邻，按 A、B 系统找 ENG 和 ELEC 两种泵。',english:'Read pressure separately from hydraulic quantity.',
    note:'发动机泵依靠对应发动机，电泵依靠供电。对照各泵 LOW PRESSURE 与系统压力，液量另读。',
    verify:'保持一种驱动来源不变，对照另一种可用与缺失时的灯和系统压力。',sources:[panel('b737-hydraulic-control-panel','Hydraulic Pump LOW PRESSURE'),device(270,'2.29-34-01.1'),device(271,'2.29-34-02.1')]},
  {id:'irs',zone:'overhead',label:'IRS L / R',name:'左右惯性基准系统',aliases:'惯导|ALIGN|NAV|惯性导航',scope:'仅辨认',
    position:'越过前顶板向后看，找到两侧方式选择器。',english:'Check alignment before relying on the map.',
    note:'有电后看方式旋钮与 ALIGN，再对照位置资料和导航显示。看到 NAV 档仍要核对准备状态。',
    verify:'冷舱和已运转起点分别记录位置是否预填、指示和地图内容。',sources:[layout('p5aft','P5 AFT'),panel('b737-irs-mode-selector-unit','IRS Mode Selector'),phase('03 Preliminary Preflight')]},
  {id:'position',zone:'overhead',label:'POSITION',name:'航行灯',aliases:'NAV|NAV LIGHTS|位置灯',scope:'仅辨认',
    position:'顶板靠风挡的外灯控制排。',english:'Identify the position lights, separate from navigation modes.',
    note:'有电后看外灯选择与机外灯光。这里的 NAV 是搜索别名，导航电台另在中央台。',
    verify:'对照默认机档位、机外画面和灯光绑定，核实是否联动。',sources:[forward,panel('boeing-737-exterior-lighting','Position Lights')]},
  {id:'external-lights',zone:'overhead',label:'LANDING / TAXI',name:'着陆灯与滑行灯',aliases:'外灯|机外照明',scope:'仅辨认',
    position:'前顶板靠风挡一排，各自独立的开关组。',english:'Match each switch group to its external lights.',
    note:'有电时分别对照着陆灯与滑行灯的开关和机外照明。不能用面板背光判断灯是否照亮地面。',
    verify:'按同一机位分日夜比对开关数量、标字和外景。',sources:[forward,panel('boeing-737-exterior-lighting','Landing and Ground Maneuvering Lights')]},
  {id:'beacon',zone:'overhead',label:'ANTI COLLISION',name:'防撞灯',aliases:'BEACON|信标灯',scope:'仅辨认',
    position:'前顶板靠风挡，POSITION 邻近的外灯排。',english:'Check the beacon separately from the position lights.',
    note:'有电时对照开关与机外闪光，区分防撞灯和航行灯。',
    verify:'核对闪光来源及游戏灯光快捷键，排除多灯联动。',sources:[forward,panel('boeing-737-exterior-lighting','Anti-Collision Lights')]},
  {id:'belts',zone:'overhead',label:'FASTEN BELTS',name:'系好安全带提示',aliases:'SEAT BELT|安全带灯',scope:'仅辨认',
    position:'抬头找前顶板的客舱提示开关。',english:'Locate the passenger sign control on the overhead panel.',
    note:'有电时查控制档位和客舱提示，区分指示与实际乘员状态。第三方分段用 Seat Belt 检索。',
    verify:'对照默认机的具体印字、提示音及辅助设置，档位与自动逻辑待核。',sources:[phase('06 Before Start'),forward]},
  {id:'heat',zone:'overhead',label:'WINDOW HEAT / PROBE HEAT',name:'风挡与探头加温',aliases:'窗加温|探头加热|风挡加热',scope:'仅辨认',
    position:'前顶板右半的加温区，分别看窗位和探头分组。',english:'Identify the heated item before reading its light.',
    note:'有电时按窗位或探头找对应指示。不能把某一处灯亮推广到全部加温设备。',
    verify:'对照冷舱和已运转起点的分组、灯名与电源条件。',sources:[forward,phase('04 Cockpit Preparation')]},
  {id:'anti-ice',zone:'overhead',label:'ANTI-ICE',name:'机翼与发动机防冰',aliases:'发动机防冰|机翼防冰',scope:'仅辨认',
    position:'顶板右侧加温区附近，先辨机翼和左右发动机。',english:'Read the valve indication for the selected system.',
    note:'有相应气源时，区分开关请求与阀门反馈。风挡加温另有供电控制。',
    verify:'只核名称、侧别和可见指示，天气与辅助对动作的影响另记。',sources:[forward,su2]},
  {id:'alt-cabin',zone:'overhead',label:'FLT ALT / LAND ALT',name:'座舱增压高度设置',aliases:'着陆高度|增压面板',scope:'仅辨认',
    position:'前顶板右侧的增压面板。',english:'Keep cabin pressure settings separate from the MCP altitude.',
    note:'增压面板受电后读两个高度窗，分别关联飞行和着陆。自动驾驶目标高度另在遮光板。',
    verify:'对照初始增压窗与 MCP 目标窗，核实预设值来源。',sources:[panel('b737-cabin-pressurization-panel','FLT ALT / LAND ALT'),su1]},
  {id:'engine-start',zone:'overhead',label:'ENGINE START 1 / 2',name:'发动机启动选择器',aliases:'ENG START|GRD|启动旋钮|起动选择器|ENGINE START 2',scope:'可操作',
    position:'前顶板靠风挡，两枚旋钮左 1 右 2。',english:'Check the start valve and N2 on the selected side.',
    note:'电源和启动气源就绪时，转至 GRD 请求地面启动。对照同侧启动活门提示和 N2。中央台另有启动手柄。',
    verify:'比较目标侧有、无气源时的反馈，另核旋钮保持和脱开条件。',sources:[engineStart,device(517,'2.80-11-02.1'),start,su2]},
  {id:'ignition',zone:'overhead',label:'IGN L / BOTH / IGN R',name:'点火器选择',aliases:'点火选择|Ignition',scope:'仅辨认',
    position:'两枚 ENGINE START 选择器之间。',english:'Identify the igniter selection, then check the engine number.',
    note:'点火系统有供电时，L 与 R 表示点火器选择。要找启动的发动机，另看编号 1 与 2 的旋钮。',
    verify:'对照两侧开关和游戏提示，单看点火选择不能证明已点火。',sources:[panel('b737-engine-start-panel','Ignition Select Switch'),forward]},

  {id:'du',zone:'displays',label:'DISPLAY UNITS',name:'四块主显示器',aliases:'四块主显示|四屏|大屏|DU|MDS|OUTBOARD|INBOARD',scope:'可读',
    position:'两座前方各一对横置大屏，从左至右是机长外侧、机长内侧、副驾内侧、副驾外侧。',english:'Count the four display units, then identify the content on each one.',
    note:'有电且完成自检后，逐块辨认飞行、导航和发动机内容。显示格式可变，两块内屏间还有较小的备用仪表。',
    verify:'比较冷舱、供电后和切换显示后的四块画面，分别记亮度与内容。',sources:[boeing,main,device(302,'2.31-62-01.1'),display]},
  {id:'pfd',zone:'displays',label:'PFD',name:'主飞行显示',aliases:'Primary Flight Display|主屏|姿态|速度带|高度带',scope:'可读',
    practice:'点机长外侧显示面读回。受电后为固定教学画面。副驾驶侧不替代机长侧。',
    position:'先看驾驶盘正前方的机长外侧屏，找姿态和两侧刻度带。',english:'Read attitude, airspeed and altitude on the primary flight display.',
    note:'画面和数据有效时，中央看姿态，左右读速度与高度。上方模式栏和当前高度是两处证据。',
    verify:'对照屏幕自检、有效读数和调换显示格式后的主飞行画面。',sources:[{title:'波音 · 737 MAX Flight Deck Displays',url:'https://www.boeing.com/commercial/737max/737-max-update/737-max-software-updates'},display,su4]},
  {id:'fma',zone:'displays',label:'FMA',name:'飞行模式显示栏',aliases:'Flight Mode Annunciator|模式栏|预位|AFDS|自动飞行状态|截获',scope:'可读',
    position:'机长 PFD 上沿，靠近姿态显示的顶部。',english:'Read autothrottle, roll and pitch, then check who is flying.',
    note:'主屏有效时依次读自动油门、横向和纵向，区分正在生效与等待条件的模式。另看 AFDS 的控制状态，指引杆不能证明自动驾驶已接通。',
    verify:'对比只改 MCP 目标窗和模式真正改变后的主屏。核实预位位置、颜色和 AP 状态字样。',sources:[fma,su4,main]},
  {id:'nd',zone:'displays',label:'ND',name:'导航显示',aliases:'Navigation Display|地图|下一航点|航图',scope:'可读',
    position:'沿机长主飞行画面向右找带航迹和航点的地图。',english:'Compare the next waypoint with the active leg on the CDU.',
    note:'屏幕、位置资料和计划有效时，核对地图量程、下一点和 CDU 当前航段。有航线仍需从 FMA 读横向跟随。',
    verify:'对照只翻页、修改未执行和执行后三个画面，检查地图和生效航段。',sources:[display,main,cdu('legs---the-running-flight-plan','LEGS')]},
  {id:'engine',zone:'displays',label:'N1 / N2 / EGT',name:'双发转速、排气温度与燃油流量',aliases:'N1|N2|核心转速|FF|FUEL FLOW|滑油压力|OIL PRESS|MOTORING|发动机指示',scope:'可读',
    position:'两块内侧大屏靠中央的发动机显示区，先分左右，再找次级读数。',english:'Watch N2, fuel flow and exhaust temperature on the same engine.',
    note:'显示有效后，N2 反映核心转速，N1 关联风扇。预转时先看 N2，供油后再看流量、EGT 和持续转速，单个转速不能证明启动成功。',
    verify:'分侧记录启动请求和供油前后的趋势，核实 MOTORING 与滑油指示。转速和等待时间待实测。',sources:[panel('b737-mfd-panel','MFD Engine Switch'),start,su2,su3]},
  {id:'start-valve',zone:'displays',label:'START VALVE OPEN',name:'启动活门开启提示',aliases:'启动阀|起动活门',scope:'可读',
    position:'在发动机读数附近按发动机编号寻找提示。',english:'Check the start valve alert alongside core speed.',
    note:'显示有效且该侧活门已打开时，提示用于核实启动气路。是否有持续转动仍要读同侧 N2。',
    verify:'对比 GRD 请求前后与选择器脱开后的提示位置和文字。',sources:[device(516,'2.80-11-01.1'),device(518,'2.80-11-03.1'),start]},
  {id:'display-selector',zone:'displays',label:'PFD / MFD',name:'主飞行与多功能显示选择',aliases:'显示切换|显示格式',scope:'仅辨认',
    position:'主仪表板的显示选择器，留意机长和副驾驶侧。',english:'Identify which display now carries the primary flight data.',
    note:'在有电的显示器上辨认当前格式。改变显示位置时，PFD 内容与所在屏框分开读。',
    verify:'对照标准布局和另一个已给定布局，核实默认机选项及响应。',sources:[main,panel('b737-display-selector-switch','PFD/MFD'),device(302,'2.31-62-01.1')]},
  {id:'disconnect-lights',zone:'displays',label:'A/P / A/T',name:'自动驾驶与自动油门断开指示',aliases:'断开灯|断开警告',scope:'可读',
    position:'机长主板上部的自动飞行状态灯组。',english:'Identify the affected system before acknowledging an alert.',
    note:'灯组受电时分看 A/P 和 A/T 提示，再回主屏确认当前状态。告警确认与控制断开分开核对。',
    verify:'记录本局断开和确认前后灯、声音及主屏状态，核对是否有独立提示。',sources:[main,device(95,'2.22-11-08.1'),panel('b737-autopilot-and-autothrottle-indicators','Disengage Light')]},
  {id:'brightness',zone:'displays',label:'BRT / CONTRAST',name:'显示亮度与对比度',aliases:'亮度旋钮|调光|屏幕黑',scope:'仅辨认',
    position:'在机长主仪表板边缘的调光区找对应屏幕控制。',english:'Check brightness and electrical power separately.',
    note:'显示受电后，再区分画面变暗、对比度变化和断电。背光亮度也需单独核对。',
    verify:'同一供电下逐屏比较日夜调光范围与旋钮联动。',sources:[device(303,'2.31-62-01.2'),lights,su2]},
  {id:'isfd',zone:'displays',label:'ISFD',name:'备用飞行仪表',aliases:'备用姿态|备用表|Integrated Standby Flight Display',scope:'仅辨认',
    position:'左右两块内屏之间，较小的独立表面。',english:'Locate the standby instrument between the inboard displays.',
    note:'备用仪表有电且数据有效后，找姿态与速度、高度。与主屏分开识别。',
    verify:'核实游戏装机、受电和自检画面，不根据邻屏亮灭推断。',sources:[layout('p2','P2'),boeing]},
  {id:'gear',zone:'displays',label:'LANDING GEAR',name:'起落架手柄与指示',aliases:'起落架灯|GEAR LEVER',scope:'仅辨认',
    position:'两块内屏之间、备用仪表下方的手柄和邻近指示。',english:'Read the gear indication separately from the lever.',
    note:'停稳样例中辨认手柄位置与有电时的指示。手柄表达选择，实际构型另读。',
    verify:'对照停机位近景，核实标字和指示位置，不做收放操作。',sources:[layout('p2','P2'),boeing]},

  {id:'mcp',zone:'glareshield',label:'MCP',name:'模式控制面板',aliases:'Mode Control Panel|自动驾驶面板|预选窗',scope:'仅辨认',
    position:'两块 EFIS 控制板之间，沿一排数字窗辨认目标旋钮和模式键。',english:'Read the targets here and the active modes on the PFD.',
    note:'面板有电时可读速度、航向、高度等目标。按键灯和窗口给出不同线索，生效模式回主屏 FMA 查。',
    verify:'只转目标旋钮，再对照选择模式后的灯与主屏。日夜分别看清窗口。',sources:[layout('p7','P7'),windows,device(93,'2.22-11-06.1'),fma]},
  {id:'efis',zone:'glareshield',label:'EFIS',name:'电子飞行仪表控制板',aliases:'地图量程|气压|BARO|RANGE',scope:'仅辨认',
    position:'沿机长遮光板向中部看，共用 MCP 的左邻。',english:'Check the captain’s display when selecting a map range.',
    note:'相关显示有电时，按侧找气压和地图量程控制。改变地图量程只影响看图范围。',
    verify:'记录机长侧与副驾驶侧的显示响应，另核内外圈和按压动作。',sources:[layout('p7','P7'),panel('b737-efis-control-panel','EFIS Control Panel')]},
  {id:'caution',zone:'glareshield',label:'FIRE WARN / MASTER CAUTION',name:'火警与主注意灯',aliases:'告警|主警戒|系统灯',scope:'仅辨认',
    position:'遮光板靠机长一端，EFIS 外侧。',english:'Identify the warning and its associated system.',
    note:'告警系统受电时先分辨警示类别，再看邻近系统灯与对应面板。确认提示不能代表原因已消除。',
    verify:'核对本局已有的灯窗、系统标识和音响，不触发故障。',sources:[panel('b737-fire-warning-and-master-caution-lights','MASTER CAUTION'),layout('p7','P7')]},
  {id:'course',zone:'glareshield',label:'COURSE',name:'所选航道',aliases:'CRS|航道旋钮',scope:'可操作',
    position:'MCP 两端各有一组航道窗与选择旋钮。',english:'Read course and heading from separate windows.',
    note:'面板有电时转动对应侧旋钮，读回航道窗。与导航台和显示配合核对，航向另看 HEADING。',
    verify:'保持航向目标不动，比较航道窗、导航指示和左右侧别。',sources:[windows,mcp('18–25')]},
  {id:'heading',zone:'glareshield',label:'HEADING',name:'航向预选',aliases:'HDG|航向旋钮|航向窗|BANK ANGLE',scope:'可操作',
    position:'MCP 中段，HDG SEL 附近的数字窗和旋钮。',english:'Set a heading and check the selected heading marker.',
    note:'面板受电时转航向旋钮，核对目标窗与航向标记。外圈坡度限制和下方模式键另认。',
    verify:'仅改预选，核对当前航向、目标航向和 FMA 横向栏是否分别变化。',sources:[windows,device(89,'2.22-11-04.1'),mcp('18–25')]},
  {id:'hdg-sel',zone:'glareshield',label:'HDG SEL',name:'航向选择模式',aliases:'航向模式',scope:'可操作',
    position:'HEADING 航向旋钮附近的独立按键。',english:'Confirm heading select in the active roll mode.',
    note:'在有横向引导的样例中，按键后查 FMA 横向栏，确认是否按所选航向引导。自动驾驶接通状态另读。',
    verify:'对照只转旋钮与按模式键后，主屏横向栏和航向目标的差别。',sources:[modes,mcp('18–25'),fma]},
  {id:'altitude',zone:'glareshield',label:'ALTITUDE',name:'高度预选',aliases:'ALT|高度窗|高度旋钮',scope:'可操作',
    position:'MCP 中部偏右，靠近垂直速度窗。',english:'Compare the selected altitude with the actual altitude.',
    note:'面板有电时转动旋钮，先读新目标。再读主屏当前高度和纵向模式，仅凭窗口变化不能判定已爬升。',
    verify:'高度保持时只改目标窗，核对当前保持值、目标和纵向栏。',sources:[mcp('10、14–15'),su2]},
  {id:'alt-hld',zone:'glareshield',label:'ALT HLD',name:'高度保持',aliases:'ALT HOLD|保持高度',scope:'可操作',
    position:'ALTITUDE 区附近的模式键。',english:'Check the held altitude and the active pitch mode.',
    note:'在可保持高度的样例里，选择后看 FMA 纵向栏和实际保持的高度。按钮缩写和模式显示可能不同。',
    verify:'比较预选值与当前高度不一致时的保持结果，另核 ALT HOLD 字样。',sources:[modes,mcp('14–15'),fma]},
  {id:'vs',zone:'glareshield',label:'VERT SPEED / V/S',name:'垂直速度窗、滚轮与模式键',aliases:'V/S|垂直速度|升降率|DN|UP',scope:'可操作',
    position:'高度窗右边找垂直速度窗、滚轮和 V/S 键。',english:'Check the sign and units of the vertical speed target.',
    note:'在垂直速度窗可用时，滚轮改变带方向的目标。核对正负号、目标高度和俯仰栏，实际升降率回主屏读。',
    verify:'对比滚轮和按键的输入，核实当前模式下窗口何时留空。',sources:[device(89,'2.22-11-04.1'),modes,mcp('11–12、16')]},
  {id:'speed',zone:'glareshield',label:'IAS/MACH',name:'速度目标窗',aliases:'速度预选|速度窗|C/O|SPEED|空速|马赫数',scope:'可操作',
    position:'MCP 左部，自动油门预位开关右邻。',english:'Check the target unit before reading the selected speed.',
    note:'目标窗开放时，旋钮调目标，C/O 涉及单位切换。选择 SPEED 后核实推力模式，当前速度另读。',
    verify:'比较窗口开放与留空时的画面，核实单位和自动油门状态。',sources:[windows,mcp('1–8'),fma]},
  {id:'at-arm',zone:'glareshield',label:'A/T ARM',name:'自动油门预位',aliases:'AT|A/T|自动油门|Autothrottle',scope:'可操作',
    position:'MCP 左侧，速度窗旁的拨杆。',english:'Check the autothrottle mode as well as the arm switch.',
    note:'预位表示准备使用自动油门。是否正在调节速度，要核对 FMA 的推力栏和实际速度趋势。',
    verify:'比较仅预位与已调速两种状态，并分别记录 AP 和 A/T。',sources:[switches,mcp('1、6'),fma]},
  {id:'lnav',zone:'glareshield',label:'LNAV',name:'横向导航跟随',aliases:'NAV|航线跟随|横向模式',scope:'可操作',
    position:'MCP 航向区附近，和 VNAV 纵向键分开。',english:'Read the active roll mode, even when the route is visible.',
    note:'有有效航段时请求 LNAV，仍要看截获条件和 FMA 横向栏。预位等待时，实际引导可能仍是 HDG SEL。',
    verify:'对照等待和生效时的模式与地图。SU4 修过跟随问题，不把旧版绕行操作当条件。',sources:[modes,su4,fma]},
  {id:'vnav',zone:'glareshield',label:'VNAV',name:'垂直导航',aliases:'纵向导航|垂直模式',scope:'仅辨认',
    position:'MCP 中部速度、航向两组之间。',english:'Read the pitch mode independently of lateral navigation.',
    note:'有垂直计划与引导条件时，查 FMA 纵向栏。LNAV 生效不能证明 VNAV 也在引导。',
    verify:'保留同一横向航段，核实纵向预位和生效时的显示。',sources:[modes,mcp('9'),fma]},
  {id:'lvl-chg',zone:'glareshield',label:'LVL CHG',name:'高度层改变',aliases:'高度层变化|Level Change',scope:'仅辨认',
    position:'速度窗与航向区之间，靠近 VNAV。',english:'Identify the pitch target and check the speed window.',
    note:'在改变高度的样例中，留意用速度作为俯仰依据的模式。要读提示所在的列，区分速度目标和垂直速度目标。',
    verify:'对照同一目标高度下的 LVL CHG 和 V/S，核对单位与主屏列名。',sources:[modes,mcp('13'),fma]},
  {id:'app',zone:'glareshield',label:'APP',name:'进近模式',aliases:'进近预位|G/S|航向道|下滑道',scope:'仅辨认',
    position:'MCP 导航模式按键组。',english:'Check localizer and glide slope indications separately.',
    note:'有导航信号时，分别读横向、纵向的预位与截获。APP 按钮灯无法独自证明两者都已截获。',
    verify:'只比较给定的信号和主屏栏位，复杂进近与双通道另核。',sources:[modes,mcp('26'),fma]},
  {id:'fd',zone:'glareshield',label:'F/D',name:'飞行指引',aliases:'Flight Director|指引杆',scope:'可操作',
    position:'MCP 两端，先找机长侧的拨杆。',english:'Flight director commands can appear with the autopilot off.',
    note:'有有效引导时，选择相应侧指引并看 PFD 指引杆。是否已由自动驾驶操纵还要单独读控制状态。',
    verify:'比较只开指引和自动驾驶接通的画面，核实两侧指引与状态字样。',sources:[device(99,'2.22-11-12.1'),switches,fma]},
  {id:'cmd',zone:'glareshield',label:'CMD A / B',name:'自动驾驶接通',aliases:'AP|A/P|CMD B|A/P ENGAGE|Autopilot|自动驾驶仪',scope:'可操作',
    position:'MCP 右侧 A/P ENGAGE 区，两列分别对应通道 A 和 B。',english:'Confirm the autopilot status after selecting a command channel.',
    note:'在符合接通条件的样例中选择指令通道，读回主屏 AP 控制状态。不能只凭指引杆或两个按钮的外形认定接通。',
    verify:'对照请求成功和前提缺失时的状态与灯，核实实际文字。',sources:[switches,mcp('27–28'),fma]},
  {id:'cws',zone:'glareshield',label:'CWS A / B',name:'驾驶盘操纵引导模式',aliases:'CWS B|Control Wheel Steering',scope:'仅辨认',
    position:'A/P ENGAGE 区，按通道与 CMD 成组。',english:'Distinguish control wheel steering from command mode.',
    note:'有自动飞行状态显示时，区分 CWS 与 CMD 控制方式。不能把驾驶盘断开按钮当作选择此模式的按键。',
    verify:'核实本机型启用范围和显示位置，不据通用说明推定可用。',sources:[switches,mcp('28')]},
  {id:'disengage',zone:'glareshield',label:'DISENGAGE',name:'自动驾驶断开杆',aliases:'AP DISC|AP 断开|断开横杆',scope:'可操作',
    position:'MCP 右下方，自动驾驶通道键下的横杆。',english:'Check autopilot status after moving the disengage bar.',
    note:'自动驾驶已接通时，横杆可用于退出。再看 AP 状态、A/T 模式和指引杆，分别核对余下控制。',
    verify:'区别驾驶盘按钮和横杆，核实断开、告警确认与再接通条件。',sources:[device(92,'2.22-11-05.3'),mcp('29')]},

  {id:'cdu',zone:'pedestal',label:'CDU',name:'控制显示组件',aliases:'FMC|FMCS|Control Display Unit|Flight Management Computer|飞行管理计算机|输入终端',scope:'可操作',
    position:'前电子台左右各一台，推力手柄前方带键盘的小屏。',english:'Use the CDU to inspect the active plan in the FMC.',
    note:'终端受电后先认页名和行键。CDU 负责输入与查看，FMC 处理数据。屏幕亮起还要核对有效计划。',
    verify:'分别对照两侧终端。通用图有其他终端标法，按默认机画面和微软更新核对 CDU。',sources:[device(395,'2.34-61-01.3'),device(393,'2.34-61-01.1'),su1,preflight]},
  {id:'ident',zone:'pedestal',label:'IDENT',name:'CDU 识别页',aliases:'机型识别|导航周期|导航数据|CDU IDENT',scope:'可读',
    position:'CDU 屏幕上方找 IDENT 页名。',english:'Read the aircraft identity and navigation data dates.',
    note:'终端可用后，核对机型和导航资料。资料周期不能当作游戏构建或机型包版本，应答机也有同名键。',
    verify:'对照本局起点、日期和导航资料，另在游戏库查机型包。',sources:[cdu('ident---identification','IDENT'),su1,preflight]},
  {id:'pos-init',zone:'pedestal',label:'POS INIT',name:'位置初始化页',aliases:'初始位置|当前位置',scope:'仅辨认',
    position:'CDU 位置准备页面，留意上沿的页名和页码。',english:'Check whether a position has already been supplied.',
    note:'终端有电后，区分参考位置和已接受的位置资料。再核对 IRS 的准备状态和地图。',
    verify:'分别从机位和已运转起点查哪些字段由游戏预填。',sources:[cdu('pos-init---position-initialisation','POS INIT'),preflight]},
  {id:'rte',zone:'pedestal',label:'RTE',name:'航路页',aliases:'路线|航线|ROUTE',scope:'可操作',
    position:'CDU 屏幕下方的页面键组。',english:'Check the route identity before looking at individual legs.',
    note:'航路资料可用时，按 RTE 看航路概况和当前页名。录入或收到资料后仍要核对哪份计划有效。',
    verify:'比较仅收到内容和有效计划。SU3 有上行变更，手动核对无需外部账号。',sources:[cdu('rte---route','RTE'),su3,preflight]},
  {id:'legs',zone:'pedestal',label:'LEGS',name:'航段页',aliases:'航段顺序|下一点|PREV PAGE|NEXT PAGE|翻页',scope:'可操作',
    position:'CDU 页面键组，屏幕内按行读航点。',english:'Compare the active leg, the next fix and the map.',
    note:'有计划时按 LEGS 核对当前航段与后续点。PREV PAGE 和 NEXT PAGE 用于翻页，回到有效页核对 ND。',
    verify:'只翻页，确认当前航段未被改写，再比较已执行修改后的顺序。',sources:[cdu('legs---the-running-flight-plan','LEGS'),preflight]},
  {id:'scratchpad',zone:'pedestal',label:'SCRATCHPAD',name:'CDU 暂存行',aliases:'输入区|输入行|CLR|DEL|清除',scope:'可操作',
    position:'CDU 屏幕底部的一行，字母和数字键在下方。',english:'Correct a typing error before sending the entry to a line.',
    note:'在允许输入的页面，用键盘暂存字符，送入前可用 CLR 纠错。DEL 对应删除意图，撤回整次修改另查 ERASE。',
    verify:'对照打错一个字符、清除和送入三种画面，核实有效计划有没有改变。',sources:[unit,preflight]},
  {id:'lsk',zone:'pedestal',label:'LSK',name:'行选择键',aliases:'Line Select Key|行键|左行键|右行键',scope:'可操作',
    position:'沿 CDU 屏幕两边找与字段平齐的按键。',english:'Match the line key to the adjacent field or prompt.',
    note:'有可编辑字段时，核对暂存行并选定目标行。也可能是在调用旁边的页内指令，要看字段和页名的反馈。',
    verify:'对照正确行与相邻行的提示，不预设所有页面都在同一行接受输入。',sources:[unit,preflight]},
  {id:'exec',zone:'pedestal',label:'EXEC',name:'执行待定航线修改',aliases:'ACT|MOD|执行键|确认修改|生效',scope:'可操作',
    position:'CDU 页面键组中的独立执行键，留意旁边的提示灯。',english:'Check the modified leg, execute it, then verify the active route.',
    note:'以修改已有活动航线为例，MOD 时先核对待改航段，确认后按 EXEC，再看 ACT、有效航段和 ND。暂存字符不会自动执行。',
    verify:'对比待执行、执行和撤回的页面。SU2 修过非活动航路的执行问题，不推广到所有输入。',sources:[edit,su2,preflight]},
  {id:'erase',zone:'pedestal',label:'ERASE',name:'撤回待定修改',aliases:'取消修改|撤销|恢复航线',scope:'可操作',
    position:'看 CDU 修改页中的提示与相邻行选择键，面板上没有专设的 ERASE 实体键。',english:'Cancel the pending change and check that the original leg remains active.',
    note:'已有活动航线且修改页提供 ERASE 时，选择对应行键。再看 ACT、原航点顺序与 ND。清空暂存行不能代替撤回。',
    verify:'在同一原计划比较撤回和执行，核实页名、行号及 EXEC 灯。',sources:[edit,preflight]},
  {id:'perf',zone:'pedestal',label:'PERF INIT / N1 LIMIT / TAKEOFF REF',name:'性能、推力限制与起飞资料页',aliases:'N1|起飞数据|性能初始化',scope:'仅辨认',
    position:'前电子台 CDU 的不同资料页，核对各自页名。',english:'Identify which page owns each performance entry.',
    note:'终端可用时，分别辨认性能资料、推力限制和起飞参考。外部规划内容是否已进入有效页面要逐项查。',
    verify:'比较冷舱与预置起点，记录已有字段，不按实机数值打分。',sources:[cdu('perf-init---performance-initialisation','PERF INIT'),cdu('n1-limit---thrust-limit','N1 LIMIT'),cdu('takeoff-ref---takeoff-reference','TAKEOFF REF')]},
  {id:'mfd',zone:'pedestal',label:'MFD',name:'多功能显示控制',aliases:'ENG|SYS|ENG TFR|显示选择',scope:'仅辨认',
    position:'前电子台两部 CDU 之间，找 ENG、SYS 和 ENG TFR。',english:'Locate the display controls, then check the inboard screens.',
    note:'主显示有电时，从控制区回看内屏内容。调出发动机读数不会改变发动机状态。',
    verify:'核实各键对应的画面、显示侧别及默认格式。',sources:[front,panel('b737-mfd-panel','ENG / SYS / ENG TFR')]},
  {id:'autobrake',zone:'pedestal',label:'AUTO BRAKE',name:'自动刹车选择',aliases:'自动制动|制动压力|AUTO BRAKE DISARM',scope:'仅辨认',
    position:'前电子台两部 CDU 之间，另找附近的制动压力表。',english:'Keep the selected autobrake setting separate from brake pressure.',
    note:'指示有电时，分看选择档与解除提示。液压制动压力另读，驻车刹车也另有手柄。',
    verify:'对照初始档位、压力和供电，保留本局预设。',sources:[front,panel('b737-antiskid-autobrake-switch-lights','AUTO BRAKE'),panel('b737-hydraulic-brake-pressure-indicator','Brake Pressure')]},
  {id:'start-levers',zone:'pedestal',label:'ENGINE START LEVERS',name:'左右发动机启动手柄',aliases:'ENG START|IDLE|CUTOFF|关车|关断|起动手柄|燃油手柄',scope:'可操作',
    position:'双推力手柄后下方的两根小手柄，左 1 右 2。',english:'Match the start lever to fuel flow, EGT and N2 on the same side.',
    note:'在已具备供油条件的样例中，核对同侧 IDLE 和流量、EGT、N2。停机时看 CUTOFF 与流量、转速回落。留有外电时主屏仍可亮。',
    verify:'对照两侧编号和同侧读数，分别核实提拉、锁止和停机时的留电状态。',sources:[stand('Engine Start Levers'),start,phase('16 Shutdown'),phase('17 Secure')]},
  {id:'thrust',zone:'pedestal',label:'THRUST LEVERS',name:'推力手柄和反推件',aliases:'油门|反推手柄|推力杆|TO/GA',scope:'仅辨认',
    position:'两座中间成对的宽手柄，上层另有反推件。',english:'Identify each thrust lever and its corresponding engine.',
    note:'发动机有响应时对照杆位和同侧 N1。小型启动手柄在后下方，自动油门断开钮在侧面。',
    verify:'核实杆位和硬件轴的映射，区分相邻可点击部件。',sources:[stand('Forward / Reverse Thrust Levers'),layout('cs','Control Stand')]},
  {id:'at-disc',zone:'pedestal',label:'A/T DISENGAGE',name:'自动油门断开钮',aliases:'A/T 断开|AT DISC|自动油门断开|A/T DISC',scope:'可操作',
    position:'推力手柄侧面，和驾驶盘上的 AP 断开钮分开。',english:'Check autothrottle status separately from autopilot status.',
    note:'自动油门工作时按断开钮，核实 A/T 模式和断开指示。还要分别读自动驾驶与指引状态。',
    verify:'对照断开前后和告警确认后的提示，核实鼠标命中及二次按压作用。',sources:[stand('Autothrottle Disengage Switches'),device(95,'2.22-11-08.1')]},
  {id:'trim',zone:'pedestal',label:'STAB TRIM',name:'安定面配平轮',aliases:'配平刻度|STABILIZER TRIM|配平盘',scope:'仅辨认',
    position:'推力座两外侧的大轮及旁边刻度。',english:'Compare wheel movement with the stabilizer trim indication.',
    note:'观察机械轮和对应刻度。电动配平还涉及供电与绑定，滚轮输入幅度不能直接当作配平量。',
    verify:'对照配平输入、轮转动和刻度，核对 SU3 前后的灵敏度变化。',sources:[stand('Stabilizer Trim Wheel'),su3]},
  {id:'speed-brake',zone:'pedestal',label:'SPEED BRAKE',name:'减速板手柄',aliases:'扰流板|减速板杆',scope:'仅辨认',
    position:'推力手柄左侧，靠近左配平轮。',english:'Locate the speed brake lever on the left of the thrust levers.',
    note:'辨认机械杆位，指示受电时回主板核对相应灯光。杆位、预位与实际展开要分开。',
    verify:'对照本局起点的杆位、指示和设备映射，不按外观推断展开。',sources:[layout('cs','Control Stand'),main]},
  {id:'flaps',zone:'pedestal',label:'FLAPS',name:'襟翼手柄',aliases:'FLAP LEVER|襟翼位置',scope:'仅辨认',
    position:'推力手柄右侧，沿导槽辨认档位。',english:'Compare the selected flap position with the actual indication.',
    note:'手柄位置代表目标。驱动与指示可用时，另看实际襟翼位置和两侧读数。',
    verify:'核对有无驱动条件时的指示，记录档位和提拉方式。',sources:[panel('b737-flap-lever-and-position-indicator','FLAP Lever'),layout('cs','Control Stand')]},
  {id:'parking-brake',zone:'pedestal',label:'PARKING BRAKE',name:'驻车刹车',aliases:'驻车制动|停车刹车|停机刹车|PARK BRAKE',scope:'可操作',
    position:'推力座左侧靠近配平轮的小手柄及旁灯。',english:'Check the parking brake lever and light before and after power changes.',
    note:'固定停机位对照制动输入、手柄位置和有电时的灯。断电后灯灭无法证明驻车制动已解除。',
    verify:'比较留电短停和结束使用时的手柄与灯，核实脚蹬和按键联动。',sources:[stand('PARKING BRAKE Lever'),phase('16 Shutdown'),phase('17 Secure')]},
  {id:'rtp',zone:'pedestal',label:'RTP',name:'无线电调谐面板',aliases:'VHF|COM|调频|换频|ACTIVE|STANDBY|Radio Tuning Panel',scope:'可操作',
    position:'沿推力座向后，找无线电区两只频率窗和中间的换频键。',english:'Select the radio, tune standby and verify the active frequency.',
    note:'面板受电时先选收发机，旋钮调待用，换频后重读现用窗和台号。要听到声音还得查 ACP。',
    verify:'对比待用与已换频的两窗，核对游戏提示、步进和左右面板联动。',sources:[panel('b737-radio-tuning-panel','Frequency Selector / Transfer'),device(113,'2.23-12-02.1'),su2,aft]},
  {id:'acp',zone:'pedestal',label:'ACP',name:'音频控制面板',aliases:'MIC|音量|监听|SPKR|PTT|VHF|发射|Audio Control Panel',scope:'可操作',
    position:'后电子台无线电区，上排发射选择，下排接收音量控制。',english:'Check the transmit selection and the receiver volume independently.',
    note:'电台有电时，分别选择发射台和监听台，再查接收、音量与扬声器。调对频率仍可能听不到声音。',
    verify:'保持现用频率不变，比较选中和未选中接收时的灯与声音。',sources:[panel('b737-audio-control-panel','MIC SELECTOR / Receiver'),device(138,'2.23-51-02.1'),aft]},
  {id:'nav',zone:'pedestal',label:'NAV',name:'导航电台',aliases:'导航调谐|ILS|VOR|ACT|STBY',scope:'可读',
    position:'后电子台导航面板，分别找 ACT 与 STBY。',english:'Check the active navigation frequency and station identity.',
    note:'接收机有电且有信号时，读频率与台站。通话台 VHF、遮光板航道窗和 LNAV 均另有用途。',
    verify:'比较待用与现用，核对导航台信号、面板布局及移交方式。',sources:[panel('b737-navigation-control-panel','ACT / STBY'),aft]},
  {id:'xpdr',zone:'pedestal',label:'ATC / TCAS',name:'应答机与识别键',aliases:'XPDR|XPNDR|SQUAWK|IDENT|应答码|代码|STBY|ATC',scope:'可操作',
    position:'后电子台中部的代码窗、数字键和方式选择器。',english:'Read the code, selected transponder and operating mode separately.',
    note:'有电后核对代码与工作方式。仅数字正确不能证明已发送。此处 IDENT 用于应答机识别，和 CDU 资料页分开。',
    verify:'通用图与游戏的输入件有差异。核实默认机数字键、修正方法和方式指示。',sources:[device(388,'2.34-53-01.1'),su2,aft,phase('07 Prior to Push')]},
  {id:'panel',zone:'pedestal',label:'PANEL / FLOOD',name:'面板背光与泛光',aliases:'照明|灯光|泛光灯',scope:'仅辨认',
    position:'后电子台靠后找照明控制，机长主板另有调光区。',english:'Compare label backlighting and illumination of the surrounding panel.',
    note:'照明有电时分看铭牌背光与周围泛光。电台频率窗的工作状态要另行核对。',
    verify:'固定供电，比较日夜旋钮、文字和电台显示，注意 SU2 的关联修订。',sources:[lights,aft,su2]},

  {id:'wheel',zone:'wheel',label:'CONTROL WHEEL',name:'驾驶盘与操纵柱',aliases:'驾驶杆|操纵盘|YOKE|CONTROL COLUMN',scope:'仅辨认',
    position:'机长主屏下方，两边握把连接中央盘体和下方立柱。',english:'Distinguish wheel rotation from fore-and-aft column movement.',
    note:'辨认转盘和前后推拉两个方向。盘体移动和握把按钮是不同输入，控制面响应还需另核驱动条件。',
    verify:'对照外设轴、盘体和柱体的响应，核实能否隐藏驾驶盘观察仪表。',sources:[trim,boeing]},
  {id:'ap-disc',zone:'wheel',label:'A/P DISENGAGE',name:'自动驾驶断开钮',aliases:'AP DISC|A/P DISC|AP 断开|驾驶盘断开|自动驾驶断开',scope:'可操作',
    position:'机长驾驶盘握把上的按钮，另有一根断开杆在 MCP 下沿。',english:'Check that the autopilot is off, then read flight director and autothrottle status.',
    note:'在 AP 已接通的样例里，按按钮退出后查主屏控制状态和断开提示。指引和自动油门各自读回。',
    verify:'对照退出前后和告警确认后的状态，核实是否要再次按压。不要拖动盘体。',sources:[device(97,'2.22-11-10.1'),device(95,'2.22-11-08.1'),panel('b737-autopilot-and-autothrottle-indicators','A/P Disengage Light')]},
  {id:'electric-trim',zone:'wheel',label:'STABILIZER TRIM',name:'驾驶盘电动配平开关',aliases:'拇指开关|配平钮|STAB TRIM',scope:'仅辨认',
    position:'沿驾驶盘握把寻找拇指操作的配平开关。',english:'Find the trim switches, then look for the trim indicator on the stand.',
    note:'电动配平需要供电与可用的驱动。握把提供输入，实际位置看中央台配平刻度，与 AP 断开钮分开。',
    verify:'核实本机按键、硬件绑定与配平显示的对应关系，资料仅佐证部件名称。',sources:[
      {title:'FAA AD 2020-24-02 · PDF 25 · 印刷 25',url:'https://www.faa.gov/sites/faa.gov/files/2022-08/737_AD_2019-NM-035fr.pdf#page=25'},stand('Stabilizer Trim Indicator')]},
  {id:'ptt',zone:'wheel',label:'PTT',name:'按住发话',aliases:'Push to Talk|发话开关|通话键',scope:'仅辨认',
    position:'沿驾驶盘握把找通话控制，音频板另有发话位置。',english:'Identify the push-to-talk switch and the selected microphone.',
    note:'通信设备有电时，先查 ACP 发射选择，再看按住与松开时的发话提示。只开监听不能说明已选择发射台。',
    verify:'核实游戏发话绑定与辅助代操，网页查词不使用麦克风。',sources:[device(141,'2.23-51-04.1'),panel('b737-audio-control-panel','Push-to-Talk')]},
  {id:'pedals',zone:'wheel',label:'RUDDER PEDALS',name:'方向舵脚蹬',aliases:'踏板|脚舱|制动踏板',scope:'仅辨认',
    position:'顺操纵柱向下，在脚舱左右各找一只踏板。',english:'Locate both pedals below the control column.',
    note:'先认左右机械位置，区分方向舵和制动输入。设备轴是否绑定和系统是否响应还要分查。',
    verify:'核实脚蹬行程、游戏辅助与左右轴，避免用驻车手柄代替脚蹬反馈。',sources:[trim]},

  {id:'map-light',zone:'side',label:'MAP / CHART',name:'侧壁阅读灯',aliases:'地图灯|图表灯|阅读照明|侧壁照明',scope:'仅辨认',
    position:'沿机长侧窗框向下找侧壁照明控制。',english:'Identify the local light by the area it illuminates.',
    note:'照明有电后，观察侧壁灯照亮的区域。主仪表亮度和中央台泛光有各自的控制。',
    verify:'比较本局左右侧壁的控制位置、开关标记及日夜受光范围。',sources:[lights]},
  {id:'tiller',zone:'side',label:'TILLER',name:'前轮转向手轮',aliases:'转弯手轮|前轮转弯|Nose Wheel Steering',scope:'未证实',
    position:'在机长左手外侧、窗下侧台查找，先和正前方驾驶盘区分。',english:'Look for the steering handwheel at the captain’s side.',
    note:'仅为位置核查线索。主板转向开关与侧台手轮是两类部件，操纵映射和驱动条件待核。',
    verify:'在同一默认客运机对照左侧近景、提示和地面转向轴，核实是否可用。',sources:[device(329,'2.32-51-01.1'),layout('p2','P2 · Nose Wheel Steering Switch')]},
  {id:'tablet',zone:'side',label:'EFB',name:'机载平板与支架',aliases:'机载平板|电子飞行包|Electronic Flight Bag',scope:'未证实',
    position:'从左侧窗框附近检查是否有独立安装的平板和支架。',english:'Check for an installed tablet separately from the simulator EFB.',
    note:'装机位置、供电和页面尚未证实。游戏 EFB、CDU 和网页伴学各有独立入口。',
    verify:'先关闭游戏界面叠层，再记录窗边实物与可点击提示。公开布局只作参照。',sources:[boeing,phase('04 Cockpit Preparation')]},
  {id:'checklists',zone:'side',label:'CHECKLISTS',name:'游戏 EFB 检查单',aliases:'游戏平板|游戏 EFB|检查表|Aircraft|机内检查单',scope:'未证实',
    position:'在游戏 EFB 里找，归到侧板便于和窗边设备对照。座舱里没有对应的实体键。',english:'Open the Aircraft application in the simulator EFB.',
    note:'MSFS 2024 的原生检查单入口在游戏 EFB 的 Aircraft 应用，不能据此判断飞机受电。第三方分段只供查漏。',
    verify:'记录本机包、起点、检查单辅助和交互模式。核对原段名、高亮与操作后的实际指示。',sources:[
      {title:'微软 MSFS 2024 SDK · Checklists',url:'https://docs.flightsimulator.com/msfs2024/retail/content-configuration/modular-simobjects/aircraft/checklists/checklists/'},powerUp]}
]

function normalize(text:string) {
  return text.normalize('NFKC').toUpperCase().replace(/[\s/·&.-]/g,'')
}

export function findControls(query:string,zone?:Zone) {
  const term=normalize(query)
  const short=/^[A-Z][A-Z0-9]$/.test(term)
  const exact:Control[]=[], partial:Control[]=[]
  for (const item of controls) {
    if (zone && item.zone!==zone) continue
    const keys=[item.label,item.name,zones[item.zone].name,...(item.aliases?.split('|') ?? [])].map(normalize)
    if (keys.includes(term)) exact.push(item)
    else if (!short && keys.some(key=>key.includes(term))) partial.push(item)
  }
  return [...exact,...partial]
}
