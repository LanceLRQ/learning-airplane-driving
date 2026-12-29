import { ArrowUpRight, ChevronRight } from 'lucide-react'
import { controls as airbus, manualPage } from './a320'
import { controls as boeing } from './737'
import './compare.css'

const topics=[
  {id:'power',name:'外电',question:'地面电源已经接入了吗？',
    a320:{keys:['ext-pwr','sd'],action:'把 BAT 1 和 BAT 2 都选到 AUTO。分别点读左右电压窗。确认 AVAIL 后按 EXT PWR，再点键上方铭牌读 ON。点读机长 PFD，再点读中央下屏 SD 上预选的 ELEC 页。',
      evidence:'蓝色 ON 表示已选用，PFD 自检说明屏幕受电。看 SD 上的绿线是否从 EXT PWR 接到 AC 1 和 AC 2。'},
    max:{keys:['grd-pwr','transfer-bus'],action:'合上 BAT 护盖，点读蓝色 GRD POWER AVAILABLE。向 ON 瞬拨 GRD PWR，松手回中。点读两侧 TRANSFER BUS OFF 和机长 PFD。',
      evidence:'两侧灯灭，PFD 显示姿态。外电可用灯可能仍亮。原来已有供电时，还要查 SOURCE OFF 和 APU GEN OFF BUS。'}},
  {id:'plan',name:'航线修改',question:'怎样撤回临时修改，再确认新航段？',
    a320:{keys:['f-pln','mcdu'],action:'两只 BAT 选 AUTO，按 EXT PWR 后点「推进模拟」。点读 EFB，在左 MCDU 按 F-PLN。按 L1 进入 LAT REV，再按 L1 打开离场列表。选一条新离场，点读临时页后按 L6 的 *ERASE。重选任务单离场，点读后按 R6 的 INSERT*。',
      evidence:'撤销后 TMPY 消失，原计划保留。插入后点读有效 F-PLN 和 ND 右上角的首个目标。'},
    max:{keys:['legs','exec'],action:'合上 BAT 护盖，将 GRD PWR 瞬拨至 ON，点「推进模拟」。在机长 CDU 点读 RTE 和 LEGS。键入 NEROT，点读暂存行，按 2L 后点读 MOD。用 6L 的 ERASE 撤回，点读原计划。重复修改和点读，再按 EXEC。',
      evidence:'MOD 期间 ND 保留原顺序。撤回后第二点仍是 RINAX。执行后点读 ACT LEGS 和机长 ND，核对第二点已改为 NEROT。'}},
  {id:'nav',name:'模式确认',question:'有航线，当前就一定在跟随吗？',
    a320:{keys:['fcu','fma'],action:'在 FCU 转 HDG 到 242°，拉出选择航向，再推入请求 NAV。点读 FMA 第三列，点「播放仪表」，截获后复读。',
      evidence:'机长 PFD 顶部的 FMA 第三列。当前 HDG 与蓝色 NAV 预位可以并存。截获后看 NAV 进入当前栏。'},
    max:{keys:['mcp','lnav'],action:'点读机长 ND 的有效点。在 MCP 按 LNAV，点读 PFD。转 HEADING 内钮到 090°，点「推进模拟」后复读 PFD。',
      evidence:'PFD 横向栏上行 HDG SEL、下行 LNAV 时仍在等。LNAV 升到当前栏才是跟随。另读 CMD 或 FD。'}},
  {id:'disconnect',name:'断开',question:'刚才断开了哪一项，谁还在控制？',
    a320:{keys:['sidestick','thrust'],action:'先点读 FMA 右列。在 FCU 接通 AP1 和 A/THR，再点读右列确认。按侧杆红钮退出 AP，复读右列。按推力手柄外侧红钮退出自动推力，关机长 FD，再复读。',
      evidence:'起初只有 1 FD 2。接通后增加 AP1 和白色 A/THR。退出 AP 后两侧指引和自动推力仍在，最后只剩右侧 FD。'},
    max:{keys:['ap-disc','at-disc'],action:'两题都先点读 PFD。E 组按驾驶盘红钮退出 A/P，F 组按推力手柄侧钮退出 A/T。点读对应闪灯和 PFD，切回「自动」按灯确认，再复读 PFD。',
      evidence:'只退 A/P 时 CMD 消失，仍有 FD 和 MCP SPD。只退 A/T 时自动调速退出，CMD 保留。'}}
]

export function compareTask(topic:string) {
  return topics.find(t=>t.id===topic)??topics[0]
}

export default function Compare({topic,tablet=false}:{topic:string;tablet?:boolean}) {
  const current=compareTask(topic)
  const suffix=current.id==='power'?'':'/'+current.id
  return <div className="compare-air">
    <h1>空客与波音对照</h1>
    <div className="compare-tabs" role="group" aria-label="同一任务">
      {topics.map(t=><button key={t.id} aria-pressed={current===t} onClick={()=>{
        location.hash=(tablet?'compare/':'/hangar/compare/')+t.id
      }}>{t.name}</button>)}
    </div>
    <h2>{current.question}</h2>
    <div className="compare-pair">
      {(['a320','737'] as const).map(id=>{
        const isAir=id==='a320'
        const name=isAir?'A320neo':'737 MAX 8'
        const {keys,action,evidence}=isAir?current.a320:current.max
        const controls=keys.map(key=>(isAir?airbus:boeing).find(c=>c.id===key)!)
        const sources=controls.map(c=>{
          if('sources'in c) return c.sources[0]
          const page=manualPage(c.pages[0])
          return {title:'PDF '+page.pdf+' · 印刷 '+page.printed,url:page.url}
        })
        return <article key={id}>
          <h3>{name}</h3>
          <strong>{controls[0].label}</strong>
          <p lang="en">{controls[0].english}</p>
          <dl>
            <dt>位置</dt><dd>{controls[0].position}</dd>
            <dt>操作</dt><dd>{action}</dd>
            <dt>证据</dt><dd>{evidence}</dd>
          </dl>
          <div>{controls.map(c=><a key={c.id} href={'/companion/#'+id+'/'+c.id}>速查 {c.label}<ChevronRight/></a>)}</div>
          <div className="compare-source">{sources.map(s=><a href={s.url} key={s.title} target="_blank" rel="noreferrer">{s.title}<ArrowUpRight/></a>)}</div>
          <a className="compare-go" href={(tablet?'/':'')+'#/cockpit/'+id+suffix}>进入 {name} 练习<ChevronRight/></a>
        </article>
      })}
    </div>
    <p>仅对照网页固定情景，练习与记录按机型分开。iniBuilds A320neo V2 手册 1.0.4 和默认 737 MAX 8 的分项设备资料用于定位。MSFS 2024 同版本行为游戏待核，不据此评分。原文和三维练习需联网。</p>
  </div>
}
