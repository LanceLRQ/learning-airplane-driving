import { readSession, saveSession, type Session } from './session'

// 在同一文档切换任务时保留未能写入的进度，刷新后重新读取本机记录。
let temporary:ReturnType<typeof readSession>|undefined

export function currentSession() {
  return temporary ?? readSession()
}

export function updateSession(session:Session,base:Session,warning:string) {
  const result=saveSession(session,base,warning)
  temporary=result?{session,warning:result}:undefined
  return result
}
