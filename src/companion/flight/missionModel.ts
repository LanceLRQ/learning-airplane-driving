export const missionStages=[
  {label:'设备',question:'在停机位试左滚转。接下来呢？',choices:['再试回中','检查反向设置'],scenes:[
    {observation:'盘面向右转',answer:'检查反向设置',
      why:'先查当前设备的副翼左右绑定和轴方向，再单独试一次左滚转。',
      retry:'输入向左，盘面却向右。先查方向，再试回中。'},
    {observation:'盘面向左转',answer:'再试回中',
      why:'方向相符。试着让驾驶盘回到中间，确认它不会自己偏转。',
      retry:'盘面已按输入方向转动，先检查回中是否正常。'}
  ]},
  {label:'冷舱',question:'主屏已亮，松开启动输入后，发动机怎样了？',choices:['未持续运转','已持续运转'],scenes:[
    {observation:'转速回零',answer:'未持续运转',
      why:'主屏亮只说明有电。暂停游戏，核对点火后的混合比操作。',
      retry:'起动机也能带出转速。松开后读数回零，发动机没有继续转。'},
    {observation:'转速稳定，油压正常',answer:'已持续运转',
      why:'松开启动输入后仍有稳定转速。按清单继续做启动后检查。',
      retry:'看看松开输入后的转速和油压。发动机已能自己运转。'}
  ]},
  {label:'滑行',question:'获准滑行，刚低速试了双轮刹车。下一步？',choices:['确认净空再走','停稳后查刹车'],scenes:[
    {observation:'直线停稳',answer:'确认净空再走',
      why:'能直线刹停。再看周围和滑行路线，慢慢起步。',
      retry:'两侧制动看起来均衡。先确认路线和周围仍然畅通。'},
    {observation:'刹车时向左偏',answer:'停稳后查刹车',
      why:'两侧制动力可能不同。停稳后核对左右刹车输入，再低速试停。',
      retry:'刹车时出现偏转，先停稳检查。确认能直线刹停再走。'}
  ]},
  {label:'简报',question:'起飞前检查完毕，指定跑道净空。在哪里等？',choices:['在线前等待','进入跑道等待'],scenes:[
    {observation:'只获滑行许可',answer:'在线前等待',
      why:'整架飞机留在第一条黄实线前，等塔台给出下一条指令。',
      retry:'未获准进入跑道。即使跑道看起来空着，也要留在等待线前。'},
    {observation:'获准进入等待',answer:'进入跑道等待',
      why:'按指令进入指定跑道，对正中线停稳，另等起飞许可。',
      retry:'已获准进入指定跑道等待。按指令对正、停稳，先不加速。'}
  ]},
  {label:'起飞',question:'获准起飞，方向稳，已到抬轮参考空速。现在呢？',choices:['轻拉驾驶盘','暂停游戏排查'],scenes:[
    {observation:'转速突然回落',answer:'暂停游戏排查',
      why:'即使空速到了，动力也有疑问。暂停检查油门和发动机指示，重置练习。',
      retry:'先看转速变化。动力异常时别只看空速就拉起。'},
    {observation:'发动机指示正常',answer:'轻拉驾驶盘',
      why:'平稳抬起前轮，守住方向。看地面远离和高度增加，再核对爬升空速。',
      retry:'方向、动力和空速都符合本次条件，可以按清单轻抬机头。'}
  ]},
  {label:'平飞',question:'已到目标高度，航向和空速稳定。可以复盘了吗？',choices:['继续改平','暂停复盘'],scenes:[
    {observation:'高度稳定，升降率近零',answer:'暂停复盘',
      why:'几次读数都稳，升降率也接近零。暂停游戏，回想哪一段最费力。',
      retry:'高度已经保持住，升降率也接近零。继续压低机头反而容易掉高度。'},
    {observation:'高度增加，升降率为正',answer:'继续改平',
      why:'还在爬升。平顺放低机头，核对空速和动力，再看高度能否稳住。',
      retry:'经过目标高度时仍在上升。要看连续几次读数，再判断是否保持住。'}
  ]}
]

function start(stage:typeof missionStages[number],scene=stage.scenes[0]) {
  return {stage,scene,feedback:''}
}

export const initialMission=start(missionStages[0])

export function missionInput(state:typeof initialMission,input:string) {
  if (input==='复位') return initialMission
  const {stage,scene}=state
  if (input==='换情景') return start(stage,scene===stage.scenes[0]?stage.scenes[1]:stage.scenes[0])
  const target=missionStages.find(item=>item.label===input)
  if (target) return start(target)
  return {...state,feedback:input===scene.answer?'判断正确。'+scene.why:'再选一次。'+scene.retry}
}
