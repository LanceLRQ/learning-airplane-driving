import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Skyhawk } from '../../Skyhawk'
import type { FlightLesson } from './course'
import { initialTaxi, taxiInput } from './taxiModel'
import './taxi.css'

export function TaxiPractice() {
  const [state,setState]=useState(initialTaxi)
  const {heading,nearLine,stopped,feedback}=state
  const direction=heading===0?'对正':heading<0?'偏左':'偏右'
  const y=nearLine?(stopped?105:119):158
  return <div className="fl-taxi">
    <svg className="fl-taxi-map" viewBox="0 0 360 208" role="img"
      aria-label={`滑行俯视图，机头相对中线${direction}，${stopped?'已停稳':'慢速滑行'}。前方等待线近侧为双实线，远侧为双虚线。`}>
      <rect width="360" height="208" fill="#203c39"/>
      <path d="M79 0H281V208H79Z" fill="#101f29"/>
      <path d="M85 0H275V208H85Z" fill="#364653"/>
      <path d="M85 72H275M85 144H275M133 0V208M227 0V208" stroke="#2c3b46" fill="none"/>
      <path d="M91 0V208M95 0V208M265 0V208M269 0V208" stroke="#e7b75c" strokeWidth="1.5"/>
      <g fill="#86c6ed" stroke="#15262d" strokeWidth="2">
        {[22,102,182].map(cy=><g key={cy}><circle cx="75" cy={cy} r="3.5"/><circle cx="285" cy={cy} r="3.5"/></g>)}
      </g>
      <g fill="none" stroke="#ffcf69" strokeWidth="4">
        <path d="M97 19H263M97 27H263" strokeDasharray="13 6"/>
        <path d="M97 35H263M97 43H263"/>
        <path d="M180 0V13M180 49V208" strokeWidth="3"/>
      </g>
      <g fontSize="17" fontWeight="550" fill="#ffda8a">
        <text x="12" y="40">等待线</text>
        <path d="M68 34H82L97 43M184 201H266L286 181H301" stroke="#ffda8a" fill="none"/>
        <text x="308" y="187">中线</text>
      </g>
      <g transform={`translate(180 ${y}) rotate(${heading*15})`}>
        <g color="#eff6ff" transform="scale(.9)"><Skyhawk/></g>
        {!nearLine && !stopped && <path d="M0 -49V-86M-8 -77L0 -86 8 -77" stroke="var(--mint)"
          strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>}
      </g>
      <g fontSize="17" fill="var(--mint)" textAnchor="middle">
        <text x="39" y="125">{stopped?'已停稳':'慢滑'}</text>
        <text x="321" y="100">机头</text><text x="321" y="122">{direction}</text>
      </g>
    </svg>
    <div className="fl-pick" role="group" aria-label="滑行方向">
      <button disabled={stopped} onClick={()=>setState(taxiInput(state,'left'))}>轻踩左舵</button>
      <button disabled={stopped} onClick={()=>setState(taxiInput(state,'center'))}>脚蹬回中</button>
      <button disabled={stopped} onClick={()=>setState(taxiInput(state,'right'))}>轻踩右舵</button>
    </div>
    <div className="fl-taxi-stop">
      <button disabled={stopped} onClick={()=>setState(taxiInput(state,'brake'))}>双轮刹车</button>
      <button onClick={()=>setState(taxiInput(state,'reset'))}><RotateCcw/>复位</button>
    </div>
    <p role="status">{feedback}</p>
  </div>
}

export const taxi:FlightLesson={
  id:'taxi',title:'地面滑行',goal:'用脚蹬跟住中线，在等待线前停稳',
  before:'选晴朗微风的白天和游戏中有塔台管制的机场，按清单完成启动。先在虚构场地练纠偏和停车，路线和许可看游戏。',
  cues:['核对许可和周围，慢起步试刹车','看中线远端，轻踩脚蹬，及时回中','路口前收油刹停，核对许可再走'],
  question:'停稳再回想，脚蹬能修正方向，双轮刹车能平稳停下吗？',
  steps:[
    {title:'分清手上和脚下的方向',spot:'heel',action:'保持停车刹车锁定。先转驾驶盘，再单独试左右方向舵。看脚蹬前后错动，最后让它们回到齐平。',
      where:'驾驶盘（YOKE）下方有一对脚蹬。看下部横杆，控制设置里找 RUDDER。',why:'转动驾驶盘控制副翼。C172 在地面靠方向舵脚蹬联动前轮，滑动时踩左向左，踩右向右。',check:'能让左右脚蹬分别前移。用键盘时先确认回中方法，松键后也要看脚蹬位置。'},
    {title:'找到行进中用的刹车',spot:'toe',action:'辨认脚蹬上缘。脚尖压上缘才是刹车，直线减速时两边均匀压。没有实体脚蹬就先找双轮刹车绑定。',
      where:'图中标出左脚尖刹车，右边位置对称。设置里找 BRAKES。',why:'左右主轮可分别制动。只压一边会让飞机向那边偏，跟中线时脚尖别一直压着。',check:'能区分方向舵和刹车输入，并知道要怎样完全松开刹车。'},
    {title:'看清周围再解除驻车',spot:'brake',action:'在游戏里确认滑行许可和路线，左右扫视，检查前方、两侧翼尖和机尾附近。保持双轮刹车，按游戏提示解除停车刹车。',
      where:'左座驾驶盘下方、脚蹬上方的 PARK BRAKE 手柄。',why:'停车刹车用来保持静止，滑行中正常减速用脚尖刹车。',check:'停车刹车已解除，脚刹仍能让飞机停住。路线不清或周围有障碍就先别动。'},
    {title:'刚滚动就试刹车',spot:'throttle',action:'松开双轮刹车。若还没动，缓缓加一点油门。刚开始滚动就收小油门，轻压双轮刹车试停。',
      where:'面板下部黑色 THROTTLE，旁边红色的是混合比手柄。',why:'先在低速确认能停下来。滑得太快时先收小油门，避免带着刹车加油门。',check:'看窗外地面标线向后移动、变慢、停住。制动无效或明显偏转就暂停游戏排查。'},
    {title:'抬眼看远，脚下轻修',spot:'heel',action:'确认前方仍畅通再慢慢起步。看黄线远端，余光比较近处中线。机头开始向左偏，就轻踩右舵，接近对正时逐渐回中。',
      where:'看前风挡外黄线延伸的方向，同时留意两边翼尖余量。',why:'左座视线偏离机身中心。只盯近处的线，容易追着偏差左右来回踩。',check:'机头不再向一边偏，中线在视野里的位置逐渐稳定。若越修越忙，先减速停下。'},
    {title:'路口前停稳再核对',spot:'toe',action:'提前收小油门，平稳压双轮刹车，在路口前停下。遇到跑道等待线，让整架飞机留在第一条黄实线之前。',
      where:'从滑行道靠近，先看到两条横向黄实线，再看到两条黄虚线。',why:'能看见跑道或黄线延伸到对面，都不代表获准进入或穿越跑道。',check:'确认停稳，保持制动并暂停游戏，再回看本课。核对游戏中的标牌、路线和许可，未获准不越线。'}
  ],
  issues:[
    {id:'no-turn',symptom:'踩了脚蹬仍不转',explain:'停着时飞机不会原地转。若已慢慢滚动，先看动的是驾驶盘、脚尖刹车，还是整块脚蹬。',next:'停稳后检查 RUDDER 绑定和方向舵辅助。确认脚蹬能前后错动，再在许可范围内慢滑，单独轻踩一侧看机头。'},
    {id:'brake-drag',symptom:'松开刹车仍像被拖住',explain:'停车刹车可能还锁着，也可能是脚尖一直压住上缘，或刹车轴松开时仍有输入。',next:'先收油停稳，别加大油门硬拖。核对 PARK BRAKE 和左右刹车轴，松脚后检查输入是否归零，留意反向或重复绑定。'},
    {id:'weave',symptom:'越修越偏，左右蛇行',explain:'速度太快、只看近处或脚蹬回中太晚，都会让机头越过中线，再追向另一侧。',next:'停稳后先试回中。下次慢一些，看远端，每次只轻修一下，观察偏转趋势。总偏同一侧时也查两边刹车是否都松开。'},
    {id:'hold',symptom:'不知道该停在哪条线前',explain:'从滑行道向跑道靠近时，等待线的双实线在你这侧。机头伸到虚线处就已经越线。',next:'下次更早收油，给机头留足余量，在第一条实线前停稳。对照游戏里的许可和路口标牌，拿不准就保持停止。'}
  ],
  Practice:TaxiPractice
}
