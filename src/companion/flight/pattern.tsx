import { useRef, useState } from 'react'
import type { FlightLesson } from './course'
import { challenges, choices, legs } from './patternModel'
import { CockpitView, PatternMap } from './PatternViews'
import './pattern.css'

const questions=['飞机位置','跑道方向','下一段方向']

export function PatternPractice() {
  const [quiz,setQuiz]=useState(false)
  const [index,setIndex]=useState(2)
  const [left,setLeft]=useState(true)
  const [answers,setAnswers]=useState(['','',''])
  const [checked,setChecked]=useState(false)
  const heading=useRef<HTMLElement>(null)
  const leg=(quiz?challenges:legs)[index]
  const correct=[leg.position,leg.side,leg.next]
  const missed=questions.filter((_,i)=>answers[i]!==correct[i])
  const summary=`${leg.position}，跑道在${leg.side}，下一段${leg.next}。`
  function show(practice:boolean,i:number) {
    if (quiz && practice) {
      heading.current?.focus({preventScroll:true})
      heading.current?.scrollIntoView({block:'start'})
    }
    setQuiz(practice)
    setIndex(i)
    setLeft(practice || (i>0 && i<legs.length-1))
    setAnswers(['','',''])
    setChecked(false)
  }
  const map=<PatternMap leg={leg} left={left}/>
  return <div className="fl-pattern">
    <div className="fl-pattern-tools">
      <div className="fl-pick" role="group" aria-label="航线练习">
        <button aria-pressed={!quiz} onClick={()=>show(false,2)}>对照图</button>
        <button aria-pressed={quiz} onClick={()=>show(true,0)}>辨认练习</button>
      </div>
      <strong ref={heading} tabIndex={-1} aria-live="polite">跑道 {leg.runway} · 机头朝{leg.heading}</strong>
    </div>
    {!quiz && <div className="fl-pattern-legs" role="group" aria-label="航段">
      {legs.map((item,i)=><button key={item.name} aria-pressed={i===index} onClick={()=>show(false,i)}>{item.name}</button>)}
    </div>}
    <div className={quiz?'fl-pattern-question':'fl-pattern-pair'}>
      {!quiz && map}
      <div>
        <div className="fl-pick" role="group" aria-label="驾驶位视角">
          <button aria-pressed={!left} onClick={()=>setLeft(false)}>前窗</button>
          <button aria-pressed={left} onClick={()=>setLeft(true)}>左窗</button>
        </div>
        <CockpitView leg={leg} left={left}/>
      </div>
    </div>
    {!quiz?<div className="fl-pattern-why" aria-live="polite">
      <strong>{leg.position} · 跑道在{leg.side}</strong>
      <p>{leg.why}</p>
    </div>:<>
      <div className="fl-pattern-answers" aria-label="以机头为准判断跑道方向" role="group">
        {questions.map((label,i)=><div role="group" aria-label={label} key={label}>
          <strong>{label}</strong>
          <div>{choices[i].map(choice=><button key={choice} aria-pressed={answers[i]===choice} onClick={()=>{
            setAnswers(answers.map((answer,j)=>j===i?choice:answer))
            setChecked(false)
          }}>{choice}</button>)}</div>
        </div>)}
      </div>
      <div className="fl-pattern-actions">
        <button disabled={answers.includes('')} onClick={()=>{
          if (checked) return show(true,index)
          setLeft(true)
          setChecked(true)
        }}>
          {checked?'重做本题':'核对答案'}
        </button>
        <button onClick={()=>show(true,(index+1)%challenges.length)}>换一题</button>
      </div>
      <div className="fl-pattern-result">
        <div role="status">{checked && <>
          <strong>{missed.length?'再看'+missed.join('、'):'判断正确'}</strong>
          <p>{summary}{leg.why}</p>
        </>}</div>
        {checked && map}
      </div>
    </>}
  </div>
}

export const pattern:FlightLesson={
  id:'pattern',title:'认跑道与起落航线',goal:'从驾驶位认出自己在跑道哪一侧',
  before:'在 MSFS 2024 选默认 C172 G1000，搜索 KHQZ。先用白天弱风场景，对照跑道 36 的左航线。18 只练反向辨认。图示不按比例，若本局方向或许可不同，暂停核对。',
  cues:['核对跑道、航线和许可','先看机头，再找跑道','转弯前扫视，提前改平对正'],
  question:'你在哪一段找到跑道？机头朝哪边，跑道在哪扇窗外，下一段往哪飞？',
  steps:[
    {title:'在游戏里找到 KHQZ',action:'在自由飞行的地图搜索 KHQZ，核对机场名 Mesquite Metro 和美国得克萨斯州。选作出发机场，选默认 C172 Skyhawk（G1000）。先用白天、晴朗、弱风场景。',
      where:'放大机场，按指北标志把地图转到北朝上。找一条近南北向的跑道，核对西侧平行滑行道和南北停机坪。',why:'18 和 36 标在同一条跑道的两端。号码表示从这一端开始飞的大致方向，所以朝北的 36 写在南端。',check:'能从南向北指出 36 的方向。若搜不到机场或布局不同，先核对游戏场景，只用网页练认方向。'},
    {title:'核对本局能否照图练',action:'在停机位或暂停时查本局风向、使用跑道、航线方向、高度和管制指令。确认游戏里能切换驾驶位前窗与左窗，练一次看侧窗再回正。',
      where:'看游戏机场资料、塔台消息和当前设备的视角绑定。',why:'左航线指依次向左转。图里按无风简化，游戏里的风会让实际航迹偏离机头。示意线不给出转弯点和许可。',check:'本局允许按 36 左航线练习再继续。若改用 18、要求延长某段或信息不清，按游戏指令处理，先停用这条示意路线。'},
    {title:'起飞边 · 从 36 向北飞离',spot:'hsi',action:'按游戏检查单完成起飞准备，分别核对进入跑道和起飞许可。对正 36，按已练过的起飞和爬升步骤离地，选远处参照保持跑道延长线方向。',
      where:'前窗看远处。扫一眼左座主飞行显示器（PFD）下方罗盘（HSI）正上方的当前航向。',why:'号码只表示大致朝向，不能把 36 当成精确航向。飞机越过北端，跑道就落在身后。',check:'机头大致朝北，稳定爬升，空速合适。按本局要求确认高度、交通和允许转弯的条件。'},
    {title:'侧风边 · 左转向西',spot:'attitude',action:'确认左侧和前方没有冲突。轻向左转驾驶盘并配合脚蹬，建立浅坡度。接近目标方向就协调回平，继续核对空速和高度。',
      where:'先看窗外，再短看 PFD 中央的姿态和下方的实际航向。转平后从左窗略向后找跑道。',why:'在机场北面向西飞，跑道逐渐移到左后方。侧风边是航段名，实际风向另看本局天气。',check:'机翼回平，机头大致朝西，航迹与跑道近乎垂直。看不清就先维持操纵，切勿持续扭头找跑道。'},
    {title:'下风边 · 左转向南，保持平行',action:'按指令扫视再左转，接近与跑道平行时改平。用前方参照保持方向，间歇看左窗，比较两次跑道与机身的相对位置。按本局计划和检查单准备进近。',
      where:'左窗里找整条长跑道，再核对靠近自己的停机坪和南端的 36 入口。',why:'朝南时东在左手。飞机在西侧，左窗朝东。换成 18 的左航线，下风边在东侧，朝北飞时左窗朝西。',check:'36 下风边与着陆方向相反。跑道在左侧，距离没有持续拉开或缩短，空速和高度符合计划。'},
    {title:'基线 · 左转向东，找中线延长线',action:'确认本局允许转弯，检查最后进近方向的交通。按计划转向东并改平，配合俯仰和动力控制下降与空速，留意与中线延长线的距离。',
      where:'从左窗稍向前看 36 入口，把白色中线朝自己这边想象延长。',why:'飞机一边向东飞一边需要留出左转空间。等穿过延长线再转，容易飞过头。',check:'能指出 36 入口和准备转入的方向。若塔台要求继续下风边，按指令延长，不照图抢转。'},
    {title:'最后进近 · 左转向北对正 36',spot:'ias',action:'确认航迹和交通允许，提前开始协调左转。接近跑道方向时改平，让机身的飞行轨迹对准中线延长线。交替核对横向偏移、高低、空速和许可。',
      where:'前窗看近端 36、白色中线和两侧边线，短看 PFD 左侧指示空速。',why:'跑道在前方也可能偏离中线。观察边线是否对称、中线是否持续向一侧滑动，另查下滑趋势和空速。',check:'方向稳定后仍须确认进近条件。若越过中线、难以稳定或发生冲突，不用大坡度硬追，按游戏检查单和指令复飞。暂停后再回顾。'}
  ],
  issues:[
    {id:'ends',symptom:'分不清 18 和 36',explain:'号码写在进入这一方向的近端。36 从南向北，18 从北向南。',next:'回到对照图，先点最后进近，再点起飞边。两次机头都朝北，跑道从前方移到身后。'},
    {id:'side',symptom:'把左窗当成地图左边',explain:'地图一直北朝上，左手方向会随机头改变。',next:'重做辨认练习的前两题，先报机头方向，再指出左手方向和飞机所在的一侧。'},
    {id:'lost',symptom:'没看清跑道',explain:'下风边前窗看不见跑道，侧窗也可能被机翼或窗框遮住。',next:'暂停后核对视角绑定。在对照图选下风边，先看前窗，再切左窗，找到跑道和近处停机坪。'},
    {id:'late',symptom:'转完已经穿过中线',explain:'从基线转入最后进近需要空间，风也会改变地面航迹。',next:'在基线图里把中线延长，指出开始转弯和回平要留的空间。游戏中若无法稳定，按指令和检查单复飞。'}
  ],
  Practice:PatternPractice
}
