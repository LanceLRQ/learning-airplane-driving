// 北朝上，飞机沿出口向西。Skyhawk 转向左后，机尾是最靠近跑道的一点。
export const bars=[172,179,186,193]
export const scale=.64
export const reach=47*scale
export const frames=[
  {x:241,note:'机头、翼尖和机尾都在双虚线的跑道侧。'},
  {x:182,note:'机头已过双实线，机翼横跨标线，机尾仍在跑道侧。'},
  {x:131,note:'机头、翼尖和机尾都已越过双实线。'}
].map(frame=>({...frame,clear:frame.x+reach<bars[0]-2}))

export const orders=[
  {message:'从指定出口脱离。尚未收到后续滑行许可。',destination:'',turn:'等许可'},
  {message:'脱离后，获准经平行滑行道去北停机坪。',destination:'北停机坪',turn:'右转'},
  {message:'脱离后，获准经平行滑行道去南停机坪。',destination:'南停机坪',turn:'左转'}
]
