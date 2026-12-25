import { useLayoutEffect, useRef, useState } from 'react'
import type { FlightLesson } from './course'
import { ParkingMap, exits } from './ParkingMap'
import { frames, orders } from './parkingModel'
import './parking.css'

export function ParkingPractice() {
  const [exit,setExit]=useState(0)
  const [index,setIndex]=useState(0)
  const [order,setOrder]=useState(0)
  const [position,setPosition]=useState('')
  const [turn,setTurn]=useState('')
  const [checked,setChecked]=useState(false)
  const feedback=useRef<HTMLDivElement>(null)
  const frame=frames[index]
  const {destination,message,turn:correct}=orders[order]
  const missed=[position!==(frame.clear?'已脱离':'未脱离') && '整机位置',turn!==correct && '后续许可'].filter(Boolean)
  useLayoutEffect(()=>{
    if (checked) feedback.current?.scrollIntoView({block:'nearest'})
  },[checked])
  function reset() {
    setPosition('')
    setTurn('')
    setChecked(false)
  }
  return <div className="fl-parking">
    <div className="fl-pick" role="group" aria-label="示例出口">
      {exits.map((name,i)=><button key={name} aria-pressed={i===exit} onClick={()=>{setExit(i);reset()}}>{name}</button>)}
    </div>
    <ParkingMap exit={exit} frame={frame} destination={checked && frame.clear?destination:''}/>
    <div className="fl-pick" role="group" aria-label="沿出口向西滑行">
      {frames.map((item,i)=><button key={item.x} aria-pressed={i===index} onClick={()=>{setIndex(i);reset()}}>第 {i+1} 帧</button>)}
    </div>
    <p aria-live="polite">{exits[exit]}，机头朝西。{frame.note}</p>
    <div className="fl-parking-order">
      <span aria-live="polite"><strong>模拟指令</strong>{message}</span>
      <button onClick={()=>{setOrder((order+1)%orders.length);reset()}}>换条指令</button>
    </div>
    <div className="fl-parking-choices" role="group" aria-label="当前整机位置">
      <strong>现在</strong>
      {['未脱离','已脱离'].map(choice=><button key={choice} aria-pressed={position===choice}
        onClick={()=>{setPosition(choice);setChecked(false)}}>{choice}</button>)}
    </div>
    <div className="fl-parking-choices" role="group" aria-label="整机脱离后怎么走">
      <strong>脱离后</strong>
      {orders.map(({turn:choice})=><button key={choice} aria-pressed={turn===choice}
        onClick={()=>{setTurn(choice);setChecked(false)}}>{choice}</button>)}
    </div>
    <div className="fl-parking-actions">
      <button disabled={!position || !turn} onClick={()=>checked?reset():setChecked(true)}>{checked?'重做本题':'核对答案'}</button>
    </div>
    <div ref={feedback} role="status" aria-label="脱离判断反馈">{checked && <>
      <strong>{missed.length?'再看'+missed.join('、'):'判断正确'}</strong>
      <p>{frame.clear?'机尾和翼尖都过了最后一条黄实线，整机已脱离。':'先沿出口继续滑，让翼尖和机尾也越过最后一条黄实线。只看机头不能确认整机过线。'}
        {destination?`整机脱离后，按示例指令在平行道${correct}向${destination[0]}，去${destination}。换出口也要重查路线和许可。`:
          '整机脱离后，停在不妨碍其他交通的位置，等候滑行许可。出口方向不能告诉你要去哪个停机坪。'}</p>
    </>}</div>
  </div>
}

export const parking:FlightLesson={
  id:'parking',title:'脱离跑道与关车',goal:'看机尾确认脱离，按指令滑回，再逐项关车',
  before:'MSFS 2024 默认 C172 G1000，白天弱风，接 KHQZ 跑道 36 左航线全停着陆。暂停时逐帧看飞机向西滑出，再换指令和出口。北朝上，出口和路线只作示意。回游戏前先展开详解，对照本局检查单。',
  cues:['慢到能转弯，再按指令滑出','整机过线，获准再滑回','到位停稳，锁驻车，照清单关车'],
  question:'机尾过线了吗？哪条指令允许继续滑行？停妥后，怎样分别确认桨停、点火关和电源关？',
  steps:[
    {title:'先找本局的检查单和机场图',action:'在游戏暂停时，确认选了默认 Skyhawk（G1000）。打开电子飞行包（EFB），在飞机信息里找落地后和停机检查单。核对控制绑定、辅助设置、塔台消息和 KHQZ 机场图。',
      where:'北朝上看图，36 从南向北，平行滑行道和南北停机坪都在跑道西侧。先在座舱找出下列控件，定位图里的档位仅供认位置。',why:'地面标线参考 FAA AIM 2-3-5、4-3-21。以下按 Cessna 172S NAV III 手册修订 2 第 4-22 页举例。同版游戏的出口、许可、清单和操纵差异未实测，不扣分。',check:'能说出本局的跑道和出口方向。若用 18、布局不同或资料不全，暂停核对，不套用示例路线。'},
    {title:'直线减速，找可用出口',spot:'toe',action:'前轮落稳后，保持慢车，脚尖平顺均匀压两侧脚刹，减到滑行速度。看远处守住跑道中线，同时找塔台指定的滑行道。未指定出口时找首个能平顺转入的可用滑行道。',
      where:'左右脚蹬上方是脚刹踏面。前窗看白色跑道中线，向出口找分出的黄色滑行道中线。',why:'速度过快会冲出弯道。为赶出口急刹、急转，容易失去方向。',check:'能在转弯前慢下来。错过指定出口就保持方向，向游戏塔台说明并核对下一条指令，不掉头追出口。'},
    {title:'从跑道转入出口，先看两组黄线',spot:'heel',action:'扫视出口和两侧。图中沿 36 向北，左转朝西。减轻制动，轻踩左舵跟住黄线，接近对正就逐渐回中。此时仍要操纵，先别低头调开关。',
      where:'脚蹬下部横杆控制方向，低速时联动前轮。沿出口从跑道往外看，横过道面的等待位置线先是两条黄虚线，再是两条黄实线。',why:'从滑行道往跑道走时才是先见实线。反过来从跑道滑出，只转过弯还不能说明已离开跑道保护区。',check:'机头对着出口远端。能沿滑行方向依次指出虚线、实线和前方的平行滑行道。'},
    {title:'让整架飞机越过本跑道等待线',action:'没有其他指令且前方畅通时，继续沿出口慢滑，让两侧翼尖和机尾也通过最后一条实线。未获后续许可，整机过线后在不妨碍交通处均匀压脚刹停稳，保持制动。',
      where:'驾驶位看标线从机头下方经过。若看不到尾部，暂停游戏后用可用的外部视角，从侧后方对照机尾、翼尖和整组标线。',why:'机头先过，机尾最后过。标线从前窗消失时，后半截飞机可能还留在跑道一侧。',check:'机尾和两侧翼尖都在双实线外。看不清就保留疑问。按游戏塔台指示联系地面，不把脱离指令当作滑回许可。'},
    {title:'脱离并停稳后，收襟翼',spot:'flaps',action:'确认已离开跑道且停在允许停留的位置，再做落地后检查。按本局清单将白色襟翼手柄移到 UP（收上）。',
      where:'中央面板右下，在红色混合比手柄右边找 WING FLAPS。看白柄左侧的位置指针。',why:'手柄选定目标档位，指针反映襟翼实际位置。滑跑中低头容易误动别的控件。',check:'手柄和指针都到 UP。若不一致，先在游戏里查清构型和辅助设置。'},
    {title:'认准频闪灯开关',spot:'lights',action:'对照本局落地后清单，手册示例把 STROBE（频闪灯）拨到 OFF。其余灯光看本局要求。',
      where:'左屏下方的外部灯光开关排，在 NAV 旁读 STROBE 铭牌。最左侧的 BCN 是防撞信标灯。',why:'相邻开关控制不同的灯。图框标的是整排，要逐个认英文。',check:'核对 STROBE 的开关位置，确认没有误动 BCN。'},
    {title:'按最新指令找停机坪',action:'在游戏里核对当前出口、获准经过的滑行道、等待要求和目的地。先在机场图找到自己，再沿允许的路线逐个指出路口。核对标牌、周围交通和下一步方向后再起步。',
      where:'示意图中机头朝西，前面是南北向平行滑行道。向北去北停机坪先右转，向南去南停机坪先左转。',why:'同一出口可去不同方向。换出口后，路口顺序和转向也可能变化。图中只演示相对位置。',check:'能把本局滑行指令和沿途标牌一一对应。未获准就等候，路线不明先停稳核实。遇到另一条跑道等待线，不擅自进入或穿越。'},
    {title:'沿黄线慢滑，到机位停稳',action:'确认获准且前方无冲突，松开脚刹。若还没滚动，缓推一点黑油门，开始滑动就收小。用脚蹬小量修正，转弯前先减速。按本局机位引导对正，提前收油，均匀压双轮刹车直到停稳。',
      where:'看前窗黄线远端，交替扫视两侧翼尖、机头前方和转弯外侧。机位以本局指定或可用的停车点为准。',why:'机头对正时，翼尖仍可能碰到邻机。滑行减速靠脚刹，停车刹车留到完全停止后。',check:'停车标记和周围物体不再移动，保持脚刹。看不到足够空隙就停下，暂停核对。'},
    {title:'锁住停车刹车',spot:'brake',action:'停妥后开始停机检查。保持两侧脚刹，按游戏操作锁定 PARK BRAKE。手册示例是拉出手柄，再向下旋锁。',
      where:'左座驾驶盘下方，脚蹬上方的黑色手柄。',why:'驻车锁住刹车，让松脚后飞机仍能保持静止。',check:'看手柄位置或游戏驻车提示。逐渐松脚，确认飞机不动。若仍滑动，立即踩住脚刹，重新核对。'},
    {title:'确认油门在慢车',spot:'throttle',action:'将黑色 THROTTLE 拉回到慢车端，核对外接油门没有把它推回去。',
      where:'中央备用表下方，左边是黑油门，右边是大红混合比手柄。',why:'收小油门能减小动力，发动机仍可运转。',check:'黑柄已拉回，飞机静止。这时螺旋桨仍可能转动。'},
    {title:'关用电设备',action:'按本局停机清单逐个关闭列出的用电设备，核对灯光、加温等各项开关。',
      where:'先找左屏下方的开关排，再按清单上的铭牌找其他设备。',why:'逐项卸掉用电负荷，避免只关总电源而留下开着的设备。',check:'对照本局要求逐个确认位置，未列明的差异先查清单。'},
    {title:'关闭两路航电',spot:'avionics',action:'将白色 AVIONICS 的 BUS 1 和 BUS 2 都置 OFF。',
      where:'左屏左下方，红色主电源右边的白色双联开关。左片为第一路，右片为第二路。',why:'两路航电分别供电。关掉航电后，仪表可能换屏或熄灭，发动机仍可能运转。',check:'逐片看清 OFF，不能凭黑屏判断发动机已停。'},
    {title:'拉出大红柄，确认螺旋桨停转',spot:'mix',action:'把 MIXTURE（混合比）向外拉到底，置 IDLE CUTOFF（慢车切断）。保持驻车，观察螺旋桨直到停转。',
      where:'黑油门右侧的大红柄。通过前窗或游戏外部视角看桨。若发动机栏仍有效，看顶部 RPM（每分钟转速）。',why:'拉到底切断供给发动机的燃油。油门只拉到慢车，不能代替这一步。',check:'确认桨叶不再转动。有有效读数时再核对 RPM 归零。黑屏、空白或红叉不能当零，拿不准就暂停核实。'},
    {title:'关闭点火',spot:'keyOff',action:'确认桨停后，把 MAGNETOS（磁电机）点火钥匙向左转到 OFF。',
      where:'仪表板左下角，断路器排左侧。OFF 在钥匙档位最左端。',why:'点火系统可独立于飞机主电源工作，需单独关闭。',check:'钥匙指在 OFF，不能停在 BOTH、L 或 R。'},
    {title:'关主电源的两片开关',spot:'battery',action:'把红色 MASTER 的 ALT（发电机）和 BAT（主电池）两片都置 OFF。',
      where:'左屏左下方，白色航电开关左边。ALT 在左，BAT 在右。',why:'两片分别控制发电机和主电池。备用电池在 ARM 时仍可短时供电。',check:'两片都已关。若仍有一块屏幕亮着，接着核对备用电池。'},
    {title:'关闭备用电池',spot:'standby',action:'把 STBY BATT（备用电池）拨到 OFF，核对没有留在 ARM。',
      where:'红色主电源正上方的小拨杆，旁边有测试灯。',why:'备用供电有单独开关。只检查主电源会漏掉它。',check:'按铭牌确认 OFF，回看点火钥匙和两片主电源的位置。'},
    {title:'核对操纵锁',action:'若本局提供操纵锁且清单列出此项，按游戏提示装上。',
      where:'在左座驾驶盘转轴附近找 CONTROL LOCK，结合本局清单定位。',why:'停放时用来限制操纵面随风摆动。',check:'按本局提示确认已装好。若游戏没有模拟，跳过该项。'},
    {title:'核对停放时的选油器',spot:'selector',action:'若本局清单有此项，按提示将 FUEL SELECTOR（选油器）从 BOTH 转到 LEFT 或 RIGHT。手册示例停放时选单侧。',
      where:'两座之间地板上的白色旋柄。上方小红钮是 FUEL SHUTOFF 断油阀，面板上的大红柄才是混合比。',why:'选单侧是为了防止两油箱间串流。这一步与拉混合比停发动机分开。',check:'看白柄实际指向。图中 BOTH 仅供定位。若游戏没有此项，按本局清单结束。'}
  ],
  issues:[
    {id:'exit',symptom:'转入出口时速度还很快',explain:'到弯口才急刹，可能在直线滑跑时减速不够。',next:'回到滑跑，先守住中线，平稳刹到能慢转弯。赶不上出口就核对下一条指令。',revisit:'landing'},
    {id:'tail',symptom:'没看清机尾是否过线',explain:'驾驶位看不到机尾，标线从前窗消失也不能确认整机脱离。',next:'重新练习时比较第 2、3 帧，先指机头，再找机尾和最外侧实线。暂停游戏后用可用的外部视角核对。'},
    {id:'route',symptom:'换出口后不知道往哪走',explain:'整机脱离只说明位置，下一步还要看最新滑行许可、沿途标牌和目的地。',next:'重练第 3 帧，先只换指令，再只换出口。沿平行道指向目标停机坪，没收到许可时说出要等什么。'},
    {id:'steer',symptom:'滑回时偏离黄线',explain:'低头读图、滑行过快或脚蹬回中太晚，都可能使机头偏过黄线。',next:'停稳时先看清下一个路口。回到地面滑行，练看远处、轻踩脚蹬、接近对正就回中。',revisit:'taxi'},
    {id:'engine',symptom:'屏幕黑了，没看清桨停没停',explain:'关航电可能让仪表熄灭，黑屏不能说明发动机转速为零。',next:'展开详解找黑油门和大红柄，分别说出慢车和切断供油。下次先确认桨停，有效读数再看 RPM。'},
    {id:'power',symptom:'主电关了还有屏幕亮',explain:'备用电池留在 ARM 时，部分设备仍可能有电。',next:'对照定位图依次找到钥匙、红色双联开关和上方备用电池拨杆，逐个核对 OFF。'}
  ],
  Practice:ParkingPractice
}
