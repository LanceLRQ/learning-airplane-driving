import { classroomLevels, type ClassroomLevel } from './classroom'

export function ClassroomFilter({value,change,includeUninstalled=false}:{
  value?:ClassroomLevel
  change:(level?:ClassroomLevel)=>void
  includeUninstalled?:boolean
}) {
  return <select aria-label="课堂范围" value={value??''} onChange={e=>change(e.target.value as ClassroomLevel||undefined)}>
    <option value="">全部网页能力</option>
    {classroomLevels.filter(level=>includeUninstalled||level!=='未装').map(level=><option key={level}>{level}</option>)}
  </select>
}
