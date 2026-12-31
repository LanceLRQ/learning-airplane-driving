import { clearColdNote, progressKey } from './progress'
import { backupRule, validateBackupRows, validateGraduationDates, type BackupRow } from './backupFormats'

type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'|'length'|'key'>
const app='learning-airplane-driving'
const version=1
const conflict='其他页面已更改记录，请重新选择文件并预览。'

export async function exportBackup(store:Store=localStorage) {
  const entries:BackupRow[]=[]
  for(let i=0;i<store.length;i++) {
    const key=store.key(i)
    if(!key || !backupRule(key)) continue
    const raw=store.getItem(key)
    if(raw===null) throw Error(conflict)
    entries.push([key,raw])
  }
  entries.sort(([a],[b])=>a.localeCompare(b))
  await validateBackupRows(entries)
  validateGraduationDates(entries)
  return JSON.stringify({app,version,entries})
}

export async function previewBackup(text:string,store:Store=localStorage) {
  let file
  try { file=JSON.parse(text) } catch { throw Error('无法解析备份 JSON 文件。') }
  if(file?.app!==app || file.version!==version) throw Error('备份来源或版本不受支持。')
  if(!Array.isArray(file.entries)) throw Error('备份文件缺少记录列表。')
  const entries:BackupRow[]=[],before=new Map<string,string|null>()
  let added=0,replaced=0
  for(const row of file.entries) {
    if(!Array.isArray(row) || row.length!==2 || typeof row[0]!=='string' || typeof row[1]!=='string' || before.has(row[0]))
      throw Error('备份记录格式有误或键名重复。')
    const [key,raw]=row
    if(!backupRule(key)) throw Error('备份含有未知记录键。')
    const old=store.getItem(key)
    before.set(key,old)
    entries.push([key,raw])
    if(old===null) added++
    else if(old!==raw) replaced++
  }
  const groups=await validateBackupRows(entries)
  validateGraduationDates(entries,key=>{
    const old=store.getItem(key)
    before.set(key,old)
    return old
  })
  return {entries,before,groups,added,replaced}
}

export function restoreBackup(plan:Awaited<ReturnType<typeof previewBackup>>,store:Store=localStorage) {
  const {before,entries}=plan
  const applied:BackupRow[]=[]
  try {
    for(const [key,old] of before) if(store.getItem(key)!==old) throw Error(conflict)
    // 先写缩小的值，逆序回退时也能逐项腾出还原需要的空间。
    const delta=([key,raw]:BackupRow)=>raw.length-(before.get(key)?.length??0)
    const changes=entries.filter(([key,raw])=>before.get(key)!==raw).sort((a,b)=>delta(a)-delta(b))
    for(const row of changes) {
      const [key,raw]=row
      if(store.getItem(key)!==before.get(key)) throw Error(conflict)
      store.setItem(key,raw)
      applied.push(row)
    }
    const expected=new Map([...before,...entries])
    for(const [key,raw] of expected) if(store.getItem(key)!==raw) throw Error(conflict)
  } catch(error) {
    let rollbackFailed=false
    for(const [key,raw] of applied.reverse()) {
      try {
        if(store.getItem(key)!==raw) continue
        const old=before.get(key)!
        if(old===null) store.removeItem(key)
        else store.setItem(key,old)
      } catch {rollbackFailed=true}
    }
    if(rollbackFailed) throw Error('浏览器阻止了回退。请保留备份文件，恢复存储权限后再核对记录。')
    if(error instanceof Error && error.message===conflict) throw error
    throw Error('存储空间不足或浏览器拒绝写入，已撤回本次恢复。')
  }
  if(applied.some(([key])=>key===progressKey)) clearColdNote(store)
}
