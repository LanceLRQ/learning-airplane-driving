// 选中左或右侧时都讲解这一对部件。名称对应独立 GLB 节点。
export const components = [
  {name:'机翼',mark:'Wing',nodes:['WingL','WingR'],use:'高架在座舱两侧。机翼上、下表面的压力分布让它在气流中产生升力。'},
  {name:'机身',mark:'Fuselage',nodes:['Body'],use:'连接机翼、发动机和尾翼。收窄的后段延伸到机尾，里面还要为操纵传动留出空间。'},
  {name:'翼撑',mark:'Wing strut',nodes:['StrutL','StrutR'],use:'从舱门前下方斜向上伸到主翼下方，给机翼提供支撑。'},
  {name:'螺旋桨',mark:'Propeller',nodes:['Propeller'],use:'机鼻的两片桨叶旋转时把空气向后推。反作用力让飞机获得向前的推力。'},
  {name:'发动机罩',mark:'Cowling',nodes:['Engine'],use:'位于桨帽后方，罩住活塞发动机。机鼻进气口为内部散热等提供空气。'},
  {name:'座舱',mark:'Cabin',nodes:['Seats','Windows'],use:'透过前风挡可以看到遮光罩。左座前的驾驶盘控制副翼和升降舵。'},
  {name:'起落架',mark:'Landing gear',nodes:['GearFront','GearL','GearR'],use:'一只前轮和两只主轮支撑飞机。这架 C172 的起落架固定在机身上，飞行中也露在外面。'},
  {name:'襟翼',mark:'Flap',nodes:['FlapL','FlapR'],use:'靠近机身的机翼后缘。两边一起放下，改变机翼弯度，通常会同时增大升力和阻力。'},
  {name:'副翼',mark:'Aileron',nodes:['AileronL','AileronR'],use:'靠近翼尖的机翼后缘。驾驶盘向右转时，右侧后缘向上，左侧向下，形成向右的滚转力矩。'},
  {name:'水平安定面',mark:'Horizontal stabilizer',nodes:['Stabilizer'],use:'机尾两侧横向伸出的固定翼面，帮助飞机保持俯仰稳定。'},
  {name:'升降舵',mark:'Elevator',nodes:['ElevatorL','ElevatorR'],use:'水平安定面后方的活动部分。向后拉盘，两侧后缘一起上偏，机头产生上仰趋势。'},
  {name:'垂直安定面',mark:'Vertical stabilizer',nodes:['Fin'],use:'机尾竖直的固定翼面，帮助机身对准来流方向。顶端有红色防撞灯。'},
  {name:'方向舵',mark:'Rudder',nodes:['Rudder'],use:'垂直安定面的后缘。踩右脚蹬时，后缘向右，气流给尾部向左的力，机头趋向右偏。'}
]
export type AirPart=typeof components[number]
