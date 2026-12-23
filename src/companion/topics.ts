import { Gauge, Search, Signpost, Zap } from 'lucide-react'

export const topics=[
  {hash:'#atlas',title:'控件图鉴',summary:'按中文、铭牌或外观找位置',icon:Search},
  {hash:'#g1000',title:'G1000 读屏',summary:'读发动机仪表、频率和预选值',icon:Gauge},
  {hash:'#systems',title:'系统实验',summary:'看懂双屏供电、供油与点火',icon:Zap},
  {hash:'#taxi',title:'滑行识图',summary:'辨认滑行道标牌和等待位置',icon:Signpost}
] as const

export function issueTopic(id:string) {
  if (id==='red') return {hash:'#atlas/red',label:'对照两个红色手柄'}
  if (['cross','oil-location','moved'].includes(id)) return {hash:'#g1000',label:'练习读 G1000 发动机仪表'}
  if (['dark','mfd'].includes(id)) return {hash:'#systems',label:'做一次双屏供电实验'}
  if (['rpm-drop','crank'].includes(id)) return {hash:'#systems/engine',label:'做一次供油与点火实验'}
}
