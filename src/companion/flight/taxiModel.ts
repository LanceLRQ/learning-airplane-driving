// heading 只表示示意图上的偏转档位，不对应游戏中的角度或按键次数。
export const initialTaxi={
  heading:-1,nearLine:false,stopped:false,
  feedback:'慢速滑行，机头偏左。试试哪边脚蹬能让机头对正黄线。'
}

export function taxiInput(state:typeof initialTaxi,input:'left'|'right'|'center'|'brake'|'reset') {
  if (input==='reset') return initialTaxi
  if (state.stopped) return state
  if (input==='brake') return {...state,stopped:true,feedback:state.nearLine?
    '已停稳，整机留在双实线前。核对游戏许可，未获准不越线。':
    '已提前停稳。双轮刹车能减速，却不会把机头带回中线。复位后再试。'}
  if (state.nearLine) return {...state,feedback:'已接近等待线。脚蹬管方向，先收油门，用双轮刹车停稳。'}
  if (input==='center') return state.heading===0?
    {...state,nearLine:true,feedback:'脚蹬回中，沿中线接近等待线。已收油门，怎么在线前停稳？'}:
    {...state,feedback:'脚蹬回中了，机头仍偏'+(state.heading<0?'左':'右')+'。回中不会自动对正，试试小量反向修正。'}
  const heading=Math.max(-2,Math.min(2,state.heading+(input==='left'?-1:1)))
  if (heading===state.heading) return {...state,feedback:'已到图示的最大偏转。试着轻踩'+(heading<0?'右舵':'左舵')+'，让机头转回中线。'}
  const side=heading<0?'左':'右'
  const feedback=heading===0?'机头对正了。继续踩会转过头，试着让脚蹬回中。':
    state.heading===0?'机头偏'+side+'了。对正后还在踩，就容易修过头。':
    Math.abs(heading)===2?'机头向'+side+'偏得更远了。看黄线远端，换另一边轻踩。':
    '机头仍偏'+side+'，但偏差已经变小。接近对正时准备回中。'
  return {...state,heading,feedback}
}
