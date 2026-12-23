import type { Chapter } from './basics'

export type KnowledgeQuestion = {
  id: string
  chapter: Chapter
  prompt: string
  choices: readonly [string,string,string]
  answer: 0|1|2
  why: string
}

export const questions: readonly KnowledgeQuestion[] = [
  {
    id:'wing-view', chapter:'structure',
    prompt:'从 C172 机头斜上方朝机尾看，画面右边、靠近翼尖的机翼后缘有一块活动面。它叫什么？',
    choices:['右翼的副翼','左翼的副翼','左翼的襟翼'], answer:1,
    why:'飞机的左右按驾驶员面朝机头时来分。迎面看飞机，画面右边是左翼。沿后缘找，靠翼尖的是副翼，靠机身的是襟翼。',
  },
  {
    id:'tail-surface', chapter:'structure',
    prompt:'转到 C172 机尾，看到横向伸出的两片尾翼。拉动驾驶盘时，它们后面跟着动的部分叫什么？',
    choices:['垂直尾翼后缘的方向舵','水平尾翼前部的安定面','水平尾翼后缘的升降舵'], answer:2,
    why:'水平尾翼前部是固定的水平安定面，后缘活动的部分叫升降舵。再往上看，竖起来的尾翼后缘才是方向舵。',
  },
  {
    id:'wheel-brakes', chapter:'structure',
    prompt:'从正面看 C172，机头下有一个前轮，座舱两侧各有一个主轮。给这三个轮子标注用途，哪一组标对了？',
    choices:['前轮转向，两个主轮有刹车','前轮转向，三个轮子都有刹车','主轮转向，只有前轮有刹车'], answer:0,
    why:'前轮可以左右转动，帮助飞机在地面转向。找刹车时要看座舱两侧，左右主轮的内侧各装着一套刹车。',
  },
  {
    id:'level-balance', chapter:'forces',
    prompt:'在无风的四力示意中，双翼水平，推力水平向前。飞机保持匀速直线平飞，水平方向的两根箭头该怎么画？',
    choices:['推力大于阻力','推力小于阻力','推力与阻力相等'], answer:2,
    why:'飞机已经在向前飞。保持速度和方向不变时，前后的力正好抵消，所以推力和阻力的箭头等长、方向相反。',
  },
  {
    id:'wing-angle', chapter:'forces',
    prompt:'保持翼弦水平。飞机相对空气从水平向前飞，改为沿向下倾斜 5° 的直线飞。迎角怎样变化？',
    choices:['迎角仍是 0°','迎角减小了 5°','迎角增大了 5°'], answer:2,
    why:'迎角要对照翼弦和相对气流。飞行路线向下倾斜后，迎面气流斜向后上方，水平的翼弦和气流之间就有了 5° 夹角。',
  },
  {
    id:'stall-lift', chapter:'forces',
    prompt:'在升力实验中保持空速不变，把迎角从升力最大处再调大一点。气流开始大范围脱离翼面，升力会怎样？',
    choices:['升力继续随迎角增大','升力减小，仍有部分升力','升力立刻降到零'], answer:1,
    why:'超过临界迎角后，翼面上大范围的气流分离会让升力下降。失速时仍可能有升力，示意图中能看到升力箭头变短。',
  },
  {
    id:'roll-input', chapter:'controls',
    prompt:'从机尾向前看，右副翼后缘上翘，左副翼后缘下偏。左座的同学刚才做了哪个动作？',
    choices:['向右转驾驶盘','向左转驾驶盘','向下放襟翼手柄'], answer:0,
    why:'从机尾看，左右和飞行员一致。驾驶盘右转时，右副翼上、左副翼下。放襟翼时，靠近机身的两块翼面会一起下偏。',
  },
  {
    id:'pitch-response', chapter:'controls',
    prompt:'在空中趋势演示里，向后拉驾驶盘，机头开始上仰。升降舵后缘怎样偏转？气流给机尾的附加力朝哪边？',
    choices:['后缘下偏，附加力向下','后缘上翘，附加力向下','后缘上翘，附加力向上'], answer:1,
    why:'升降舵后缘上翘时，气流给机尾一个向下的附加力，机头随之上仰。这里只看俯仰变化，能否爬升还要看高度趋势。',
  },
  {
    id:'rudder-response', chapter:'controls',
    prompt:'从机尾往前看，踩下右脚蹬，方向舵后缘向右偏。哪组变化体现了方向舵对飞机姿态的主要作用？',
    choices:['机尾向左，机头向右','机尾向右，机头向左','左翼升高，右翼降低'], answer:0,
    why:'方向舵向右偏，气流就把机尾推向左侧，机头随之向右摆，这叫偏航。左右翼一高一低是滚转，主要靠副翼控制。',
  },
  {
    id:'attitude-descent', chapter:'instruments',
    prompt:'主屏上的机头符号略高于地平线，升降率表 VSI 稳定在 −500 ft/min。哪句话能同时描述这两个读数？',
    choices:['机头抬起，高度上升','机头抬起，高度下降','机头下俯，高度下降'], answer:1,
    why:'地平线帮你判断机头姿态。VSI 的负号表示高度在下降，这里每分钟下降 500 英尺。飞机可以抬着机头向下飞。',
  },
  {
    id:'altitude-target', chapter:'instruments',
    prompt:'爬升示意中，主屏右侧高度带中间显示 2800，顶部青色数字是 3000。距离预选高度还有多远？',
    choices:['已经到达预选高度','已经高出 200 英尺','还差 200 英尺'], answer:2,
    why:'高度带中间是当前指示高度，顶部青色数字是预选高度。用目标 3000 减去当前的 2800，还要上升 200 英尺。',
  },
  {
    id:'speed-reference', chapter:'instruments',
    prompt:'平飞时速度带显示 100 KIAS，下方是 TAS 105 KT，导航页是 GS 90 KT。飞机相对周围空气每小时实际飞过多少海里？',
    choices:['指示空速 100 节','地速 90 节','真空速 105 节'], answer:2,
    why:'TAS 表示相对空气的真空速，105 节就是每小时 105 海里。KIAS 是以节计的指示空速，GS 则是相对地面的速度。',
  },
  {
    id:'fuel-reading', chapter:'engine',
    prompt:'网页仪表上，FFLOW 显示正数，FUEL QTY 显示横线。光凭这两处能得出什么结论？',
    choices:['有燃油流量，剩余量未知','有燃油流量，油箱已空','有燃油流量，剩余量等于流量读数'], answer:0,
    why:'FFLOW 表示单位时间内通过的燃油量。油箱里还剩多少要看 FUEL QTY，网页里的横线表示暂无读数，不能当成零。',
  },
  {
    id:'power-stroke', chapter:'engine',
    prompt:'看活塞发动机剖面时，混合气刚被点燃，两个气门都关着，活塞正在下移。这是哪一冲程？',
    choices:['进气，吸入新鲜混合气','做功，燃气推动活塞','压缩，活塞挤压混合气'], answer:1,
    why:'做功时，燃烧后膨胀的气体推动活塞下移，带动曲轴转动。进气时活塞也下移，但那时进气门打开，混合气正流入气缸。',
  },
  {
    id:'mixture-control', chapter:'engine',
    prompt:'在 C172 座舱里找一个专门调节燃油与空气比例的控件。该认哪块铭牌？',
    choices:['黑色 THROTTLE','红色 MIXTURE','FUEL SELECTOR'], answer:1,
    why:'红色混合比手柄调节燃油与空气的比例。黑色油门调节发动机功率，地板上的选油器决定由哪边油箱供油。',
  },
  {
    id:'battery-source', chapter:'electric',
    prompt:'供电实验里只接通 BAT 和 ALT，发动机静止，主屏已经亮起。这时电力来自哪里？',
    choices:['交流发电机在供电','备用电池在供电','主电池在供电'], answer:2,
    why:'BAT 接通后，主电池储存的电能就可以点亮主屏。ALT 接通只表示允许发电，发电机还需要发动机通过皮带带动。',
  },
  {
    id:'battery-current', chapter:'electric',
    prompt:'在这架 C172 的 AMPS 栏，主电池 M 一列的读数由负数变成正数。这个变化说明什么？',
    choices:['主电池从放电变为充电','主电池从充电变为放电','备用电池从放电变为充电'], answer:0,
    why:'先看列名，M 是主电池，S 是备用电池。再看电流的正负号，这架飞机用负值表示电池放电，正值表示电池充电。',
  },
  {
    id:'standby-path', chapter:'electric',
    prompt:'在网页供电实验里，主电池和发电机都不供电，STBY BATT 处于 ARM。备用电池能单独点亮哪些屏幕？',
    choices:['BUS 2 上的副屏','必要母线上的主屏','主屏和副屏两块屏幕'], answer:1,
    why:'沿图里的供电线看，备用电池能暂时给必要母线供电，主屏接在这条线上。副屏接在 BUS 2 上，单靠备用电池点不亮。',
  },
  {
    id:'travel-time', chapter:'units',
    prompt:'到目的地还有 45 NM，直线飞行，真空速 TAS 为 100 kt，沿航线地速 GS 为 90 kt。保持这些读数还要飞多久？',
    choices:['30 分钟','27 分钟','45 分钟'], answer:0,
    why:'目的地在地面上，算时间用地速。90 节表示每小时飞过 90 海里，45 海里正好半小时。用真空速去算会低估这段时间。',
  },
  {
    id:'vertical-rate', chapter:'units',
    prompt:'升降率一直是 +600 ft/min。计时器从零走到 30 秒时，高度变化了多少？',
    choices:['上升 600 英尺','下降 300 英尺','上升 300 英尺'], answer:2,
    why:'正号表示上升，ft/min 表示每分钟变化的英尺数。30 秒是半分钟，把每分钟上升的 600 英尺减半，就得到 300 英尺。',
  },
  {
    id:'field-elevation', chapter:'units',
    prompt:'高度表示意中，飞机停在海拔 1200 英尺的停机位，BARO 已设为当地 QNH。高度表读数应接近多少？',
    choices:['约 1200 英尺','约 0 英尺','约 366 英尺'], answer:0,
    why:'设好当地 QNH 后，停机时的高度读数应接近当地海拔。这里离地高度为零，海拔是 1200 英尺，换成米才是约 366 米。',
  },
  {
    id:'taxi-signs', chapter:'airport',
    prompt:'美国机场的路口有两块牌子，一块黑底黄字写 A，旁边一块黄底黑字写 B 并带向右的箭头。怎样读这组标牌？',
    choices:['在 B，右转通往 A','在 A，右转通往 B','在 A，直行通往 B'], answer:1,
    why:'先看底色。黑底的 A 是位置标牌，说明飞机在 A 滑行道上。黄底的 B 是方向标牌，箭头指向右边的 B 滑行道。',
  },
  {
    id:'runway-hold', chapter:'airport',
    prompt:'美国机场的滑行道上横着四条黄线，两实两虚，旁边红底白字的牌子写着 9–27。这组标识标在哪里？',
    choices:['跑道等待位置','跑道入口位置','滑行道分岔位置'], answer:0,
    why:'横向的两实两虚黄线标出跑道等待位置，红底白字提示相邻跑道的编号。滑行道中线通常是沿路延伸的黄色实线。',
  },
  {
    id:'runway-pair', chapter:'airport',
    prompt:'机场有两条平行跑道。从北向南进近时，左边这条标作 18L。换成从南向北进近，同一条跑道的编号是什么？',
    choices:['18R','36L','36R'], answer:2,
    why:'从约 180° 换到反方向约 360°，跑道号就从 18 变为 36。左右按进近时的视角区分，原来在左边的同一条跑道现在在右边。',
  },
  {
    id:'wind-side', chapter:'weather',
    prompt:'气象实验里，机头朝向真南，METAR 中的风是 09012KT。从左座向前看，这股风从哪边来？',
    choices:['右侧风 12 节','正顶风 12 节','左侧风 12 节'], answer:2,
    why:'METAR 风向以真北为基准，090 表示风从正东吹来，12KT 表示风速 12 节。面朝正南时，正东就在你的左手边。',
  },
  {
    id:'cloud-base', chapter:'weather',
    prompt:'机场海拔 500 英尺，天气报文写着 BKN015。在机场剖面图里标出这层云的底部，该用哪个标注？',
    choices:['海拔 1500 英尺','离地 1500 英尺','离地 150 英尺'], answer:1,
    why:'云量后面的三位数以百英尺计，015 就是 15 乘以 100。云底高度从机场地面算起，所以这里的 1500 英尺是离地高度。',
  },
  {
    id:'weather-units', chapter:'weather',
    prompt:'美国 METAR 中有 6SM 和 A3012 两段。记录水平能见度和高度表气压时，哪一行的数字和单位都正确？',
    choices:['6 法定英里，30.12 英寸汞柱','6 海里，30.12 英寸汞柱','6 法定英里，3012 百帕'], answer:0,
    why:'SM 代表法定英里，航程常用的海里写作 NM。A 开头的气压用英寸汞柱，把小数点放在末两位前，就得到 30.12。',
  },
  {
    id:'radio-callsign', chapter:'radio',
    prompt:'听到飞行员说「Lake Ground, Cessna Three Bravo Alfa」。他在呼叫哪个席位？报出的呼号末三位是什么？',
    choices:['地面管制，3BA','塔台管制，3BA','地面管制，3AB'], answer:0,
    why:'先听机场名后的 Ground，飞行员呼叫的是地面管制席。再按顺序记下 Three、Bravo、Alfa，分别对应 3、B、A。',
  },
  {
    id:'radio-hold', chapter:'radio',
    prompt:'模拟通话中，地面管制对你的飞机说「Hold short of Runway Two Seven」。哪幅画面符合这句指令？',
    choices:['机头越过等待线，前轮仍在线外','飞机进入 27 号跑道后原地等候','整架飞机在 27 号跑道等待线外等候'], answer:2,
    why:'Two Seven 是逐位读出的跑道号 27。Hold short 要求在等待线外等候，连机头也要留在线外，只看轮子容易漏掉机头。',
  },
  {
    id:'radio-acknowledge', chapter:'radio',
    prompt:'在英语通话练习里，你听到对方单独回答「Roger」。仅凭这个词，可以确认对方表达了什么？',
    choices:['已听懂并承诺照做','已完整收到上一段通话','已同意上一段通话的请求'], answer:1,
    why:'Roger 只确认上一段通话已完整收到。Wilco 还表示理解并会照做。听到 Roger 也不能推断对方批准了请求。',
  },
]
