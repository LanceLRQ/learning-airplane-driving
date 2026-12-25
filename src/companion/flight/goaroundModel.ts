export const decisions=['可继续进近','应复飞','资料不足'] as const
export const reasons=['跑道有冲突','条件均满足','进近已失稳','收到复飞指令','缺少许可信息'] as const

export const views={
  clear:'中线居中，跑道可用。空速和下降稳定，构型就绪。',
  occupied:'中线居中，车辆正在横穿跑道。空速和下降稳定，构型就绪。',
  unstable:'持续偏离中线，跑道可用。空速持续掉、下沉加快，大幅修正仍稳不住。'
}
type Scenario={
  view:keyof typeof views
  tower:string
  decision:typeof decisions[number]
  reason:typeof reasons[number]
  why:string
}

const cleared='Cleared to land · 允许着陆'
export const scenarios:Scenario[]=[
  {view:'clear',tower:cleared,decision:'可继续进近',reason:'条件均满足',
    why:'已获着陆许可，跑道可用，进近稳定且构型合适。可以继续观察，条件一变就要重新判断。飞行员仍可主动复飞。'},
  {view:'clear',tower:'Go around · 复飞',decision:'应复飞',reason:'收到复飞指令',
    why:'前窗和上一题一样，塔台却要求复飞。按最新指令复飞，不能沿用先前的着陆许可。'},
  {view:'occupied',tower:cleared,decision:'应复飞',reason:'跑道有冲突',
    why:'车辆还在跑道上，已有着陆许可也要复飞。不要押注它能及时离开。'},
  {view:'unstable',tower:cleared,decision:'应复飞',reason:'进近已失稳',
    why:'偏差在扩大，空速下降、下沉加快且难以修正。进近已严重失稳，立即复飞，别用大坡度追中线。'},
  {view:'clear',tower:'题目未提供最新通话',decision:'资料不足',reason:'缺少许可信息',
    why:'只凭画面无法知道是否获准着陆。“资料不足”仅供暂停读题。游戏中核实许可，无法确认安全着陆条件就复飞，别边下降边等。'}
]
