import { useState } from 'react'
import { Gamepad2, Joystick, Keyboard } from 'lucide-react'
import type { FlightLesson } from './course'

const lockHint='如有操纵锁，先按游戏提示解除。'
const devices=[
  {label:'键鼠',Icon:Keyboard,hint:'在键盘配置里找左右滚转、俯仰和回中。轻点看驾驶盘，再核对如何回中。鼠标可留给视角。'},
  {label:'手柄',Icon:Gamepad2,hint:'轻推已绑定的摇杆轴，再松手。确认滚转和俯仰各管一个方向，回中后盘面不再偏斜。'},
  {label:'摇杆',Icon:Joystick,hint:'依次移动摇杆和油门轴，检查方向。扭杆或脚蹬可控制方向舵，留意两套设备是否同时绑定。'}
]

function SetupPractice() {
  const [device,setDevice]=useState(0)
  return <div className="fl-setup">
    <div className="fl-photo">
      <img src="/academy/home.webp" alt="C172 左座。驾驶盘在左屏下方，黑色油门紧邻红色混合比手柄。"/>
      <small>位置示意</small><span>驾驶盘 · YOKE</span>
    </div>
    <div className="fl-pick" role="group" aria-label="我的操纵设备">
      {devices.map(({label,Icon},i)=><button key={label} aria-pressed={i===device} onClick={()=>setDevice(i)}>
        <Icon/>{label}
      </button>)}
    </div>
    <p aria-live="polite">{lockHint}{devices[device].hint}</p>
  </div>
}

export const setup:FlightLesson={
  id:'setup',title:'飞行准备',goal:'让游戏里的驾驶盘听你指挥',
  before:'选好你的设备，在停机位验证方向和回中。先别启动发动机。',
  cues:['停机位 · C172 G1000','每次只动一个输入，看驾驶盘响应','核对回中、刹车与暂停位置'],
  question:'只动一个输入时，驾驶盘按预期响应了吗？',
  steps:[
    {title:'先选对座舱',action:'选择默认 Cessna 172 Skyhawk (G1000) 和晴朗微风的白天。后续滑行和起飞课用游戏中有塔台管制的机场，从普通停机位开始。',
      where:'选机页的机型名称和地图上的停机位。',why:'跑道起点和停机位的初始状态可能不同。',check:'左座前方是两块大屏。确认飞机停稳、发动机已停，画面不符先重选起点。'},
    {title:'找到正在使用的配置',action:'进入 CONTROLS，选择手上的设备和该飞机正在用的配置。查看已绑定的动作，必要时切到全部。',
      where:'设置中的控制选项，先辨认键盘、手柄或摇杆。',why:'不同设备或机型可能使用各自的配置。',check:'按输入搜索一次。能找到期望动作，且没有意外的第二个动作。'},
    {title:'核对驾驶盘方向',action:lockHint+'轻做一次左滚转再回中，另做一次向后拉再回中。键盘玩家先找回中或相反输入，别假设松键就回中。',
      where:'驾驶盘在左侧大屏下。绑定中找 AILERONS（副翼）和 ELEVATOR（升降舵）。',why:'方向颠倒或轴绑定重复，会让画面与预期不一致。',check:'盘向左转和朝座椅拉出分别发生，回到中间后没有持续偏转。'},
    {title:'辨认脚下和手边的输入',action:'在设置中逐一找到方向舵、左右或双轮刹车、停车刹车、油门、襟翼与升降舵配平的输入。先记住位置。',
      where:'搜索 RUDDER、BRAKES、PARKING BRAKE、THROTTLE、FLAPS 和 ELEVATOR TRIM。',why:'转动驾驶盘、脚蹬转向和减速用的输入不同。',check:'能说出自己设备上哪个输入转向、哪个减速，不用解除停车刹车试车。'},
    {title:'留好暂停和观察的办法',action:'在地面试一次暂停与恢复，确认能切换座舱视角。查看辅助选项，记下哪些输入由游戏帮忙。',
      where:'控制设置里找 PAUSE、FREELOOK 和 ZOOM，辅助设置里看当前启用项目。',why:'辅助功能会影响看到的反馈，别在连续操作中临时找按键。',check:'能回到驾驶位，确认仍停稳，并知道如何中断这次游戏练习。'}
  ],
  issues:[
    {id:'binding',symptom:'输入后没有反应',explain:'可能选错了当前配置，也可能焦点还在设置菜单或网页。',next:lockHint+'核对当前设备，用“按输入搜索”检查缺失和重复绑定，再在停机位单独试一次。'},
    {id:'axis',symptom:'驾驶盘反向或自己偏转',explain:'先分辨是移动方向相反，还是松手后仍有输入。',next:'一次只动一根轴，检查反向、回中和其他设备的同名绑定。键盘输入另查回中方式。'},
    {id:'start',symptom:'进入时已经在跑道上',explain:'所选的出发位置可能直接给了可起飞状态。',next:'回到自由飞行地图，选普通停机位，确认是双屏 G1000 版本。'}
  ],
  Practice:SetupPractice
}
