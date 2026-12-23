type Runway='09'|'27'
type Departure={wind:'090'|'270';runway:Runway|null;feedback:string}

export const initialDeparture:Departure={
  wind:'090',runway:null,feedback:'风袋大口朝东，细尾飘向西。选哪条跑道能让机头迎风？'
}

// 两题都假设风沿跑道吹，风向和跑道方向使用同一基准。
export function departureInput(state:Departure,input:Runway|'switch'|'reset'):Departure {
  if (input==='reset') return initialDeparture
  if (input==='switch') return state.wind==='270'?initialDeparture:{
    wind:'270',runway:null,feedback:'风袋大口朝西，细尾飘向东。现在选哪条跑道能让机头迎风？'
  }
  const direction=input==='09'?'09 从西端向东':'27 从东端向西'
  const headwind=state.wind===input+'0'
  return {wind:state.wind,runway:input,feedback:direction+(headwind?
    '，风迎面吹来，是逆风。游戏中仍要核对指定跑道和许可。':
    '，风从机尾吹来，是顺风。试试另一端，让机头朝向来风。')}
}
