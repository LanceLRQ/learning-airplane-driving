import { format } from './catalog'
import { brakes, type Panel } from './panel'
import { Aircraft } from './LazyPlane'
import { Deflections } from './FlightLab'
import type { ConfigurationPhase } from './configurationGround'

export function ConfigurationWatch({p,phase,measuring}:{p:Panel;phase?:ConfigurationPhase;measuring:boolean}) {
  const c=p.controls
  const {left,right}=brakes(c)
  const inputs={...c,flapAngle:p.flapAngle}
  const view=c.Roll || c.Pitch ? '尾部' :
    c.Rudder || phase==='left' || phase==='right' ? '方向舵' :
    c.Flaps || p.flapAngle ? '襟翼' :
    c.TrimWheel || phase==='down' || phase==='up' || phase==='center' ? '配平片' : '尾部'
  const travel=!c.Bat?'无电':c.Flaps*10===p.flapAngle?'到位':c.Flaps*10>p.flapAngle?'放下中':'收起中'
  return <>
    <div className="configuration">
      <div className="row"><span>手柄 {format('Flaps',c.Flaps)}</span><span>指针 {p.flapAngle}° · {travel}</span></div>
      <div className="row"><span>驻车{c.ParkBrake?'保持':'松开'}</span>
        <span>左轮{left?'制动':'松开'} · 右轮{right?'制动':'松开'}</span></div>
      <div className="row"><span>脚刹 {c.BrakeL && c.BrakeR?'双侧':c.BrakeL?'左侧':c.BrakeR?'右侧':'松开'}</span>
        <span>配平 {format('TrimWheel',c.TrimWheel)}</span></div>
    </div>
    {!measuring && <div className="observer">
      <Aircraft initial={view} compact inputs={inputs}/>
      <Deflections value={inputs}/>
    </div>}
    <details>
      <summary>操纵锁与通风检查</summary>
      <p>按游戏装机和清单核对。若有操纵锁，检查左座盘轴锁杆与点火开关前的警示旗，启动前确认移除。网页未安装操纵锁。</p>
      <p>从「座舱通风」看副座前方的 CABIN HT 和 CABIN AIR。下拉、上推只示范行程。</p>
    </details>
  </>
}
