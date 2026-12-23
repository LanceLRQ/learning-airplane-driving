import { advance, initialPanel, readings, readyPrime, setControl, type Control, type Panel } from '../panelState'

type Check={answer:string;other:string;feedback:string}
type Experiment={
  before:Panel;after:Panel;question:string;options:string[]
  reason:Check;evidence:Check
}

function change(panel:Panel,id:Control,value:number) {
  return setControl(panel,{type:'SET',id,value})
}

// 只取课堂模型的几个截面，不把推进步数当成游戏里的时间。
const both=change(change(initialPanel('powered'),'Bus1',0),'Standby',1)
const single=change(both,'Bus2',0)
const dark=change(initialPanel('cold'),'Bus2',1)
const stopped=change(change(change(initialPanel('powered'),'Bus1',0),'Bus2',0),'Throttle',.1)
const firing=advance(change({...stopped,prime:readyPrime},'Key',4),20)
const released=change(firing,'Key',3)

export const experiments:Record<'power'|'engine',Experiment[]>={
  power:[
    {
      before:single,after:change(single,'Bus2',1),
      question:'主屏亮着，只接通 AVIONICS BUS 2 会怎样？',
      options:['副屏仍然没电','副屏开始自检'],
      reason:{answer:'副屏另走 BUS 2',other:'两块屏都靠必要母线',
        feedback:'主屏能从必要母线取电。副屏还要有主电源，且航电 BUS 2 接通。'},
      evidence:{answer:'看副屏自检和数据标志',other:'只看主屏有没有亮',
        feedback:'副屏通电后先自检。即使自检结束，也要留意读数上的红叉，它表示数据不可用。'}
    },{
      before:both,after:change(both,'Bat',0),
      question:'备用电池在 ARM，只断开主电池 BAT 呢？',
      options:['只剩主屏亮','双屏都亮'],
      reason:{answer:'备用电池接替必要母线供电',other:'备用电池也给 BUS 2 供电',
        feedback:'备用电池只在这里接替必要母线供电。即使 BUS 2 开关还在接通位，副屏这一路也没电了。'},
      evidence:{answer:'对照主、必要母线的电压',other:'只看 BUS 2 开关位置',
        feedback:'在可读的发动机栏找 VOLTS，M 是主母线，E 是必要母线。若读数无效，先保留疑问。'}
    },{
      before:dark,after:change(dark,'Standby',1),
      question:'主电池断开，只把 STBY BATT 设为 ARM 呢？',
      options:['两屏一起开始自检','只有主屏开始自检'],
      reason:{answer:'备用电池能单独供主屏',other:'BUS 2 接通就有主电源',
        feedback:'必要母线有一条来自备用电池的路径，副屏这一路仍缺主电源。'},
      evidence:{answer:'看主屏自检后 E 母线电压',other:'只看副屏亮不亮',
        feedback:'主屏自检后，在发动机栏 VOLTS 下找 E。副屏黑着本身不能说明是哪条支路出了问题。'}
    }
  ],
  engine:[
    {
      before:firing,after:advance(released,80),
      question:'靠预注短暂点火，红杆仍在切断位。只松开钥匙呢？',
      options:['转速回落到零','转速保持稳定'],
      reason:{answer:'预注后没接上持续供油',other:'松手就切断了磁电机点火',
        feedback:'松手后钥匙回到 BOTH，起动机退出。磁电机靠发动机带动，预注的少量燃油只能维持短暂燃烧。'},
      evidence:{answer:'看松手后的 RPM 和 FFLOW',other:'只看刚才的最高转速',
        feedback:'看转速能否维持，再对照燃油流量和红杆位置。只凭转速回零，无法锁定是供油还是点火等原因。'}
    },{
      before:released,after:advance(change(released,'Mixture',1),80),
      question:'松手后还在短暂燃烧，只把红杆改到供油位呢？',
      options:['转速回落到零','转速保持稳定'],
      reason:{answer:'发动机带动油泵，供油接上',other:'起动机还在带转',
        feedback:'钥匙已回 BOTH，起动机退出。发动机带动油泵和磁电机，持续供油和点火让转速得以维持。'},
      evidence:{answer:'对照 FFLOW 和持续的 RPM',other:'只看红杆位置',
        feedback:'红杆允许供油，还要核对流量和转速趋势。滑油压力 OIL PRES 是另一项，不能用燃油流量代替。'}
    },{
      before:stopped,after:advance(change(stopped,'Key',4),20),
      question:'没有预注，红杆仍在切断位。只把钥匙转到 START 呢？',
      options:['已经持续运转','只有起动机带转'],
      reason:{answer:'起动机可以单独带动发动机',other:'有转速就一定已经燃烧',
        feedback:'电池给起动机供电。发动机转动能带动磁电机，但这里没有可供燃烧的燃油。'},
      evidence:{answer:'看起动机退出后转速能否维持',other:'只看 START 时有无转速',
        feedback:'起动机退出后还需观察转速趋势。短暂转动可能来自惯性，也可能只有短暂燃烧。'}
    }
  ]
}

export function prediction({before,after}:Experiment) {
  const {pfd,mfd,steady}=readings(after)
  if (mfd==='boot') return '副屏开始自检'
  if (pfd==='boot') return '只有主屏开始自检'
  if (readings(before).mfd==='on' && mfd==='off' && pfd==='on') return '只剩主屏亮'
  if (after.engine==='cranking') return '只有起动机带转'
  return steady?'转速保持稳定':'转速回落到零'
}
