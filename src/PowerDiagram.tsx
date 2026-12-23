import { readings, type Panel } from './panelState'

function Unit({x,y,name,detail,on}:{x:number;y:number;name:string;detail:string;on:boolean}) {
  return <g transform={'translate('+x+' '+y+')'} textAnchor="middle">
    <rect x="-85" y="-38" width="170" height="76" rx="9" fill={on?'#193b40':'#202b39'}
      stroke={on?'#68d8bd':'#536475'} strokeWidth="2"/>
    <text fill={on?'#85f2cb':'#b2c1d1'} y="-5" fontSize="24" fontWeight="600">{name}</text>
    <text fill="#edf3f9" y="23" fontSize="20">{detail}</text>
  </g>
}

export function PowerDiagram({panel,experiment=false}:{panel:Panel;experiment?:boolean}) {
  const {controls:c}=panel
  const {mainVolts,essentialVolts,charging,amps,mfd,standbyAmps,rpm}=readings(panel)
  // 实验直接设定发动机状态。座舱里只有完成自检的仪表可以提供读数。
  const speed=experiment?panel.rpm:rpm
  const visible=speed!==null
  const backup=c.Standby===1 && !c.Bat
  const current=(v:number|null)=>v===null?'断开':!visible?'已接通':(v>0?'+':'')+v+' A'
  const voltage=(v:number|null)=>v===null?'无电':!visible?'已供电':v.toFixed(1)+' V'
  return <svg viewBox="0 0 720 390" role="img" aria-label="电力路径，绿色代表正在供电的连线和设备">
    {([
      ['M204 67H275',charging],['M119 105V158',!!c.Bat],['M203 198H275',!!c.Bat],
      ['M170 160V137H602V160',!!c.Bat],['M360 236V288',essentialVolts!==null],
      ['M602 236V288',mfd!=='off'],['M204 326H238V258H309V236',backup],
    ] as const).map(([d,live])=><path key={d} d={d} fill="none" stroke={live?'#6ee5bf':'#546679'}
      strokeWidth="4" strokeDasharray={live?undefined:'7 7'}/>)}
    <Unit x={119} y={67} name="主电池" detail={current(amps)} on={!!c.Bat}/>
    <Unit x={360} y={67} name="发电机" detail={charging?'发电中':c.Alt?'等待转速':'关闭'} on={charging}/>
    <Unit x={119} y={198} name="主母线" detail={voltage(mainVolts)} on={!!c.Bat}/>
    <Unit x={360} y={198} name="必要母线" detail={voltage(essentialVolts)} on={essentialVolts!==null}/>
    <Unit x={602} y={198} name="BUS 2" detail={c.Bus2?'开关接通':'开关断开'} on={mfd!=='off'}/>
    <Unit x={119} y={326} name="备用电池" detail={current(standbyAmps)} on={backup}/>
    <Unit x={360} y={326} name="主屏 PFD" detail={essentialVolts===null?'无电':'已供电'} on={essentialVolts!==null}/>
    <Unit x={602} y={326} name="副屏 MFD" detail={mfd==='off'?'无电':'已供电'} on={mfd!=='off'}/>
    <text x="602" y="75" fontSize="22" fill="#c1d0dd" textAnchor="middle">{speed===null?'—':Math.round(speed/10)*10} RPM</text>
  </svg>
}
