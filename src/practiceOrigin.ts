import type { Mistake, MistakeCategory } from './mistakeBook'

const book='#/courses/mistakes/c172'
let origin:{hash:string;id:string;date:number;category:MistakeCategory|'';resolved:boolean}|undefined

export function rememberPracticeOrigin(hash:string,{id,date,resolved}:Mistake,category:MistakeCategory|'') {
  origin={hash,id,date,category,resolved}
}

export function getPracticeOrigin(hash:string):string|undefined {
  return origin?.hash===hash?book:undefined
}

// 错题本异步载入后再取走来源。离开本次往返就不再保留。
export function clearPracticeOrigin(hash:string) {
  if(hash!==origin?.hash && hash!==book && hash!=='#/courses/mistakes') origin=undefined
}

export function takePracticeOrigin() {
  const saved=origin
  origin=undefined
  return saved
}
