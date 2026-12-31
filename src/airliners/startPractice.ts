export type StartEntry={text:string;choice?:number;read?:string;action?:boolean}

export function checkStart(history:StartEntry[],answer:number,restored:boolean,checks:readonly (readonly [string,string,...unknown[]])[]) {
  const judgments=history.filter(entry=>entry.choice!==undefined)
  const first=judgments[0]?.choice
  const choice=judgments.at(-1)?.choice
  // 修正后只看最后一次变位之后取得的读数。气源恢复与重新请求之间的读数仍保留在记录里。
  const lastAction=history.map(entry=>entry.action).lastIndexOf(true)
  const readings=history.slice(lastAction+1).map(entry=>entry.read)
  const missing=checks.filter(([id])=>!readings.includes(id)).map(([,label])=>label)
  const issue=choice===undefined
    ?missing.length?'初查未取得读数 · '+missing.join('、'):'没有选择起点原因。'
    :choice!==answer?'所选原因和初查读数不符。'
    :!restored||lastAction<0?'右发仍未带转。'
    :missing.length?'带转后未复读 · '+missing.join('、'):''
  return {issue,first,choice}
}
