export const fields=[
  {name:'图一',heading:'北',north:0,runway:['9','27'],here:'A',exit:'B',turn:'右'},
  {name:'图二',heading:'东',north:-90,runway:['18','36'],here:'C',exit:'D',turn:'左前方'},
]

export const signs={
  位置牌:'看路口前的黑底黄字。沿黄线从停机位来到这块牌旁，A 表示脚下这条滑行道。',
  方向牌:'看黄底黑字的 B 和旁边的箭头。面向机头，右边的支路是 B，直行仍是 A。',
  等待线:'沿 A 靠近跑道，红底白字的 9–27 旁有四条黄线。先遇到两条实线，再是两条虚线。等待时整架飞机都要留在实线前。',
}

export const practice=[
  {
    question:'从停机位沿黄线来到路口，往哪走是 B？',
    choices:['右转到 B','直行到 B'],answer:'右转到 B',
    hint:'直行仍是 A。看 B 旁的黑箭头，它指向机头右侧。',
  },{
    question:'如果沿 A 直行，在跑道外等待，停在哪里？',
    choices:['机头停在虚线上','整架飞机留在实线前'],answer:'整架飞机留在实线前',
    hint:'从滑行道看，虚线比实线更远。机头到虚线就已经越过了实线。',
  },
]

export const transfer=[
  {
    question:'换一座机场，哪条支路是 D？',
    choices:['从 C 向右转入 D','从 C 向左前方转入 D'],answer:'从 C 向左前方转入 D',
    hint:'面向机头，D 从 C 向左前方分出。直行才会到 18–36 跑道等待线。',
  },{
    question:'你是怎么从牌面判断的？',
    choices:['C 是位置牌，D 的箭头指向左前方','D 是位置牌，C 指向左前方'],answer:'C 是位置牌，D 的箭头指向左前方',
    hint:'黑底的 C 标出所在滑行道。黄底的 D 配有斜箭头，指向左前方。',
  },
]
