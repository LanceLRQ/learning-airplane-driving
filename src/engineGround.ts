import { atSetting, items, format } from './catalog'
import { eisBack } from './eisGround'
import { details, explain } from './devices'
import type { GroundRound, GroundStep } from './ground'
import { readings, readyPrime, runupThrottle, supplied, throttleOpen, type Control, type Panel } from './panel'

// 记录停转前的实际变化。课题和操作提示均不向飞机发送命令。
export type EngineStop = 'dry'|'short'|'brief'|'valve'|'mixture'|'key'
const magnets = [3,1,3,2,3]
const loads:Control[] = ['Beacon','Landing','Taxi','NavLight','Strobe','Pitot','FuelPump','FloodLeft','FloodRight','DomeSwitch']

export function shutdownIssue(c:Panel['controls'],practice:boolean) {
  const missing=[]
  if (!c.ParkBrake) missing.push('未锁定驻车')
  if (!atSetting('Throttle',c.Throttle,0)) missing.push('油门未收至慢车')
  if (c.Bus1 || c.Bus2) missing.push('航电未全关')
  const load=practice && loads.find(id=>c[id])
  if (load) missing.push(items[load].mark+' 仍开启')
  return missing.join('、')
}

export function engineTransition(round:GroundRound,before:Panel,after:Panel):GroundRound {
  const {scene,picks,dryObserved}=round
  const a=before.controls,c=after.controls
  if (scene==='shutdown') {
    if (round.stop==='valve' || round.stop==='key' || round.stop==='mixture' && round.earlyCut) return round
    if (a.Key && !c.Key && !picks.some(x=>x.row===170)) return {scene,picks:[],stop:'key'}
    // 断油当下记录准备状态，下一拍才知道停转原因。同一拍补拨其他开关也不能改写它。
    if (before.engine==='running' && supplied(a) && !supplied(c) && c.FuelShutoff)
      return {...round,earlyCut:shutdownIssue(c,true)}
  }
  if (before.engine!==after.engine) {
    if (after.engine==='cranking' && before.engine!=='firing')
      return {scene,picks:[],dryObserved,primeObserved:dryObserved && before.prime>=readyPrime && picks.some(x=>x.row===281)}
    if (after.engine==='running') return {scene,picks:[],dryObserved,primeObserved:round.primeObserved}
    if (after.engine==='coasting' || after.engine==='cranking') {
      const dry = before.prime<readyPrime && c.FuelShutoff && !supplied(c) && throttleOpen(c)
      const stop = before.engine==='cranking' ? round.stop ?? (dry?'dry':'short') : !c.Key ? 'key' :
        !c.FuelShutoff ? 'valve' : before.engine==='firing' ? 'brief' : 'mixture'
      return {scene,stop,dryObserved,earlyCut:round.earlyCut,picks:scene==='fuel-cut' && stop==='valve' ? picks : []}
    }
  }
  if (picks.length) {
    // 关车最后主动断开备用供电，保留已核对的停转和放电对照。提前断电仍须重读。
    if (scene==='shutdown' && picks.length===2) {
      if (c.Bat) return {...round,picks:picks.slice(0,1),message:undefined}
      if (!c.Standby) return round
    }
    const screens=readings(after).eis
    if (a.Throttle!==c.Throttle || picks.some(x=>!screens[x.screen]) ||
        (after.engine==='running' && scene!=='magnetos' && a.Key!==c.Key) ||
        (scene==='magnetos' && picks.length===magnets.length && c.Key!==3)) {
      return {...round,picks:[],message:'条件已改变，请重新读表。'}
    }
  }
  return round.message && a!==c ? {...round,message:undefined} : round
}

export function engineSample(scene:GroundRound['scene'],i:number,row:number) {
  if (scene==='magnetos') return format('Key',magnets[i])
  if (scene==='fuel-cut') return ['断油前','断油后','停转后'][i]
  return details.find(d=>d.readout===row)?.name
}

export function engineStep(round:GroundRound,p:Panel):GroundStep {
  const {scene,picks,stop}=round
  const c=p.controls,r=readings(p)
  const start=scene==='dry-start' || scene==='primed-start'
  const cut=atSetting('Mixture',c.Mixture,0)
  const rich=atSetting('Mixture',c.Mixture,1)
  const live=p.engine==='running' || p.engine==='firing'
  const n=picks.length
  const operate=(id:Control,title:string,help:string)=>({title,help,target:explain(id)})
  const read=(row:number,title:string,help:string):GroundStep=>{
    const screen=r.eis.mfd?'mfd':'display'
    return {title,help,screen,row,target:{...details.find(d=>d.readout===row)!,view:screen}}
  }
  const reset=(help:string)=>({title:'重新试一次',help:help+' 点上方「重新开始」恢复本题起点。'})
  const arm=operate('Standby','接通备用电池','在红色 MASTER 上方把 STBY BATT 拨到 ARM。黑屏不能证明转速为零。')
  const both=operate('Key','回到 BOTH','在仪表板左下方单击钥匙，逐档前进到 BOTH。')
  const cutoff=operate('Mixture','拉出混合比到底','黑油门右边的大红柄向下拖到 0%，置 IDLE CUTOFF。')
  const avionics=operate(c.Bus1?'Bus1':'Bus2','关闭两路航电','在 MASTER 右侧，依次把白色 BUS 1、BUS 2 都拨到 OFF。')
  const boot={title:'等左屏显示读数',help:'自检结束后才能判断转速。无读数时不要把横线当成零。'}
  const wait={title:'等转速稳定',help:'保持手柄位置，看 RPM 和 OIL PRES 的变化。'}
  const coast={title:'还有残余转动',help:'先保持手柄和钥匙不动，等实际转动停止。流量回零与转速回零可以不同步。'}
  const stopped=p.engine==='stopped' && p.rpm===0
  const dry=scene==='dry-start' && !stop && p.prime<readyPrime && !c.FuelPump
  if (c.Key===4) {
    if (!c.Bat) return operate('Key','先松开钥匙','起动机没有主电源。松开 START 后再检查供电。')
    if (live) return operate('Key','已点着，立即松手',supplied(c)?'让钥匙弹回 BOTH，退出起动机。':'让钥匙弹回 BOTH，马上把混合比推到底。')
    if (!start || stop==='brief' || !c.FuelShutoff || !throttleOpen(c) || p.prime<readyPrime && !supplied(c) && p.rpm)
      return operate('Key','松开 START','带转也有 RPM。松开钥匙，让它弹回 BOTH，看转速能否维持。')
    return {title:'起动机带转',help:'按住 START，看到「已点着」立即松手。'}
  }
  if (p.engine==='firing' && c.Key && c.FuelShutoff && !supplied(c))
    return operate('Mixture','立即推入混合比','把右栏混合比滑到最右，或向上拖大红柄到底。若只靠预注，短暂点着后还会停。')
  if (scene==='shutdown' && stop==='mixture' && round.earlyCut)
    return reset('混合比断油时'+round.earlyCut+'。')
  if (!c.ParkBrake) return operate('ParkBrake','先锁定停车刹车','左座驾驶盘下方，单击 PARK BRAKE 锁定。这里只在固定机位练习。')
  if (r.testLamp) return operate('Standby','松开 TEST','松手让备用电池开关回到 OFF。')

  if (scene==='shutdown') {
    if (stop==='valve' || !c.FuelShutoff) return reset('你关的是中央台小红钮。正常关车用面板上的大红柄。')
    if (stop==='key') return reset('这次先关了点火。正常关车用混合比切断供油，点 RPM 确认停转后再关钥匙。')
    if (!atSetting('Throttle',c.Throttle,0)) return operate('Throttle','收油门到慢车','驻车已锁定。向下拖黑色 THROTTLE 到 0%，注意发动机仍可运转。')
    const load=loads.find(id=>c[id])
    if (load) return operate(load,'关掉 '+items[load].mark,'关闭'+items[load].name+'，逐项卸掉用电负荷。')
    if (c.Bus1 || c.Bus2) return avionics
    if (!cut) return cutoff
    if (!stopped) return coast
    if (n<2 && c.Standby!==1) return arm
    if (n<2 && r.pfd!=='on') return boot
    if (!n) return read(170,'确认实际停转','点左屏 RPM，核对有效的零。游戏里还要观察螺旋桨，网页没有桨叶视图。')
    if (c.Key) return operate('Key','点火钥匙退到 OFF','按住 Shift 逐次单击 MAGNETOS，越过 L 和 R 退到最左端。')
    if (c.Alt || c.Bat) return operate(c.Alt?'Alt':'Bat','关掉主电源','把红色 MASTER 左片 ALT、右片 BAT 都拨到 OFF。留意左屏是否仍亮着。')
    if (n<2) return read(680,'谁还在供电？','点左屏 AMPS，看 S 列电流。主电源关闭后，ARM 下的备用电池仍在放电。')
    if (c.Standby) return operate('Standby','关闭备用电池','把 STBY BATT 从 ARM 拨回 OFF，再看左屏。')
    if (!c.FuelSelector) return operate('FuelSelector','核对停放选油位置','手册先装操纵锁，网页未模拟。左右拖中央台白柄到 LEFT 或 RIGHT，防止两箱串流。游戏按本局清单核对。')
    return {complete:true,title:'关车核对完成',help:'驻车锁定，黑柄慢车、红柄切断，点火及电源全关。选油器在 '+format('FuelSelector',c.FuelSelector)+'。操纵锁留到游戏核对。'}
  }

  if (!r.power.engineData) return arm
  if (r.pfd!=='on') return boot
  if (scene==='magnetos') {
    if (!live || !supplied(c) || !c.Key) return reset('供油或点火中断，无法继续比较单路转速。')
    if (!atSetting('Throttle',c.Throttle,runupThrottle)) return operate('Throttle','恢复相同油门','调回课堂起点 65% 后重新比较。可用右栏滑块和方向键微调。')
    const key=magnets[n] ?? 3
    if (c.Key!==key) return operate('Key','切到 '+format('Key',key),(c.Key>key?'Shift 加单击钥匙逐档后退':'单击钥匙逐档前进')+'。保持黑油门不变，比较同一开度。')
    if (!r.steady) return wait
    if (n<magnets.length) return read(170,'记录 '+format('Key',key)+' 转速','点发动机栏顶部 RPM。按手册 4-30 顺序取样，降幅仅为课堂示例。')
    return {complete:true,title:'已恢复双路点火',help:'同一油门下，单路点火时转速略降，回 BOTH 后恢复。未实测游戏降幅和左右差，不判合格。'}
  }
  if (scene==='fuel-cut') {
    if (stop && stop!=='valve' || !c.Key || !rich) return reset('本题要单独比较切断阀的作用，保持大红柄推入和 BOTH 点火。')
    if (c.Key!==3) return both
    if (c.FuelPump) return operate('FuelPump','关闭电泵','关闭左屏下方的 FUEL PUMP，本题只看发动机驱动泵的供油。')
    if (!n && (!live || !c.FuelShutoff)) return reset('断油前还没有取得流量读数。')
    if (live && c.FuelShutoff) {
      if (!r.steady) return wait
      if (!n) return read(281,'记录运转流量','点 RPM 下方的 FFLOW，单位是每小时加仑数。')
      return operate('FuelShutoff','模拟油路中断','仅作网页对照。向下拉出中央台白柄上方的小红钮，观察流量和转速。正常关车用大红柄。')
    }
    if (!stopped) return coast
    if (n<3 && c.FuelShutoff) return operate('FuelShutoff','先核对断油状态','向下拉出中央台小红钮，保持通路关闭，取样后再恢复。')
    if (n===1) return read(281,'核对断油后的流量','点 FFLOW，看阀门截断燃油后流量怎样变化。')
    if (n===2) return read(170,'核对停转后的转速','点 RPM。仅凭转速下降无法判断是缺油还是失去点火。')
    if (!c.FuelShutoff) return operate('FuelShutoff','恢复供油通路','向上推入中央台小红钮，留意发动机会不会自行启动。')
    return {complete:true,title:'油路已恢复',help:'阀门打开了，发动机仍然停转。选「预注后启动」另练冷机启动。'}
  }

  if (!live && !stopped) return coast
  if (scene==='dry-start' && !round.dryObserved && (live || stop && stop!=='dry'))
    return reset('本题还没核对仅带转后的转速回落。先让红柄保持切断，按住 START 带转后松手，点 RPM 确认回零，再预注启动。')
  if (scene==='dry-start' && live && !round.primeObserved)
    return reset('这次启动前漏了重新预注或流量核对。确认转速回零后，用电泵和混合比预注，点 FFLOW 核对流量。')
  if (!c.FuelShutoff) return operate('FuelShutoff','打开燃油切断阀','在中央台白柄上方向上推入小红钮。阀门关闭时电泵也送不进油。')
  if (c.FuelSelector) return operate('FuelSelector','两箱供油','两座之间白色选油器左右拖回 BOTH。')
  if (c.Bus1 || c.Bus2) return avionics
  if (!c.Bat || !c.Alt) return operate(c.Bat?'Alt':'Bat','接通主电源','在左屏下方接通 MASTER 两片。备用电池不能给起动机供电。')
  if (c.Standby!==1) return arm
  if (!c.Beacon) return operate('Beacon','打开防撞信标','接通左屏下方开关排上方的 BCN。')
  if (!throttleOpen(c) || c.Throttle>.25) return operate('Throttle','微开油门','将黑色 THROTTLE 调到约一成开度。')
  if (live) {
    if (c.Key!==3) return both
    if (!rich) return operate('Mixture','推到全富','把大红柄向上推到底，核对 MIXTURE 100%。')
    if (c.FuelPump) return operate('FuelPump','关闭电泵','保持红柄推入，观察发动机驱动油泵能否维持供油。')
    if (!r.steady) return wait
    if (!n) return read(170,'核对持续转速','松开钥匙后，点左屏 RPM，确认转速仍能维持。')
    if (n===1) return read(281,'核对持续供油','点 FFLOW。电泵已关，发动机驱动油泵仍在送油。')
    if (n===2 && p.eis.display==='system') return eisBack('display')
    if (n===2) return read(366,'检查滑油压力','点 FFLOW 下方的 OIL PRES，看 PSI 和绿色区。燃油流量不能证明润滑正常。')
    return {complete:true,title:'已确认持续运转',help:'钥匙回到 BOTH 后仍有转速和燃油流量，滑油压力已进入绿色区。'}
  }
  if (stop && !n) return read(170,'核对回落后的转速', (stop==='dry' || stop==='short'?'起动机带转，松手后没有持续燃烧。':stop==='brief'?'预注只够短暂点着，没有接上持续供油。':'供油或点火中断，发动机停下了。')+'点左屏 RPM。')
  if (!dry && (p.prime<readyPrime || (scene==='dry-start' || c.FuelPump) && !picks.some(x=>x.row===281))) {
    if (c.Key) return operate('Key','回到点火关闭位','Shift 加单击钥匙退到 OFF，准备重新预注。')
    if (!c.FuelPump) return !cut ? cutoff : operate('FuelPump','开启电泵','拨开左屏下方白色 FUEL PUMP，接着用大红柄预注。')
    if (!rich) return operate('Mixture','推入混合比预注','向上拖黑油门右边的大红柄到 100%，观察 FFLOW。')
    if (p.prime<readyPrime) return {title:'等待预注流量',help:'观察 FFLOW。课堂省略了实际预注时长和过量效应。'}
    return read(281,'核对预注流量','点左屏 FFLOW。此时发动机没转，电泵也能送油，滑油压力仍为零。')
  }
  if (!cut) return cutoff
  if (c.FuelPump) return operate('FuelPump','关闭电泵','左屏下方将 FUEL PUMP 拨回 OFF。')
  if (c.Key!==3) return both
  return operate('Key',dry?'试一次无预注启动':'按住钥匙启动',dry?'本题故意省略预注。按住左下方钥匙到 START，有转速就松开。':
    '按住 START，点着就松手，立刻把右栏混合比滑到最右。也可先不推红柄，观察短暂点火。')
}
