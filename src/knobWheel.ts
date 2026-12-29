// 每次抓取独立累计触控板的小位移。普通滚轮一次最多一格，反向时不抵扣旧余量。
export function knobWheel() {
  let distance=0
  return ({deltaY,deltaMode}:Pick<WheelEvent,'deltaY'|'deltaMode'>)=>{
    if(distance*deltaY<0) distance=0
    distance+=deltaMode===0 ? deltaY : 48*deltaY
    if(Math.abs(distance)<48) return 0
    const step=distance<0 ? 1 : -1
    distance=0
    return step
  }
}
