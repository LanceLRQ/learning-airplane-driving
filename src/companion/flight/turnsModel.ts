type State={
  mode:'转弯'|'高度'
  index:number
  phase:'直飞'|'进入'|'接近'|'完成'
  feedback:string
}

export const initialTurn:State={mode:'转弯',index:0,phase:'直飞',feedback:''}

const samples=[[3580,3540,3500],[3420,3460,3500],[3500,3500,3500]]
const hold=['保持坡度','改平机翼']
const phases={
  直飞:{choices:['向左滚转','向右滚转'],question:'手动转到预选航向，往哪边转角度更小？'},
  进入:{choices:hold,question:'刚建立浅坡度，离目标还有一段。接下来呢？'},
  接近:{choices:hold,question:'当前航向正逼近预选值。现在怎么做？'},
  完成:{choices:['再练一次'],question:'两翼已经回平。比较黑底读数和青色预选值。'}
}

function degrees(angle:number) {
  return String((angle+360)%360).padStart(3,'0')+'°'
}

export function turnView({mode,index,phase}:State) {
  const heightQuiz=mode==='高度'
  // 以北为零，向右为正。分帧演示跨北时的短弧。
  const direction=index===0?1:-1
  const target=heightQuiz?0:direction*10
  const course=heightQuiz?0:direction*({直飞:-10,进入:-10,接近:5,完成:10}[phase])
  const bank=phase==='进入'||phase==='接近'?direction*10:0
  return {
    heading:course===0?'360°':degrees(course),selected:degrees(target),
    bank,course,target,heights:samples[heightQuiz?index:2],
    ...heightQuiz?{choices:['正在爬升','高度不变','正在下降'],question:'从左到右看三次实际高度读数，飞机在怎样飞？'}:phases[phase]
  }
}

export function turnInput(state:State,input:string):State {
  const {mode,index,phase}=state
  if (input==='复位'||input==='转弯') return initialTurn
  if (input==='高度') return {...initialTurn,mode:input}
  if (input==='换情景') return {...initialTurn,mode,index:(index+1)%(mode==='高度'?samples.length:2)}
  if (input==='再练一次') return {...initialTurn,index}

  if (mode==='高度') {
    const [first,,last]=samples[index]
    const answer=first>last?'正在下降':first<last?'正在爬升':'高度不变'
    const feedback=input===answer?
      `判断正确。从 ${first} 到 ${last} 英尺，${answer}。机翼水平也可以爬升或下降。`:
      '再比较相邻两次读数。只看最后一次高度或机翼是否水平，无法判断升降。'
    return {...state,feedback}
  }

  const side=index===0?'右':'左'
  if (phase==='直飞') {
    if (input!=='向'+side+'滚转') return {...state,feedback:`再看罗盘。向${side}跨过正北只需转 20°，360° 和 000° 都指北。`}
    return {...state,phase:'进入',feedback:`向${side}滚转，配合方向舵。坡度刚建立，实际航向还在原读数附近。预选值不会替你转弯。`}
  }
  if (phase==='进入') {
    if (input!=='保持坡度') return {...state,feedback:'此时改平过早。稳住浅坡度，别继续加大，留意航向变化。'}
    return {...state,phase:'接近',feedback:`坡度不变，机头继续向${side}转，航向已跨过正北。保持高度还要看空速和俯仰。`}
  }
  if (input!=='改平机翼') return {...state,feedback:'再保持就容易转过头。改平也需要时间，别等两个读数完全相同。'}
  return {...state,phase:'完成',feedback:`向${index===0?'左':'右'}轻转驾驶盘，配合方向舵，回平就收住输入。航向稳定，高度也保持住了。`}
}
