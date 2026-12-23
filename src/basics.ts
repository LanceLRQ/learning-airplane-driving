export const chapters = ['structure','forces','controls','instruments','engine','electric','units','airport','weather','radio'] as const
export type Chapter = typeof chapters[number]

export const basics: Record<Chapter, {
  title: string
  intro: string
  points: { name: string; body: string }[]
  trap: string
  source: { name: string; url: string }
}> = {
  structure: {
    title: '飞机结构',
    intro: '从左侧舱门出发，沿着翼撑往上看，再把视角转到机尾。',
    points: [
      { name: '高翼和翼撑', body: 'C172 的机翼架在座舱上方，这种布局叫上单翼。舱门前方的斜杆是翼撑，能把机翼承受的力传给机身。' },
      { name: '机身', body: '从侧面看，机身前端装着发动机，中段容纳两排座椅，后段逐渐收窄，一直连到尾翼。' },
      { name: '机翼后缘', body: '从上方找机翼靠近机尾的那条边。沿这条后缘从机身走向翼尖，先遇到襟翼，再遇到副翼。' },
      { name: '尾翼', body: '从机尾看，横着的水平尾翼帮助稳定俯仰，后缘装着升降舵。竖起的垂直尾翼帮助稳定方向，后缘装着方向舵。' },
      { name: '起落架', body: '从正面数三个轮子。机头下的前轮可以转向，座舱两侧各有一个主轮，两个主轮内侧各装着一套刹车。' },
    ],
    trap: '左右以飞行员面朝机头为准，从机头看过去，飞机的左翼在画面右侧。',
    source: { name: 'Cessna 172S · 机体结构', url: 'https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=208' },
  },
  forces: {
    title: '飞行原理',
    intro: '机头同样抬高，机翼碰到气流的角度也会一样吗？',
    points: [
      { name: '相对气流', body: '想象把视角固定在机翼上。飞机相对空气向前上方飞时，迎面而来的气流就沿相反方向流向后下方。' },
      { name: '四种力', body: '重力竖直向下，螺旋桨提供向前的推力。看相对气流箭头，阻力顺着气流，升力与气流垂直。' },
      { name: '平飞时的平衡', body: '在推力水平向前的示意中，飞机匀速直线平飞时，升力与重力大小相等，推力与阻力也大小相等。' },
      { name: '迎角', body: '连接机翼截面前缘和后缘的直线叫翼弦。翼弦和相对气流的夹角叫迎角。机头姿态不变时，向下飞得越陡，迎角越大。' },
      { name: '失速', body: '其他条件不变时，增大迎角起初能增加升力。超过临界迎角后，气流大范围脱离翼面，升力明显减小，机翼失速。' },
    ],
    trap: '机头向下也可能失速，判断的关键是迎角是否超过临界值。',
    source: { name: 'FAA · 飞行空气动力学', url: 'https://www.faa.gov/sites/faa.gov/files/07_phak_ch5_0.pdf' },
  },
  controls: {
    title: '操纵系统',
    intro: '从机尾向前看，试着只动一个控件，找出哪块舵面跟着动。',
    points: [
      { name: '转盘看滚转', body: '向右转驾驶盘，右副翼向上，左副翼向下。飞行中，右翼升力减小，左翼升力增大，飞机向右滚转。' },
      { name: '推拉看俯仰', body: '向后拉驾驶盘，升降舵后缘上翘。气流给机尾一个向下的附加力，机头就有上仰趋势。向前推时方向相反。' },
      { name: '脚蹬看偏航', body: '踩下右脚蹬，方向舵后缘向右偏。飞行中，气流把机尾推向左侧，机头就向右摆，这种运动叫偏航。' },
      { name: '放下襟翼', body: '用 FLAPS 手柄放下襟翼，两侧机翼的内段后缘一起向下弯。在相同空速和较小迎角下，升力和阻力通常都会增大。' },
    ],
    trap: '滚转看左右翼尖谁高谁低，偏航看机头朝哪边摆。',
    source: { name: 'FAA · 飞行操纵', url: 'https://www.faa.gov/sites/faa.gov/files/08_phak_ch6.pdf#page=3' },
  },
  instruments: {
    title: '飞行仪表',
    intro: '在左侧主飞行显示器 PFD 上，从中央的地平线往四周读。',
    points: [
      { name: '姿态', body: '看中央飞机符号和蓝天、棕地的分界线。机头在地平线上方表示抬头，机翼与地平线的夹角能看出坡度。' },
      { name: '空速', body: '左侧速度带用节表示指示空速（KIAS），下方的 TAS 是真空速。GS 是相对地面的速度，直顶风时通常小于真空速。' },
      { name: '高度', body: '右侧高度带中间的数字是当前指示高度，顶部青色数字是预选高度。对照这两个位置，就能看出还差多少英尺。' },
      { name: '升降率', body: '高度带右边的升降率表 VSI 显示高度变化有多快。若保持每分钟上升 500 英尺，半分钟就升高 250 英尺。' },
      { name: '航向', body: '下方罗盘顶部的数字表示机头朝向，090° 表示向东。转动 HDG 旋钮，青色标记移到选定的目标航向。' },
    ],
    trap: '机头抬起时飞机仍可能下降，判断升降要看高度变化和升降率。',
    source: { name: 'Cessna 172S · G1000 仪表', url: 'https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=219' },
  },
  engine: {
    title: '发动机',
    intro: '从机翼里的燃油箱一路看到机头，追踪螺旋桨怎么转起来。',
    points: [
      { name: '活塞与螺旋桨', body: 'C172 的气缸里，燃油与空气混合后点火燃烧，膨胀的气体推动活塞，活塞带动曲轴旋转，螺旋桨随之转动。' },
      { name: '喷气动力', body: '客机常见的涡扇发动机用涡轮带动前方的大风扇。风扇气流和发动机核心喷流一起向后加速，产生向前的推力。' },
      { name: '燃油走哪条路', body: 'C172 两侧机翼内都有油箱。地板上的 FUEL SELECTOR 选择供油来源，燃油经过油泵和计量装置送到喷嘴。' },
      { name: '油门和混合比', body: '黑色油门 THROTTLE 调节发动机功率，红色 MIXTURE 调节燃油与空气的比例。转速表 RPM 显示每分钟转数。' },
      { name: '滑油做什么', body: '滑油在运动零件之间形成油膜，减少摩擦，也带走热量。OIL PRES 代表滑油压力，OIL TEMP 代表滑油温度。' },
    ],
    trap: 'FFLOW 是燃油流量，FUEL QTY 才代表剩余油量，网页里显示的横线表示暂无读数。',
    source: { name: 'FAA · 动力与飞机系统', url: 'https://www.faa.gov/sites/faa.gov/files/09_phak_ch7.pdf' },
  },
  electric: {
    title: '航空电气',
    intro: '螺旋桨还没转，主屏为什么已经能亮起来？',
    points: [
      { name: '主电池', body: '红色 MASTER 右半边的 BAT 控制主电池供电。即使发动机静止，电池储存的能量也能点亮仪表、带动起动机。' },
      { name: '交流发电机', body: 'MASTER 左半边的 ALT 控制交流发电机。发动机用皮带带动它，产生的交流电转为直流电，供设备使用并给电池充电。' },
      { name: '汇流条', body: '汇流条也叫母线，把电分给多台设备。白色 AVIONICS 开关上的 BUS 1 和 BUS 2 各管一组航电设备。' },
      { name: '备用电池', body: 'STBY BATT 处于 ARM 时，如果发电机和主电池都无法供电，备用电池可以暂时给必要母线上的设备供电。' },
      { name: '电压和电流', body: 'VOLTS 显示主母线和必要母线的电压。AMPS 显示主电池和备用电池的电流，正值表示充电，负值表示放电。' },
    ],
    trap: 'ALT 开关接通只能说明允许发电，还要结合发动机转速、母线电压和电池电流判断。',
    source: { name: 'Cessna 172S · 电气系统', url: 'https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=250' },
  },
  units: {
    title: '航空单位',
    intro: '如果目的地还有 30 海里，地速是 60 节，还要飞多久？',
    points: [
      { name: '海里和节', body: '1 海里（NM）等于 1852 米。每小时飞 1 海里就是 1 节（kt）。保持 60 节地速沿直线飞，30 海里正好半小时。' },
      { name: '英尺和英尺每分钟', body: '高度常用英尺（ft），1000 英尺等于 304.8 米。升降率用 ft/min，表示一分钟内高度变化多少英尺。' },
      { name: '马赫数', body: '把飞机相对空气的真实速度除以当地声速，就得到马赫数。客机显示 Mach 0.80，表示真空速是当地声速的八成。' },
      { name: '气压基准', body: '高度表按气压推算高度。BARO 设为当地修正海平面气压（QNH）时，飞机停在地面上，高度读数应接近机场海拔。' },
    ],
    trap: '估算到达时间要用沿航线的地速，顶风会让同样的路程花更久。',
    source: { name: 'FAA · 航空术语表', url: 'https://www.faa.gov/sites/faa.gov/files/21_phak_glossary.pdf#page=17' },
  },
  airport: {
    title: '机场标识',
    intro: '在美国机场场景里，从停机位到跑道，沿途的颜色和数字各有含义。',
    points: [
      { name: '停机位和滑行道', body: '停机坪上供一架飞机停放的位置叫停机位。连接停机坪和跑道的路叫滑行道，常用 A、B 等字母标识。' },
      { name: '跑道号', body: '跑道号通常取进近方向的磁方位角除以十再四舍五入。18 号跑道朝向约 180°，从另一端看，36 号朝向约 360°。' },
      { name: '地面标线', body: '跑道中线是白色虚线，滑行道中线通常是黄色实线。横在滑行道上的两实两虚四条黄线标出跑道等待位置。' },
      { name: '路口标牌', body: '黑底黄字的 A 表示当前在 A 滑行道，黄底黑字的 B 配箭头指向 B 滑行道。红底白字的跑道号标出跑道等待位置。' },
      { name: '夜间灯光', body: '找道路边缘的两排灯。滑行道边灯是蓝色，跑道边灯通常是白色，仪表跑道靠近末端的一段会变成黄色。' },
    ],
    trap: '平行跑道的 L 和 R 按进近时看到的左右区分，换个方向看，左右也会对调。',
    source: { name: 'FAA AIM · 机场标线和标牌', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap2_section_3.html#2-3-2' },
  },
  weather: {
    title: '航空气象',
    intro: '把美国机场的例行天气报告 METAR 拆成几小段读。',
    points: [
      { name: '风从哪里来', body: '27010KT 的前三位是风的来向，以真北为起点顺时针量。270° 是正西，后面的 10KT 表示风速为 10 节。' },
      { name: '侧风', body: '假设跑道正对真北，面对真北时，正西来的 10 节风全是左侧风。若风从左前方来，就同时有顶风和侧风。' },
      { name: '水平能见度', body: '5SM 表示机场报告的主导能见度为 5 法定英里，约合 8 公里。它描述水平方向能看多远，雾会让这个距离缩短。' },
      { name: '云底高度', body: 'BKN020 的 BKN 表示云遮住了八分之五到八分之七的天空。020 以百英尺为单位，表示这层云底离地 2000 英尺。' },
      { name: '高度表气压', body: '美国报文的 A2992 表示 29.92 英寸汞柱（inHg）。其他地区可见 Q1013，表示 1013 百帕（hPa）。' },
    ],
    trap: 'METAR 风向以真北为准，跑道号通常参照磁北，比较角度前要统一基准。',
    source: { name: 'FAA AIM · 天气报文解读', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap7_section_1.html#7-1-28' },
  },
  radio: {
    title: '航空通话',
    intro: '听英语通话时，先找出谁在叫谁，再听地点和要求。',
    points: [
      { name: '谁在通话', body: 'ATC 是空中交通管制的缩写。机场名后接 Ground 通常指地面管制席，接 Tower 则是呼叫塔台。' },
      { name: '地面呼叫', body: '听到飞机呼号和所在位置后，还可能听到飞行规则的缩写。VFR 指目视飞行规则，IFR 指仪表飞行规则。' },
      { name: '呼号里的字母', body: '呼号用来认出是哪架飞机。听到 Cessna Three Alfa Bravo，末尾两个固定拼读词分别代表字母 A 和 B。' },
      { name: '跑道外等待', body: '听到 Hold short of Runway Two Seven，意思是在 27 号跑道的等待线外等候，整架飞机都要留在线外。' },
      { name: '收到和执行', body: 'Roger 表示已完整收到上一段通话。Wilco 还多了两层意思，表示听懂了对方的要求，并且会照做。' },
    ],
    trap: '在有塔台管制的机场，获准滑到指定跑道，仍需另获许可才能进入或穿越跑道。',
    source: { name: 'FAA AIM · 无线电通话', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_2.html#4-2-3' },
  },
}
