// gap、tilt 与 offset 仅用于画示意图，分别表示主轮离地间隙、机头上仰和中线横移。
export type Frame={gap:number;tilt:number;offset?:number;speed?:'合适'|'偏快';note:string}
export const contact=({gap,tilt}:Frame)=>gap?'空中':tilt?'主轮接地':'前轮也已落下'
export const answers=['进近','拉平','方向保持','未见异常'] as const
type Replay={
  title:string
  frames:[Frame,Frame,Frame,Frame]
  first:1|2|3|4|null
  answer:typeof answers[number]
  severe?:boolean
  why:string
}

const approach:Frame={gap:31,tilt:0,speed:'合适',note:'36 入口居中，空速合适，下降稳定。'}
const flare:Frame={gap:10,tilt:4,note:'边线向两侧展开，机头逐渐抬起，下沉放慢。'}
const touchdown:Frame={gap:0,tilt:9,note:'机头略高，前轮仍在空中，中线对着黄线。'}
const roll:Frame={gap:0,tilt:0,note:'机头回落，前方路面露出更多，中线仍对着黄线。'}

export const replays:Replay[]=[
  {title:'正常着陆',frames:[approach,flare,touchdown,roll],first:null,answer:'未见异常',
    why:'进近稳定，拉平后下沉放慢，主轮先接地，前轮随后落下，滑跑仍对正。还要看方向和减速，不能只凭接地轻重判断。'},
  {title:'飘浮',frames:[
    {...approach,speed:'偏快',note:'36 入口居中，空速持续偏快，超过本次构型的参考值。'},
    flare,
    {gap:6,tilt:5,note:'中线一段段从机头下消失，轮子仍未碰到跑道。'},
    {gap:5,tilt:6,note:'已经飞过预定接地区，机轮仍悬在道面上。'}
  ],first:1,answer:'进近',
    why:'本例在进近时已偏快。带着多余速度拉平，飞机贴地飞出很远才会落下。下次提前稳住空速。无法在预定区域安全接地就复飞，不要推机头强压着陆。'},
  {title:'弹跳',frames:[
    approach,
    {gap:7,tilt:0,note:'边线迅速展开，机头还没抬起，下沉没有放慢。'},
    {...touchdown,tilt:5,note:'机头刚抬起，主轮就重重碰到道面，前轮还没落下。'},
    {gap:24,tilt:8,note:'主轮又明显离地，视景猛变，姿态难以稳住。'}
  ],first:2,answer:'拉平',severe:true,
    why:'本例拉平偏晚，下沉没缓下来。先碰地再离地，和一直悬着的飘浮不同。严重弹跳要及时复飞，不要猛推驾驶盘追着道面落。'},
  {title:'偏离中线',frames:[
    approach,flare,touchdown,
    {...roll,offset:-62,note:'机头仍与跑道平行，中线移到黄线左侧，飞机偏到了右边。'}
  ],first:4,answer:'方向保持',
    why:'主轮接地时还对正，偏移始于滑跑。看远处，小量用脚蹬修正，接近中线就逐渐收回输入。核对两侧脚刹是否均匀。'}
]
