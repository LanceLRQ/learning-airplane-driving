import SourceNotes from '../SourceNotes'
import { useState, type MouseEventHandler } from 'react'
import { ArrowRight, BookOpen, ChevronRight, Search } from 'lucide-react'
import { scopeCounts, verificationCases } from '../cockpitCoverage'
import { practiceHash } from '../courseRoutes'
import { breakers, details, devices, operation } from '../devices'

const cases=verificationCases()
const topics=cases.filter(c=>c.kind==='网页反例')

export default function Coverage({switchTopic}:{switchTopic:MouseEventHandler<HTMLAnchorElement>}) {
  const [current,select]=useState(topics[0])
  const {scene,device,mark,source}=current
  return <div className="coverage">
    <div className="coverage-heading">
      <p className="kicker">C172 · G1000</p>
      <h1>控件与游戏对照</h1>
    </div>
    <div className="coverage-topics" role="group" aria-label="对照项目">
      {topics.map((item,i)=><button key={item.scene} aria-pressed={item===current} onClick={()=>select(item)}>
        <span aria-hidden="true">0{i+1}</span>{item.title}<ChevronRight/>
      </button>)}
    </div>
    <article className="coverage-case" aria-label={current.title} aria-live="polite">
      <div className="coverage-mark">
        <h2>{mark}</h2>
        <a href={'#atlas/check/'+scene} onClick={switchTopic}><Search/>查{device}</a>
      </div>
      <p>{current.start}</p>
      <div className="coverage-pair">
        {cases.filter(c=>c.scene===scene).map(c=><div key={c.kind}>
          <h3>{c.kind}</h3><p>{c.action}</p><strong>{c.feedback}</strong>
        </div>)}
      </div>
      <a className="coverage-practice" target="_blank" rel="noopener" href={'/'+practiceHash(scene)}>
        打开带练<small>电脑 · 新窗口</small><ArrowRight/>
      </a>
      <h3>{current.game} · 不计分</h3>
      <p>{current.verify}</p>
      <details>
        <summary>记录游戏环境</summary>
        <dl>
          <dt>构建</dt><dd>记日期、平台、频道与完整版本号。MSFS 2024 SU7.4 的 1.9.37.0 只作公开参照。</dd>
          <dt>机型包</dt><dd>自由飞行，默认轮式载客 C172 G1000。核实开发者是否为 Asobo Studio，候选包 asobo-aircraft-c172sp-as1000 的版本、挂载与覆盖状况待核。</dd>
          <dt>航电</dt><dd>核对实际调用的 G1000 NXi 和两屏键组。记录 workingtitle-instruments-g1000-v2 包版本、设备软件号和导航周期。</dd>
          <dt>交互</dt><dd>记 Lock 或 Legacy、输入设备与绑定。另记辅助驾驶、自动调频、自动混合比和清单代操作。</dd>
          <dt>证据</dt><dd>同一配置分别录下起点、操作、即时反馈、稳定读数及纠正后的画面。四项均无同构建游戏实测，不计分。</dd>
        </dl>
      </details>
      <SourceNotes aircraft="c172" topic={scene}/>
      <a className="coverage-source" href={source.url} target="_blank" rel="noopener"><BookOpen/>{source.label}</a>
    </article>
    <div className="coverage-summary">
      <a href="#atlas" onClick={switchTopic}>按课堂范围查控件<ArrowRight/></a>
      <table aria-label="网页课堂覆盖">
        <thead><tr><th>课堂范围</th><th>设备组</th><th>分项</th><th>输入</th></tr></thead>
        <tbody>{scopeCounts.map(row=><tr key={row.level}>
          <th scope="row">{row.level}</th><td>{row.groups}</td><td>{row.details}</td><td>{row.inputs}</td>
        </tr>)}</tbody>
        <tfoot><tr><th>各列合计</th><td>{devices.length}</td><td>{details.length}</td><td>{Object.keys(operation).length}</td></tr></tfoot>
      </table>
      <p>分项含 {breakers.length} 个断路器。两座共用的轴只算一次输入。三列分别统计。</p>
    </div>
  </div>
}
