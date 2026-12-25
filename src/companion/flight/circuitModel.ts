export const results={
  direct:'直接着陆',again:'复飞后再进近并着陆',goaround:'复飞后结束',interrupted:'中途结束',unclear:'没看清'
}
export const reasons={
  unstable:'主动复飞 · 进近失稳',conflict:'主动复飞 · 跑道冲突',other:'主动复飞 · 其他原因',
  ordered:'按塔台指令复飞',unclear:'没看清复飞依据'
}
export const shutdowns={yes:'已回停机位并关车',no:'未完成回位关车',unclear:'没看清是否关车'}

export type CircuitProgress={
  result:''|keyof typeof results
  reason:''|keyof typeof reasons
  shutdown:''|keyof typeof shutdowns
}
export const initialCircuit:CircuitProgress={result:'',reason:'',shutdown:''}

export function changeResult(previous:CircuitProgress,result:CircuitProgress['result']):CircuitProgress {
  // 复飞后接着练，保留前次决定。换了结局就重新确认关车。
  const reason=result==='goaround'||result==='again'?previous.reason:''
  return {result,reason,shutdown:''}
}

export function circuitStatus({result,shutdown}:CircuitProgress) {
  if (!result) return '结果未核对'
  if (result==='goaround') return '只练到复飞'
  if (result==='interrupted'||result==='unclear') return results[result]
  return shutdown==='yes'?'整圈完成':shutdown==='no'?'尚未关车':'关车未核对'
}

export function validCircuit(value:unknown):value is CircuitProgress {
  if (!value || typeof value!=='object') return false
  const {result,reason,shutdown}=value as Record<string,unknown>
  return (result==='' || typeof result==='string' && Object.hasOwn(results,result)) &&
    (reason==='' || (result==='goaround'||result==='again') && typeof reason==='string' && Object.hasOwn(reasons,reason)) &&
    (shutdown==='' || (result==='direct'||result==='again') && typeof shutdown==='string' && Object.hasOwn(shutdowns,shutdown))
}
