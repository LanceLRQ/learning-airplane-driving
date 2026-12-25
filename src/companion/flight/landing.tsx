import { useLayoutEffect, useRef, useState } from 'react'
import type { FlightLesson } from './course'
import { answers, contact, replays } from './landingModel'
import { RunwayView, WheelView } from './LandingViews'
import './landing.css'

export function LandingPractice() {
  const [index,setIndex]=useState(0)
  const [frame,setFrame]=useState(1)
  const [answer,setAnswer]=useState('')
  const [submittedFrame,setSubmittedFrame]=useState<number|null>(null)
  const heading=useRef<HTMLElement>(null)
  const feedback=useRef<HTMLDivElement>(null)
  const replay=replays[index]
  const current=replay.frames[frame-1]
  const missed=[replay.first && submittedFrame!==replay.first && '起点',answer!==replay.answer && '补练项'].filter(Boolean)
  useLayoutEffect(()=>{
    if (submittedFrame!==null) feedback.current?.scrollIntoView({block:'nearest'})
  },[submittedFrame])
  function show(i:number) {
    setIndex(i)
    setFrame(1)
    setAnswer('')
    setSubmittedFrame(null)
    heading.current?.focus({preventScroll:true})
    heading.current?.scrollIntoView({block:'start'})
  }
  return <div className="fl-landing">
    <div className="fl-landing-top">
      <strong ref={heading} tabIndex={-1} aria-live="polite">着陆回放 {index+1} / {replays.length}</strong>
      <span>KHQZ · 36 示意</span>
    </div>
    <RunwayView frame={current} index={frame}/>
    <div className="fl-landing-frames" role="group" aria-label="逐帧回看">
      {replay.frames.map((item,i)=><button key={i} aria-pressed={frame===i+1}
        aria-description={contact(item)+'。'+item.note} onClick={()=>setFrame(i+1)}>
        <WheelView frame={item}/>第 {i+1} 帧
      </button>)}
    </div>
    <p aria-live="polite"><strong>{contact(current)}</strong>{current.note}</p>
    <p>选中最早出现异常的一帧，再选补练项。全程正常可停在任一帧。</p>
    <div className="fl-landing-answers" role="group" aria-label="先补练什么">
      {answers.map(choice=><button key={choice} aria-pressed={answer===choice} onClick={()=>{
        setAnswer(choice)
        setSubmittedFrame(null)
      }}>{choice}</button>)}
    </div>
    <div className="fl-landing-actions">
      <button disabled={!answer} onClick={()=>{
        if (submittedFrame!==null) return show(index)
        setSubmittedFrame(frame)
        if (replay.first) setFrame(replay.first)
      }}>{submittedFrame!==null?'重做本组':'核对答案'}</button>
      <button onClick={()=>show((index+1)%replays.length)}>换一组</button>
    </div>
    <div ref={feedback} role="status" aria-label="着陆回放反馈">{submittedFrame!==null && <>
      <strong>{missed.length?'再看'+missed.join('、'):'判断正确'} · {replay.title}</strong>
      <p>{replay.first && '从第 '+replay.first+' 帧看起，先练'+replay.answer+'。'}{replay.why}</p>
      {replay.severe && <a className="course-link" href="#flight/goaround">补练继续进近还是复飞</a>}
    </>}</div>
  </div>
}

export const landing:FlightLesson={
  id:'landing',title:'拉平、接地与滑跑',goal:'看清接地前后的变化，找到最早的偏差',
  before:'在 MSFS 2024 选默认 C172 G1000。白天弱风，按 KHQZ 跑道 36 左航线接入。暂停时逐帧比较前窗和机轮，先看一遍正常着陆，再换组找差异。回游戏前展开详解，核对本局清单。',
  cues:['进近不稳就复飞','看远，缓拉，主轮先接地','轻放前轮，守中线再减速'],
  question:'最早的偏差出现在接地前还是接地后？看空速、姿态和方向，别只凭着陆轻重下结论。',
  steps:[
    {title:'先在暂停时找好操纵件',action:'从 36 最后进近接入。查游戏电子飞行包（EFB）的着陆和复飞检查单，核对襟翼、参考空速、辅助设置与操纵绑定。确认能手动接管。',
      where:'游戏里找出驾驶盘、黑油门、方向舵和脚刹。后面的位置图可切换视角。',why:'本课按 FAA《飞机飞行手册》第 9 章和 Cessna 172S NAV III 手册第 4 节讲正常着陆。游戏版本、操纵时机和清单差异未实测，不扣分。',check:'能不看副屏找到各项操纵。方向和刹车分得清，知道失稳时怎样复飞。'},
    {title:'在进近时确认可以继续',spot:'ias',action:'对照当前构型的参考空速读两次空速带。确认对正、下滑、空速和下降都稳定，跑道可用且已获游戏塔台着陆许可。',
      where:'看前窗、左座主飞行显示器（PFD）左侧的指示空速带和最新塔台消息。',why:'空速持续偏快可能使飞机在拉平后仍向前飘很远。图中停机读数只用来找位置。',check:'能说出本次构型、参考空速和预定接地区。进近不稳、跑道有冲突或听到复飞指令，按本局清单复飞。'},
    {title:'视线移向前方，留意边线变化',action:'固定驾驶位视角。接近道面时，视线从瞄准点逐渐移向跑道前方较远处，同时用余光看两侧边线。让机头方向与跑道一致，持续检查是否横移。',
      where:'前窗对照白色中线和机头。图中黄线是观察参照，游戏里用固定视角下的前方参照。',why:'越接近道面，两侧边线在视野里展开越快。一直盯着机头正下方容易错过姿态和方向变化。',check:'两侧边线大致对称地向外展开，中线没有持续往一侧移。若大幅修正仍无法稳定，及时复飞。'},
    {title:'平顺收油门，逐渐拉平',spot:'throttle',action:'贴近跑道时平顺向外拉黑色 THROTTLE，逐渐收到慢车。同时轻轻后拉驾驶盘，逐步抬起机头，让下降轨迹变平。根据下沉变化调整拉力，避免猛拉。',
      where:'左座正前方是驾驶盘。中央备用仪表下方、红色 MIXTURE 左侧是黑油门。先在暂停时找好，拉平时看窗外。',why:'拉平要减慢下沉。抬头太快可能重新升高，动作太晚又可能来不及减缓下沉。',check:'机头逐渐遮住更多近处道面，跑道仍清楚可见，下沉放慢。若持续飘浮、无法在预定区域安全接地，复飞，不要向前压盘硬落。'},
    {title:'保持方向，等主轮先着地',action:'保持慢车，随速度下降逐渐增加后拉量，维持略抬头的姿态，让飞机自然落下。继续用驾驶盘左右转动控制机翼，用方向舵脚蹬保持机头对正。',
      where:'前窗看跑道远处。侧面图中，座舱下方是左右主轮，发动机下方是前轮。游戏驾驶位通常看不到轮子。',why:'略抬头让两侧主轮先承重，避免前轮先撞地。听到一声轮响还不能确认已经贴地滑跑。',check:'主轮接地时机头仍略高，接着视景趋稳。若先碰地再明显离地，出现严重弹跳，立即按本局清单复飞，避免反复推拉。'},
    {title:'前轮轻落，继续用脚蹬守方向',spot:'heel',action:'确认主轮持续贴地，随减速平顺减小后拉，让前轮轻轻落下。始终看远处，机头向右偏就小量踩左舵，向左偏就踩右舵，接近对正时逐渐减小输入。',
      where:'左座脚舱内，方向舵脚蹬下部横条控制方向。此时脚尖避开上方刹车踏面。',why:'速度下降，方向舵的气动作用减弱。前轮着地后，脚蹬也能通过前轮转向帮助控向。',check:'前窗里露出更多路面。比较机头方向和中线位置，确认没有继续偏向一侧。若左右摆动，检查修正是否过大。'},
    {title:'按需均匀刹车，减到滑行速度',spot:'toe',action:'在前轮落稳、方向可控后，按需平顺压下两侧脚刹，保持直线减速。别拉 PARK BRAKE 停车刹车。不要为赶一个出口急刹或急转。',
      where:'左右脚蹬上部各有一块刹车踏面，图中标出左侧。无实体脚蹬时在游戏控制设置核对方向舵与机轮刹车的绑定。',why:'左右制动力不一致会使机头偏转。离开跑道前仍需持续操纵。',check:'标线经过的速度放慢，中线保持稳定。减到滑行速度后，按游戏指令找可用出口。单练可暂停复盘，落地后检查留到脱离并停稳后。'}
  ],
  issues:[
    {id:'float',symptom:'飘浮很久才接地',explain:'贴近跑道却迟迟没有触地，可能在进近时就已偏快。',next:'回看第 2 组第 1 帧，再练最后进近。比两次空速和本次构型的参考值，别只看中线。',revisit:'final'},
    {id:'late',symptom:'还没拉平就碰地',explain:'若边线快速展开时下沉仍没放慢，拉平可能偏晚。单凭接地声音无法确定原因。',next:'重练第 3 组，先比较前两帧机头与边线的变化，再说出何时开始缓和下沉。'},
    {id:'unstable',symptom:'进近失稳或严重弹跳',explain:'进近无法稳定，或接地后又明显跳起且姿态难控，应及时复飞，避免推机头追道面。',next:'回看第 3 组最后两帧，指出主轮何时离地。暂停核对本局复飞动作，再练加动力、稳姿态和分段减襟翼。',revisit:'goaround'},
    {id:'drift',symptom:'滑跑时偏离中线',explain:'主轮接地后仍要保持方向。修正过大或两侧脚刹用力不同都可能带来偏转。',next:'回看第 4 组最后两帧，先报中线相对黄线的移动方向。再对照脚蹬位置，分开练控向和均匀刹车。'},
    {id:'unclear',symptom:'没看清哪组轮先着地',explain:'驾驶位看不到机轮很正常。接地声和视景变化只是线索，没看清就保留疑问。',next:'重看第 1 组最后两帧，先在侧面图找主轮与前轮，再看前窗露出的道面如何变化。'}
  ],
  Practice:LandingPractice
}
