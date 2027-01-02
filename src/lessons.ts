import { assess, capture, questions, type Answers, type Checks, type Topic } from './assessment'
import { atSetting } from './catalog'
import type { Lesson } from './courses'
import { eisBack } from './eisGround'
import { details, devices, explain, resolveDevice, type Device } from './guide'
import { greenOil, lowVoltage, readings, readyPrime, supplied, throttleOpen, type Control, type Panel } from './panel'

export { lessonTitles, type Lesson } from './courses'
export type Goal = {
  id:string
  title:string
  why:string
  hints:[string,string,string]
  target?:Device
  kind:'find'|'home'|'confirm'|'operate'|'answer'|'done'
  topic?:Topic
  feedback?:string
}

const summaries:Record<Lesson,string> = {
  1:'主屏在眼前，黑红手柄在下沿，选油器在两座之间。',
  2:'机械位置已核对。黑屏只说明读数不可用。',
  3:'主屏已经可读，RPM 仍为零。下一课再让发动机转起来。',
  4:'松手后转速仍能维持。接下来要核对润滑、供电和双屏。',
  5:'三组读数都支持你的判断。可以从新冷舱开始无提示复练。'
}

function recognition(id:string,target:Device,title:string,why:string,...hints:Goal['hints']) {
  return {id:'1-'+id,kind:'find' as const,target,title,why,hints}
}

export const recognitionGoals = [
  recognition('pfd',devices[4],'点选主飞行显示器','先用主屏认准左座正前方。',
    '两块大屏里，主屏主要显示飞行姿态、速度和高度。','看左座驾驶盘的上方。','点左侧大屏 PFD 的屏幕中央。'),
  recognition('attitude',devices[7],'找到备用姿态仪','用三只圆表认出仪表板的中线。',
    '姿态仪用蓝天与棕色地面的分界表示倾斜。','看两块大屏之间偏下的三只圆表。','点中间蓝棕相间的 ATTITUDE 圆表。'),
  recognition('throttle',explain('Throttle')!,'找到黑色油门','油门控制发动机输出，运转后能从转速看到变化。',
    '找成对的大手柄，先认控制功率的那只。','看备用圆表下方。','点左边的黑色 THROTTLE 大手柄。'),
  recognition('mixture',explain('Mixture')!,'找到红色混合比手柄','这只手柄能增减供油，拉到底会切断供油。',
    '它和黑色油门并排，颜色不同。','看黑色油门右边。','点红色 MIXTURE 大手柄，避开小红钮。'),
  recognition('selector',explain('FuelSelector')!,'俯身找选油器','选油器决定从哪个油箱取油。',
    '找能在三个位置之间转动的白色手柄。','沿着中央台往下看，直到两座之间。','点地板上带 LEFT、BOTH、RIGHT 标记的白柄。')
] as const

export function matches(goal:Goal,device:Device):boolean {
  return goal.kind==='find' && goal.target?.no===device.no && goal.target.mark===device.mark
}

export function goalFor(lesson:Lesson,p:Panel,checks:Checks,marks:string[],answers:Answers):Goal {
  const c = p.controls, r = readings(p)
  const pending = (id:string) => !marks.includes(lesson+'-'+id)
  const meter = (row:number) => resolveDevice(details.find(d=>d.readout===row)!,p)
  function step(id:string,kind:Goal['kind'],target:Device|Control|number|undefined,
    title:string,why:string,...hints:Goal['hints']):Goal {
    const device = typeof target==='number' ? meter(target) : typeof target==='string' ? explain(target) : target
    return {id:lesson+'-'+id,kind,target:device,title,why,hints}
  }
  const done = () => step('done','done',undefined,'本课完成',summaries[lesson],'','','')

  if (lesson===1) {
    const goal=recognitionGoals.find(g=>!marks.includes(g.id))
    if (goal) return goal
    if (pending('home')) return step('home','home',undefined,'回到左座正前方','从地板回到主屏，记住三个高度之间的关系。',
      '回正只会调整视角。','看座舱的视角工具。','使用「回正」，让主屏回到正前方。')
    return done()
  }

  const live = p.engine==='firing' || p.engine==='running'
  const cutoff = atSetting('Mixture',c.Mixture,0)
  const ready = checks.startReady && checks.primed
  const needFlow = lesson===4 && pending('flow')
  const needFuel = lesson>=4 && p.engine==='firing' && c.Key && c.FuelShutoff && !supplied(c)
  const fuelOff = () => step('cut','operate','Mixture','把混合比拉到切断位',
    live ? '这次点火缺少准备，先停机再补齐检查并重新预注。' : '红杆拉到底，先停止持续供油。',
    '混合比管供油，黑色油门管功率。','看仪表板下沿的黑红手柄。','向下拖红色 MIXTURE 到底，读数为 0%。')
  const holdWhy = '看到「已点火」或 RPM 跃升就松开钥匙，立即推入红杆供油。'
  if (c.Key===4) {
    if (live) return step('release','operate','Key','已点火，立即松开钥匙',
      needFuel ? '松手后马上推红杆，预注的油只够短暂点火。' :
        supplied(c) ? '发动机已有持续供油，松手让起动机退出。' : '先让起动机退出，再检查点火准备。',
      '点火后不再需要起动机带转。','看左座下方的钥匙。','松手让 START 弹回 BOTH。')
    if (lesson<4 || needFlow || !c.ParkBrake || c.FuelSelector!==0 || !c.FuelShutoff || !c.Bat || !c.Alt || !c.Beacon ||
      c.Bus1 || c.Bus2 || c.FuelPump || !throttleOpen(c) || !cutoff || p.prime<readyPrime)
      return step('abort','operate','Key','先松开钥匙',needFlow ? '还没核对预注时的 FFLOW。松手停稳后再看流量。' : '准备还没完成。先停止带转，再补齐缺项。',
        '仅靠起动机带转无法维持运转。','看左座仪表板左下方。','松开 START，让钥匙回到 BOTH。')
    return step('hold','operate','Key','按住钥匙，点火就松手',holdWhy,
      '起动机先带转。打开声音后也能听到点火时的变化。','看左座下方的钥匙，记住黑油门右侧的红杆。','保持 START，转速明显跃升就松手，立即向上拖红杆。')
  }
  if (needFuel)
    return step('feed','operate','Mixture','立即推入红杆供油','发动机已经点火，预注的油很快会用完。',
      '要持续运转就要接上供油。','看仪表板下沿的黑红手柄。','立即向上拖红色 MIXTURE，推入供油。')
  if (live && (lesson<4 || (!ready && r.steady)) && !cutoff)
    return lesson>=4 ? fuelOff() : step('stop','operate','Mixture','先停止发动机','本课要观察发动机停转时的座舱。',
      '切断混合比会停止供油。','看仪表板下沿的红色大手柄。','向下拖 MIXTURE 到底，等转速回落。')
  if (p.engine==='cranking' || p.engine==='coasting' || (live && (!c.Key || !supplied(c))))
    return step('coast','operate',r.rpm===null ? 'Key' : 170,'等转速回落',
      '点火或供油中断后，发动机还会转几圈。停稳后再检查预注。',
      '转速回落说明运转没有维持。','看发动机仪表区上方的 RPM，横线表示没有示值。','保持钥匙松开，等转速回零。')

  if (lesson!==3) {
    if (!c.ParkBrake) return step('brake','operate','ParkBrake','锁定停车刹车','先让飞机保持在停机位。',
      '停车刹车能在松开脚刹后保持制动。','看左座驾驶盘下方，脚蹬上方。','单击 PARK BRAKE，或向下拖到手柄拉出并锁定。')
    if (c.FuelSelector!==0 || (lesson===2 && pending('both')))
      return step('both',c.FuelSelector===0 ? 'confirm' : 'operate','FuelSelector','核对选油器在 BOTH','BOTH 表示从两侧油箱取油。',
        '选油器只决定油箱来源。','俯身看两座之间的地板。',c.FuelSelector===0 ? '白柄已对准 BOTH，核对即可。' : '左右拖动白色 FUEL SELECTOR 到中间的 BOTH。')
    if (!c.FuelShutoff || (lesson===2 && pending('valve')))
      return step('valve',c.FuelShutoff ? 'confirm' : 'operate','FuelShutoff','核对燃油切断阀打开','即使选了油箱，关闭切断阀也会挡住供油。',
        '小红钮管整条燃油通路。','看中央台下部，白色选油器上方。',c.FuelShutoff ? 'FUEL SHUTOFF 已推入，核对为打开。' : '推入红色 FUEL SHUTOFF，打开油路。')
    if (lesson===2) {
      if (!cutoff) return fuelOff()
      if (pending('cutoff')) return step('cutoff','confirm','Mixture','核对混合比已切断','红色大手柄拉到底，通路打开也不会持续供油。',
        '切断位可以直接从手柄位置辨认。','看黑色油门右边。','核对 MIXTURE 完全拉出，开度为 0%。')
    }
    const wide = lesson===2 && c.Throttle>.25
    if (wide || (!live && !throttleOpen(c)) || (live && r.steady && c.Alt && !r.charging))
      return step('throttle','operate','Throttle',wide ? '收小油门，留一点开度' : '把油门略微推开',
        live ? '转速过低，发电机还没开始充电。' : '网页里启动需要一点油门，留出小开度即可。',
        '推入黑杆会增加功率，拉出会减小功率。','看仪表板下沿，红色混合比左边。',(wide ? '向下' : '向上')+'拖黑色 THROTTLE，练习时留约一成开度。')
  }

  if (lesson<4 && c.Key!==0) return step('key-off','operate','Key','把钥匙退回 OFF','先把点火开关复位，再观察供电。',
    '接通电源不需要转动钥匙。','看左座开关排下方。','按住 Shift 逐次单击钥匙，直到 OFF。')
  if ((lesson<4 || !live) && (c.Bus1 || c.Bus2)) {
    const bus = c.Bus1 ? 'Bus1' : 'Bus2'
    return step('off-'+bus,'operate',bus,'关闭航电 BUS '+(c.Bus1 ? 1 : 2),'把航电留到启动后再接通，先观察主屏。',
      '两路航电开关各自供电。','看主屏下方白色双联开关。',c.Bus1 ? '关闭左半片 BUS 1。' : '关闭右半片 BUS 2。')
  }
  if ((lesson<4 || live) && c.FuelPump) return step('pump-off','operate','FuelPump','关掉电动燃油泵',
    live ? '发动机已持续供油，结束电泵辅助。' : '把电泵留到预注时再用。',
    '电泵只辅助供油。','看左座开关排下排的白色拨杆。','把 FUEL PUMP 拨到 OFF。')
  if (lesson===2) {
    if (pending('buses')) return step('buses','confirm',devices[3],'核对两路航电都已关闭','白色双联开关能分别控制两路航电。',
      '断电时也能检查机械位置。','看主屏下方，红色主开关旁。','核对 AVIONICS 的 BUS 1、BUS 2 都在 OFF。')
    if (c.Standby) return step('standby-off','operate','Standby','断开备用电源','备用电池也能单独给主屏供电。',
      '观察黑屏前先断开两种电源。','看主屏下方的备用电池开关。',r.testLamp ? '松开 TEST，开关会回到 OFF。' : '把 STBY BATT 拨回 OFF。')
    if (c.Bat) return step('master-off','operate','Bat','断开主电源','回到冷舱，看看不通电还能读出什么。',
      '断开电池时发电机开关会联动。','看主屏下方红色 MASTER。','关闭右半片 BAT，核对 ALT 也已断开。')
    if (pending('dark')) return step('dark','confirm',devices[4],'看一眼断电的主屏','黑屏表示读数不可用，不能把转速或油压读成零。',
      '机械位置可以直接看，电子读数需要供电。','看左座正前方的大屏。','核对 PFD 没有显示数字，保持电源断开。')
    return done()
  }

  if (r.testLamp) return step('lamp','operate',devices[2],'绿灯亮了，松开开关','松手后 TEST 会回到 OFF，下一步再接通备用电源。',
    '测试灯只在按住测试位时点亮。','看备用电池开关右侧。','本网页观察到绿灯即可松开。游戏按本局检查单观察测试结果。')
  if (!checks.tested) return step('test','operate','Standby','测试备用电池','按住时看灯，松开后核对回位。课堂不检测电池容量。',
    '测试是暂时动作，松手就会复位。','看主屏下方的 STBY BATT 和右侧小灯。','若在 ARM 先拨回 OFF，按住 Shift 再按住红色拨杆，观察 TEST 绿灯。')
  if (c.Standby!==1) return step('arm','operate','Standby','接通备用电源','ARM 允许备用电池给必要设备供电。',
    '测试结束后开关会先回到 OFF。','看主屏下方的 STBY BATT。','松开 Shift，单击红色拨杆切到 ARM。')
  const boot = () => step('pfd-boot','operate',devices[4],'观察主屏自检','屏幕已通电，自检结束后才能读取仪表。',
    '自检中的画面还没有有效读数。','看左侧主屏。','保持电源接通，等 PFD 出现姿态和仪表。')
  if (lesson===3 && pending('standby-amps')) {
    if (c.Bat) return step('isolate','operate','Bat','暂时断开主电池','主电池已接通，先单独看备用电池如何供电。',
      '备用电池在 ARM 时能维持主屏。','看左座红色 MASTER 双联开关。','关掉右半片 BAT，保持 STBY BATT 在 ARM。')
    if (r.pfd!=='on') return boot()
    return step('standby-amps','confirm',680,'看备用电池的电流方向','本题只接备用电源。先读必要母线 E 的电压，再看备用电池 S 的电流方向。',
      '电流为负表示电池正在向外供电。','看主屏左侧仪表区下部的 AMPS。','核对 M BATT S 右列 S 为 '+r.standbyAmps+' A，左列 M 为横线，表示没有示值。')
  }
  if (!c.Bat) return step('bat','operate','Bat','接通主电池','主电池给主母线供电，电泵和起动机都需要它。',
    '本网页固定负载下，S 显示 0 A。游戏中按本局检查单另读 S，核对是否回充。','看主屏下方红色双联开关。','接通 MASTER 右半片 BAT。')
  if (!c.Alt) return step('alt','operate','Alt','接通发电机开关','接通发电机后，还要有足够的发动机转速才能充电。',
    '可以用主电池电流的正负判断充放电。','看红色 MASTER 的另一半。','接通 MASTER 左半片 ALT，保持右半片 BAT 接通。')
  if (!c.Beacon) return step('beacon','operate','Beacon','打开防撞信标灯','BCN 是机外警示灯，和两路航电分开控制。',
    '启动前打开信标，提醒周围人员。','看左座灯光开关排最左边。','接通标着 BCN 的拨杆。')
  if (r.pfd!=='on') return boot()
  if (lesson===3) {
    if (pending('avionics')) return step('avionics','confirm',devices[3],'分清主电源和航电电源','主屏已有电，右侧副屏还在等第二路航电。',
      '红色开关管主电源，白色两片管航电。','看红色 MASTER 紧邻的白色开关。','确认 BUS 1 和 BUS 2 仍在 OFF，右屏仍黑。')
    if (pending('zero')) return step('zero','confirm',170,'读出当前发动机转速','主屏已经能显示数字。要判断发动机有没有转，得看 RPM。',
      '屏幕用电，发动机是否运转要另外观察。','找主屏左边缘最上方的发动机表。','核对 RPM 显示 0，说明发动机尚未转动。')
    return done()
  }

  if (!live) {
    // 点火会消耗这次预注。历史记录只用于复盘，不能代替当前油量。
    if (p.prime<readyPrime || needFlow) {
      const recover = p.prime>=readyPrime
      if (!c.FuelPump) return step('pump','operate','FuelPump','打开电动燃油泵',
        recover ? '电泵关早了。重新开泵，才能核对预注时的 FFLOW。' :
          checks.primed ? '上次预注已用掉。停机后重新预注，才能再次点火。' : '本题从冷机开始预注。确认游戏中的冷暖机条件后，按本局检查单操作。',
        '泵工作时，切断混合比仍会让流量为零。','看左座开关排下排的白色拨杆。','将 FUEL PUMP 拨到 ON。')
      if (!supplied(c)) return step('prime','operate','Mixture',recover ? '推入红杆恢复流量' : '推入红杆开始预注',
        recover ? '刚才切断了供油。推回红杆，等 FFLOW 恢复后再核对。' : '预注让发动机在刚点火时有少量燃油可用。',
        '电泵和混合比共同决定有没有流量。','看仪表板下沿，黑色油门右侧。','向上拖红色 MIXTURE，推入后看 FFLOW。')
      return step('flow',p.prime<readyPrime ? 'operate' : 'confirm',281,'观察燃油流量','FFLOW 有读数，说明燃油正在流动，此时发动机仍未转动。',
        '流量看每小时通过的燃油量。','看主屏左边缘，RPM 下方。','保持电泵和红杆位置，观察 FFLOW 为 '+r.flow?.toFixed(1)+' GPH。')
    }
    if (!cutoff) return fuelOff()
    if (c.FuelPump) return step('end-prime','operate','FuelPump','关闭电泵，结束预注','预注已完成，混合比切断后流量回零。',
      '接下来靠起动机带转。','看左座开关排下排的白色拨杆。','把 FUEL PUMP 拨回 OFF。')
    if (c.Key!==3) return step('key','operate','Key','把点火钥匙转到 BOTH','下一步带转时，'+holdWhy,
      'BOTH 是准备点火的位置。','看左座仪表板左下方。','单击钥匙逐档前进，经过 R、L 到 BOTH，先停在这里。')
    return step('start','operate','Key','按住钥匙带转',holdWhy,
      '起动机先带动发动机，点火后转速会突然上升。','看左座下方的钥匙，先记住红色混合比的位置。','在 BOTH 按住钥匙到 START，点火就松手，立即向上拖红杆。')
  }

  if (c.Key!==3) return step('both-key','operate','Key','让钥匙回到 BOTH','单侧点火位置不适合继续本次练习。',
    '发动机运转时不需要起动机。','看左座开关排下方。','单击钥匙逐档回到 BOTH，不要继续按住。')
  if (needFlow && r.steady) return step('repeat-prime','operate','Mixture','停机补看预注流量',
    '现在 FFLOW 显示运转时的流量。刚才漏了预注核对，停稳后要重新开泵观察。',
    '拉出红杆能切断供油，让发动机停下。','看黑色油门右侧的红色大手柄。','向下拖 MIXTURE 到底，等 RPM 回零。')
  const screen = meter(170).view==='mfd' ? 'mfd' : 'display'
  const where = screen==='mfd' ? '副屏左侧' : '主屏左侧'
  const value = (row:number) => capture(p,screen,row,0).value
  if (!r.steady || (lesson===4 && pending('running')))
    return step('running',r.steady ? 'confirm' : 'operate',170,'观察松手后的转速','起动机已退出。保持供油，看发动机能否自己维持转速。',
      '指针短暂抬升只能说明点过火。','看'+where+'仪表区上方。','保持红杆推入，观察 RPM 能否稳定维持，当前为 '+value(170)+'。')
  if (lesson===4) return done()

  const green = greenOil(p.oil)
  const oilBack = () => step('oil-back','operate',eisBack(screen).target,'返回常规发动机栏','System 页只有油压数值，还要核对指针位置。',
    '先退出系统页。','看'+where+'下沿。','按第 11 键 Back，返回常规栏再看 OIL PRES。')
  if (!green || pending('oil')) {
    if (p.eis[screen]==='system') return oilBack()
    return step('oil',green ? 'confirm' : 'operate',366,'核对滑油压力','发动机在转，还要看滑油压力是否建立。',
      '看压力指针和绿色区的相对位置。','看'+where+'，燃油流量下方。','核对 OIL PRES 为 '+value(366)+'，指针进入绿色区。')
  }
  const low = lowVoltage(r.mainVolts) || lowVoltage(r.essentialVolts)
  if (low || pending('volts')) return step('volts',low ? 'operate' : 'confirm',604,'检查电压与低压告警','两列电压分别对应主母线和必要母线。',
    '本例结合电压读 LOW VOLTS。告警时序以本局显示为准。','看'+where+'下部的 VOLTS 和主屏告警区。','核对 M BUS E 为 '+value(604)+'，主屏无 LOW VOLTS。')
  const charging = r.charging && (r.amps ?? 0)>0
  if (!charging || pending('amps')) return step('amps',charging ? 'confirm' : 'operate',680,'核对主电池电流方向','M 为正表示主电池充电。S 单独显示备用电池电流，本例为零。',
    '正号表示充电，负号表示放电。','看'+where+'，VOLTS 下方的 AMPS。','核对 M BATT S 为 '+value(680)+'，看左列 M 的正号。')
  if (!c.Bus1) return step('bus1','operate','Bus1','接通第一路航电','启动后再让航电设备用电。',
    '左屏也可由必要母线供电，屏亮时仍须核对 BUS 1 的位置。','看主屏下方白色 AVIONICS 双联开关。','接通左半片 BUS 1。')
  if (!c.Bus2) return step('bus2','operate','Bus2','接通第二路航电','本练习的副屏由第二路航电供电。',
    '接通后会先看到副屏自检。','看白色 AVIONICS 双联开关。','接通右半片 BUS 2。')
  if (r.mfd!=='on' || pending('dual')) return step('dual',r.mfd==='on' ? 'confirm' : 'operate',devices[9],
    '观察双屏显示','副屏自检结束后，可以在右屏找到发动机仪表。',
    '两块屏幕都要有可读的画面。','看右座前方的大屏。',c.Backup ?
      '显示备份已开启。等自检结束，核对两块屏幕都能看到发动机仪表。' : '等 MFD 出现地图和左侧仪表，同时核对 PFD 仍亮着。')

  const verdict = assess(p,checks,answers)
  if (verdict.passed) return done()
  const finding = verdict.findings.find(f=>f.topic && !f.ok)!
  const topic = finding.topic!, answer = answers[topic]
  if (topic==='oil' && p.eis[screen]==='system') return oilBack()
  const title = questions[topic].prompt
  const powerRow = !answer?.stale && answer?.picks.length===1 && answer.picks[0].row===604 ? 680 : 604
  const goal = topic==='engine' ? step(topic,'answer',170,title,'先点选支持判断的仪表，再选结论。',
    '比较带转和松手后的转速。','看'+where+'顶部的转速表。','点 RPM，观察松手后 '+value(170)+' 能否维持。')
    : topic==='oil' ? step(topic,'answer',366,title,'用压力表判断润滑状态。',
      '判断压力时要看指针落在哪个色区。','看'+where+'，燃油流量下方。','点 OIL PRES，比较 '+value(366)+' 与绿色区。')
    : step(topic,'answer',powerRow,title,'这次要同时选取电压和电流两组证据。',
      '结合低压告警和主电池电流的正负号判断。','看'+where+'最下方的两行。','分别点 VOLTS 和 AMPS，核对 '+value(604)+' 与 '+value(680)+'。')
  return {...goal,topic,feedback:answer?.choice || answer?.stale ? finding.detail : undefined}
}
