import { Gauge, Search } from 'lucide-react'

export const topics=[
  {hash:'#atlas',title:'控件图鉴',summary:'按中文、铭牌或外观找位置',icon:Search},
  {hash:'#g1000',title:'G1000 读屏',summary:'读发动机仪表、频率和预选值',icon:Gauge}
] as const
