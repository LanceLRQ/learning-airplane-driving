import { ChevronRight } from 'lucide-react'
import './gameCheck.css'

type Props={aircraft:'c172'|'a320'|'737';chapter:string}
type Check={
  aircraft:Props['aircraft'];chapters:string[]
  position:string;panel:string;input:string;result:string;difference:string
  sources:[title:string,url:string][]
}

const cessna='https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page='
const garmin='https://static.garmin.com/pumac/190-02177-03_a.pdf#page='
const airbus='https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page='
const mmel='https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page='

export const gameChecks:Check[]=[
  {aircraft:'c172',chapters:['3','4'],
    position:'钥匙在左座面板左下角，大红柄在黑油门右侧。转速和滑油压力在亮屏的发动机栏。',
    panel:'在点火开关找 START 和 BOTH，在中央面板下沿找 MIXTURE。',
    input:'先查起动机和混合比的绑定，留意自动混合比辅助。',
    result:'点火后确认钥匙松回 BOTH，红杆在全富位。松手后 RPM 能否维持？立即看 OIL PRES 是否升入绿区。异常或读不清就停下本轮。',
    difference:'起动机带转时也会有转速。静音时看 RPM 从低速到点火跃升，再看松匙后是否稳定。网页拖动方向、动画时长和示例数值只适用于本课。',
    sources:[
      ['Cessna 172S NAV III · 172SPHBUS-02 修订 2 · PDF 130–131（印刷 4-12 至 4-13）',cessna+130],
      ['Garmin G1000 NXi · 190-02177-03 Rev. A · PDF 120（印刷 100）',garmin+120]
    ]},
  {aircraft:'c172',chapters:['workshop/mfd-a','workshop/mfd-b'],
    position:'红色主电源右边是白色航电开关。右屏在中间音频板的右侧。',
    panel:'在左屏下方找 MASTER 的 BAT 和 AVIONICS 的 BUS 2，再看右屏 MFD。',
    input:'看清双联开关的右片和当前档位。已有开机文字就保持供电。',
    result:'全黑时核对主电源、BUS 2 和亮度。出现自检文字说明已受电。等地图可读后，再找左侧 VOLTS 的有效示值。',
    difference:'网页自检时长固定。公开航电代码有确认页，本局是否出现、如何确认都按屏幕提示。',
    sources:[
      ['Cessna 172S NAV III · 172SPHBUS-02 修订 2 · PDF 263（印刷 7-49，图 7-7）',cessna+263],
      ['Garmin G1000 NXi · 190-02177-03 Rev. A · PDF 28–29（印刷 8–9）',garmin+28],
      ['微软 Working Title G1000 V2 · 366be505 · StartupLogo.tsx 第 70–77 行','https://github.com/microsoft/msfs-avionics-mirror/blob/366be5056166c639a2189e09e5af7143174fd910/src/workingtitle-instruments-g1000/html_ui/Shared/StartupLogo.tsx#L70-L77']
    ]},
  {aircraft:'a320',chapters:['power'],
    position:'顶板电气区有左右两个电压窗和外电按钮。中央上下两块屏幕中，下屏是系统显示器。',
    panel:'在顶板找 BAT 1、BAT 2 和 EXT PWR，在中央下屏 SD 找 ELEC 页。',
    input:'分清读电压的窗口和选择电源的按钮。先查地勤是否已接外电。',
    result:'分别读两个电瓶的电压。外电灯 AVAIL 表示可选，ON 表示已选。再沿 ELEC 页的连线核对交流供电来自 EXT PWR 还是 APU GEN。',
    difference:'电压读数和屏幕自检都不能单独证明外电已供电。V2 手册早于 MSFS 2024，电压和默认页面以本局为准。',
    sources:[
      ['iniBuilds A320neo V2 手册 1.0.4 · PDF 18（印刷 17，电气区）',airbus+18],
      ['iniBuilds A320neo V2 手册 1.0.4 · PDF 101（印刷 100，电瓶与外电）',airbus+101]
    ]},
  {aircraft:'a320',chapters:['apu','start'],
    position:'辅助动力控制在顶板，启动旋钮在中央台两只发动机主开关之间。中央上屏左列为 1 发，右列为 2 发。',
    panel:'顶板找 APU START 和 APU BLEED，中央台找 ENG MODE 与对应的 ENG MASTER。',
    input:'核对发动机编号，分清选择启动模式和请求某一侧启动。',
    result:'APU 的 AVAIL 表示可用。再查引气选择和下屏 BLEED 页，确认是否供气。观察上屏 E/WD 同一列的 N2、EGT 和 FF 变化。',
    difference:'V2 手册早于 MSFS 2024。网页用「推进模拟」演示过程，先右后左和启动时长都不作为本局判据。',
    sources:[
      ['iniBuilds A320neo V2 手册 1.0.4 · PDF 70–71（印刷 69–70，气源和双发）',airbus+70]
    ]},
  {aircraft:'737',chapters:['power'],
    position:'前顶板左半，地面电源拨杆在发电机拨杆上方。两侧各有一组供电指示。',
    panel:'在前顶板找 GRD POWER AVAILABLE 灯和 GRD PWR 拨杆，再看机长侧 PFD。',
    input:'先查机位和地勤。可用灯已亮就保留 GPU，缺外电且有服务时才请求。',
    result:'可用灯只说明外电可选。选用后对照两侧 SOURCE OFF、TRANSFER BUS OFF 和主屏仪表。原来已有 APU 供电时还要核对来源交接。',
    difference:'微软 SU2 曾修正 BAT 关闭时的外电接入问题。本局起点和灯态需另查，MMEL 仅用于核对设备名称。',
    sources:[
      ['微软 MSFS 2024 · SU2 1.4.20.0 · Boeing 737 MAX 8 小节','https://www.flightsimulator.com/msfs2024-sim-update-2/'],
      ['FAA 737 MAX MMEL 7a · PDF 166（印刷 2.24-41-01.1）',mmel+166]
    ]},
  {aircraft:'737',chapters:['radio'],
    position:'沿推力杆向后看无线电区。调谐面板有两个频率窗，音频面板上排选发话，下排管接收和音量。',
    panel:'后电子台 RTP 找 ACTIVE 和 STANDBY，ACP 找 VHF 1、VHF 2 的发话选择和接收钮。',
    input:'核对接收钮的开关与音量调节提示，留意自动调频辅助。',
    result:'先查发话台，再读要收听的电台和 ACTIVE 现用频率。接收灯已亮就保留，避免再按一次关掉监听。无声时另查音量。',
    difference:'VHF 1 发话、VHF 2 监听和试音文字是课堂示例。游戏频率与收发效果以本局为准，MMEL 仅用于核对设备名称。',
    sources:[
      ['FAA 737 MAX MMEL 7a · PDF 113（印刷 2.23-12-02.1，调谐）',mmel+113],
      ['FAA 737 MAX MMEL 7a · PDF 138（印刷 2.23-51-02.1，音频）',mmel+138],
      ['AviationHunt · B737 音频面板 · MIC SELECTOR / Receiver（第三方图解）','https://www.aviationhunt.com/b737-audio-control-panel/']
    ]}
]

export default function GameCheck({aircraft,chapter}:Props) {
  const check=gameChecks.find(c=>c.aircraft===aircraft && c.chapters.includes(chapter))
  if(!check) return null
  return <details className="game-check" key={aircraft+chapter}>
    <summary>游戏里怎么对照<ChevronRight/></summary>
    <dl>
      <dt>网页示意</dt><dd>{check.position}</dd>
      <dt>游戏里找</dt><dd>{check.panel}</dd>
      <dt>输入方式</dt><dd>{check.input}锁定式与传统式操作可能不同，请核对本局控制设置、英文提示和机内检查单。</dd>
      <dt>看结果</dt><dd>{check.result}</dd>
      <dt>差异</dt><dd>{check.difference}</dd>
    </dl>
    <p>同版本游戏待核，自查不计分。查看原文需联网。</p>
    {check.sources.map(([title,url])=><a key={url} href={url} target="_blank" rel="noreferrer">{title}<ChevronRight/></a>)}
  </details>
}
