import { useLayoutEffect, useRef, useState } from 'react'
import type { FlightLesson } from './course'
import { compare, first, sequences } from './finalModel'
import { FinalView } from './FinalView'
import './final.css'

export function FinalPractice() {
  const [index,setIndex]=useState(0)
  const [answers,setAnswers]=useState(['','',''])
  const [checked,setChecked]=useState(false)
  const heading=useRef<HTMLElement>(null)
  const feedback=useRef<HTMLDivElement>(null)
  const second=sequences[index]
  const questions=compare(second)
  const missed=questions.filter((item,i)=>item.answer!==answers[i])
  useLayoutEffect(()=>{
    if (checked) feedback.current?.scrollIntoView({block:'nearest'})
  },[checked])
  function show(i:number) {
    setIndex(i)
    setAnswers(['','',''])
    setChecked(false)
    heading.current?.focus({preventScroll:true})
    heading.current?.scrollIntoView({block:'start'})
  }
  return <div className="fl-final">
    <div className="fl-final-title">
      <strong ref={heading} tabIndex={-1} aria-live="polite">两次扫视 · {index+1} / {sequences.length}</strong>
      <span>读数仅供比较</span>
    </div>
    <div className="fl-final-pair">
      <FinalView frame={first} near={false}/>
      <FinalView frame={second} near/>
    </div>
    <p>比较入口中线与机头黄线。再看左侧坡度灯（PAPI）和空速带。第二次相对下滑线在哪儿，空速怎么变？</p>
    {questions.map(({label,choices},i)=><div key={label} role="group" aria-label={label} className="fl-final-row">
      <strong>{label}</strong>
      {choices.map(choice=><button key={choice} aria-pressed={answers[i]===choice} onClick={()=>{
        setAnswers(answers.map((answer,j)=>i===j?choice:answer))
        setChecked(false)
      }}>{choice}</button>)}
    </div>)}
    <div className="fl-final-actions">
      <button disabled={answers.includes('')} onClick={()=>checked?show(index):setChecked(true)}>{checked?'重做本组':'核对答案'}</button>
      <button onClick={()=>show((index+1)%sequences.length)}>换一组</button>
    </div>
    <div ref={feedback} role="status" aria-label="进近判读">{checked && <>
      <strong>{missed.length?'再看'+missed.map(item=>item.label).join('、'):'判断正确'}</strong>
      {questions.map(item=><p key={item.label}>{item.why}</p>)}
    </>}</div>
  </div>
}

export const final:FlightLesson={
  id:'final',title:'最后进近',goal:'分别判断对正、高低和空速变化',
  before:'在 MSFS 2024 选默认 C172 G1000。白天弱风，按 KHQZ 跑道 36 左航线接入。先暂停，展开详解核对单练起点和构型。图中只练读趋势，不给出着陆许可或目标空速。',
  cues:['看中线和两侧边线','扫灯光、空速和下降趋势','核对构型、跑道和许可'],
  question:'中线往哪边移？灯光能说明什么？再看一次空速，进近还稳吗？',
  steps:[
    {title:'核对单练起点和接管条件',action:'在游戏电子飞行包（EFB）查 KHQZ 和到达跑道 36。若本局能从进近开始，进入后先暂停，核对位置、机头朝向、高度、空速、襟翼和动力。查辅助设置、自动驾驶状态与设备绑定，确认能手动接管。',
      where:'看游戏地图、前窗和左座主飞行显示器（PFD）。查塔台指令、天气和使用跑道。',why:'只选到达跑道不能保证每次都从同一段开始。暂停也不会自动配好飞机。',check:'再次进入能复现同一状态，飞机在机场南侧大致朝北，有足够时间稳住、核对和修正。对不上就换起点。'},
    {title:'不能复现时，从熟悉的航段接入',action:'优先接上节的 36 左航线。按游戏指令先飞到西侧下风边，向南飞，左窗确认跑道。检查交通，获准后向左转入向东的基线，再提前左转向北，逐渐改平对正。',
      where:'下风边看左窗，基线找左前方的 36 入口。把白色中线朝来机方向延长。',why:'从熟悉的位置接入，能给自己留出调整空速、准备构型和观察交通的时间。',check:'36 出现在前方。若近端是 18，方向正好相反。若本局换跑道或要求延长，按游戏指令处理，停用这组路线。'},
    {title:'提前按本机检查单准备着陆构型',spot:'flaps',action:'在进入最后进近前，查本局 EFB 的着陆前检查单。核对燃油、发动机设置和计划襟翼档位。先看当前空速是否满足放襟翼条件，再按清单移动白柄，配合驾驶盘和动力稳住飞机。',
      where:'面板右下方白色 WING FLAPS 手柄，左边有实际位置指示。对照 PFD 左侧空速带。',why:'襟翼改变升力和阻力，机头和空速都可能变化。手柄指向目标时，襟翼可能还在移动。',check:'指针到计划位置，姿态和空速重新稳定。按这套构型找参考空速。找不到适用条件就先暂停查清。'},
    {title:'对正后，比较中线和两条边线',spot:'attitude',action:'固定驾驶位视角，先看远端，再看近端中线，核对机头方向和风。例如无横风、机头与跑道平行时，若中线延长线在右，飞机在左。用小坡度向右协调转弯，快回到中线时提前转回跑道方向并改平。反向偏移时反过来做。',
      where:'窗外看 36 入口和边线，短看 PFD 中央姿态。图中黄线只标前窗中心，游戏里用固定视角的前方参照。',why:'固定视角才能比较两次位置。有风时机头朝向和飞过地面的路线可能不同。',check:'中线延长线重新对正，边线向两侧展开，入口不再横移。若已偏得太远，不要压大坡度硬追。'},
    {title:'读左侧四灯，判断相对下滑线的高低',action:'向跑道左侧扫一眼，数清 PAPI（精密进近坡度指示灯）的红白灯。两白两红表示在指示下滑线上。白多偏高，红多偏低。很快把视线移回跑道。',
      where:'从驾驶位看，36 入口附近左侧有一排四灯。红白同时出现时，白灯在外侧，红灯靠跑道。图中放大了灯光。游戏里若看不清，记录为未知。',why:'灯光只给出相对下滑线的位置，不能证明方向、空速或许可合适。',check:'能说出灯色和含义。若灯色不清，不凭跑道居中猜高低。保持操纵，结合外界、下降趋势和本局要求重新判断。'},
    {title:'看空速带，再把视线送回前窗',spot:'ias',action:'读指示空速，回看跑道，再读一次。和本次构型的参考空速比较。若空速在掉，先检查是否抬头过多或动力不足，别只顾拉住机头。',
      where:'PFD 左侧竖带黑窗是当前空速，单位 KIAS 表示以节计的指示空速。图里只截取局部。',why:'两次读数能显示变化方向。读数相同也可能一直高于或低于参考值。',check:'能分别说出变化方向和与参考值的差距。即使两白两红，也要继续扫空速。'},
    {title:'小量配合俯仰和动力',spot:'throttle',action:'若空速合适但稍偏低、下沉在加快，平顺加一点动力，同时调整俯仰守住空速。若稍偏高且空速合适，可小量减动力，配合俯仰。观察变化后再决定是否继续修正。',
      where:'面板下沿黑色 THROTTLE 油门，推入增大动力，拉出减小。看右屏左侧转速（RPM），再扫姿态与空速。',why:'俯仰和动力都会影响下降和空速。猛推机头追灯可能加速，只靠后拉抬头也可能丢空速。',check:'转速响应，偏差在缩小，空速没有继续跑偏。若要大幅或反复反向修正，重新判断是否还能稳定。'},
    {title:'带着依据作决定',spot:'vsi',action:'回看跑道、交通和游戏塔台信息。只有对正、高低、空速与下降都能稳住，构型和许可也符合本局要求，才继续进近并持续复查。难以稳定、发生冲突或收到复飞指令，就按本局清单和指令复飞。',
      where:'先看窗外，再短看 PFD 右侧当前高度和紧邻的升降率（VSI），核对高度变化。',why:'下降中高度减小很正常。升降率反映下降快慢，单靠它无法确定飞机在下滑线哪一侧。',check:'能说明继续或复飞的依据。网页里的“未知”只用于读图，操纵时不要等提示。单练到这里可暂停游戏再复盘。'}
  ],
  issues:[
    {id:'start',symptom:'每次起点都不同',explain:'只选到达机场，起始位置和飞机状态仍可能不同。',next:'暂停，逐项比对位置、朝向、高度、空速、构型和接管状态。无法复现就从熟悉的下风边接入。'},
    {id:'drift',symptom:'入口一直往一侧移',explain:'固定视角下，持续横移提示航迹可能偏离中线。',next:'回简报比较第 6、7 组。先说入口相对黄线往哪移，再核对视角、航向和风，确认航迹是否偏离。'},
    {id:'lights',symptom:'没看清坡度灯',explain:'场景、视角和能见度都可能影响灯光辨认。看不清不扣分。',next:'比较第 3 至 5 组。数清红白灯再报高低，分不清就选未知，别用空速代替灯光。'},
    {id:'speed',symptom:'灯光合适却没注意到掉速',explain:'PAPI 反映下滑位置，无法显示空速。',next:'重做前两组。先读两次空速带，再检查是否能从灯光看出差别。'},
    {id:'unstable',symptom:'反复修正仍稳不住',explain:'构型变化或修正幅度过大，都可能让飞机反复偏离。',next:'暂停回看构型变化和第一次偏差。下次提前准备，做小量修正。若无法稳定，按游戏清单复飞。'}
  ],
  Practice:FinalPractice
}
