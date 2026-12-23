const rudder=['轻踩左舵','轻踩右舵']
const rotation=['还不能确认爬升','已在爬升']
const climb=['保持姿态','略松拉力']

// pitch 是图中地平线的下移量，仅用来比较姿态。
const scenes={
  滑跑:[
    ...(['偏左','偏右'] as const).map(heading=>{
      const side=heading==='偏左'?'右':'左'
      return {
        heading,pitch:0,speed:'增加',height:'不变',
        question:'金色尖角指向机头正前方。机头在偏，怎么修？',
        choices:rudder,answer:'轻踩'+side+'舵',
        why:`跑道远端在机头${side}侧，机头${heading}。轻踩${side}舵，接近对正就减小修正量。`,
        retry:'这样会偏得更远。对比白色中线远端和金色尖角，再选一次。'
      }
    }),
    {heading:'对正',pitch:0,speed:'增加',height:'不变',
      question:'还没到清单里的抬轮参考空速。现在怎么做？',
      choices:['马上抬头','保持滑跑'],answer:'保持滑跑',
      why:'空速在增加。保持方向，交替看远端和空速，等清单要求的条件满足。',
      retry:'增加只说明在加速。对照本次抬轮参考空速，别提前拉盘。'}
  ],
  抬头:[
    {heading:'对正',pitch:9,speed:'增加',height:'不变',
      question:'机头刚抬起，跑道仍贴近机身。能确认什么？',
      choices:rotation,answer:'还不能确认爬升',
      why:'地平线下移表示机头上仰。还要看地面是否远离、高度是否持续增加。',
      retry:'再看高度。前轮抬起时，主轮还可能贴着跑道。'},
    {heading:'对正',pitch:9,speed:'增加',height:'上升',
      question:'跑道在远离，右边是连续几次观察的结果。能确认什么？',
      choices:rotation,answer:'已在爬升',
      why:'地面远离、高度持续增加，两项都支持已离地爬升。',
      retry:'再看右边的高度趋势，把读数变化和地面远离的现象连起来。'}
  ],
  爬升:[
    {heading:'对正',pitch:13,speed:'稳定',height:'上升',
      question:'动力正常，空速在清单的爬升参考范围。怎么做？',
      choices:climb,answer:'保持姿态',
      why:'空速合适且稳定，高度持续增加。保持方向和姿态，继续扫视。',
      retry:'先看空速和高度。此时无须为了改变速度而低头。'},
    {heading:'对正',pitch:21,speed:'下降',height:'上升',
      question:'动力正常，拉盘过多，空速已低于爬升参考。怎么做？',
      choices:climb,answer:'略松拉力',
      why:'让机头稍低一点，观察空速能否回到参考范围，别猛推驾驶盘。',
      retry:'高度还在增加，空速却在下降。继续保持偏高的机头会让速度更难恢复。'}
  ]
}

type Phase=keyof typeof scenes
function start(phase:Phase,index=0) {
  return {scene:{phase,...scenes[phase][index]},index,feedback:''}
}

export const initialTakeoff=start('滑跑')

export function takeoffInput(state:typeof initialTakeoff,input:string) {
  if (input==='复位') return initialTakeoff
  if (input==='滑跑'||input==='抬头'||input==='爬升') return start(input)
  const {scene,index}=state
  if (input==='换情景') return start(scene.phase,(index+1)%scenes[scene.phase].length)
  return {...state,feedback:input===scene.answer?'判断正确。'+scene.why:scene.retry}
}
