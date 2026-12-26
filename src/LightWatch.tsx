import { items } from './catalog'
import { readings, type Panel } from './panel'

export function LightWatch({p}:{p:Panel}) {
  const {lights:l,amps,eis,power,mapLight}=readings(p)
  const lamp=(x:number,y:number,on:number,color:string,flash=false)=>
    <g transform={'translate('+x+' '+y+')'} fill={on?color:'#203344'}>
      {on>0 && <>
        <circle r="12" opacity=".14"/><circle r="7" opacity=".26"/>
        {flash && <path d="M-10 0H10 M0 -10V10 M-6 -6L6 6 M-6 6L6 -6" stroke={color}/>}
      </>}
      <circle r="4" stroke={on?color:'#8ea4b6'}/>
    </g>
  return <div className="light-watch">
    <div className="row">
      <span>主电源{power.main?'接通':'断开'} · 俯视</span>
      <span>主电池 M {!eis.display && !eis.mfd || amps===null?'—':(amps>0?'+':'')+amps+' A'}</span>
    </div>
    <svg viewBox="0 0 268 164" role="img" aria-label="机头向上，左翼前缘着陆灯照远，滑行灯照近。航行灯左红右绿尾白，翼尖白频闪，垂尾顶红信标。星芒静态表示闪光。">
      <defs>
        <linearGradient id="airframe" x2="0" y2="1">
          <stop stopColor="#d1ddea"/><stop offset="1" stopColor="#627c94"/>
        </linearGradient>
        <linearGradient id="white-beam" x2="0" y2="1">
          <stop stopColor="white" stopOpacity=".28"/><stop offset="1" stopColor="white"/>
        </linearGradient>
      </defs>
      <path d="M134 3V157" stroke="#567085" strokeDasharray="4 5"/>
      <g stroke="#526d83" fill="url(#airframe)">
        <path d="M131 122L92 128V136L132 138H136L176 136V128L137 122Z"/>
        <path d="M134 22Q121 26 120 62L123 86L131 144H137L145 86L148 62Q147 26 134 22Z"/>
        <path d="M121 58L124 46Q134 41 144 46L147 58M124 84L127 94H141L144 84" fill="#274664"/>
        <path d="M110 24H158 M134 109V147" strokeWidth="3"/>
        <path d="M13 66Q13 60 19 60H249Q255 60 255 66V78L174 84H94L13 78Z"/>
        <path d="M20 73L117 78M248 73L151 78M77 77V84M191 77V84" fill="none"/>
      </g>
      <g fill="url(#white-beam)" stroke="white" strokeWidth=".8">
        {!!l.Landing && <path d="M58 60L46 6Q58 1 70 6Z"/>}
        {!!l.Taxi && <path d="M86 60L66 33Q86 25 106 33Z"/>}
      </g>
      {lamp(58,60,l.Landing,'white')}
      {lamp(86,60,l.Taxi,'white')}
      {lamp(13,61,l.NavLight,'#ff4c50')}
      {lamp(255,61,l.NavLight,'#35f0a2')}
      {lamp(134,152,l.NavLight,'white')}
      {lamp(13,78,l.Strobe,'white',true)}
      {lamp(255,78,l.Strobe,'white',true)}
      {lamp(134,125,l.Beacon,'#ff4c50',true)}
      {!!l.DomeSwitch && <g fill="#ffd49d">
        <ellipse cx="110" cy="88" rx="9" ry="6"/><ellipse cx="158" cy="88" rx="9" ry="6"/>
      </g>}
      <g fill="#d7e3ed" fontSize="11.5" stroke="#12202d" strokeWidth="2.5" paintOrder="stroke">
        <text x="9" y="16">LAND</text><text x="76" y="24">TAXI</text>
        <text x="6" y="47">左红</text><text x="234" y="47">右绿</text>
        <text x="170" y="17">NAV · 航行灯</text>
        <text x="170" y="34">星芒表示闪光</text>
        <text x="6" y="102">STROBE</text><text x="217" y="102">STROBE</text>
        <text x="148" y="120">BCN</text><text x="148" y="156">NAV · 尾白</text>
        <text x="6" y="127" fill={l.Pitot?'#ffc16b':'#c0cfdf'}>左翼下 · 加温</text>
        <text x="6" y="151">地图灯 {mapLight?Math.round(mapLight*100)+'%':'灭'}</text>
        <text x="193" y="133">迎宾灯 {l.DomeSwitch?'亮':'灭'}</text>
      </g>
      <path d="M62 116L75 105V85" stroke={l.Pitot?'#ffc16b':'#7b92a5'} strokeWidth="1.5" fill="none"/>
    </svg>
    <div className="light-grid">
      {(['Beacon','Landing','Taxi','NavLight','Strobe','Pitot'] as const).map(id=>
        <span key={id} className={l[id]?'active':p.controls[id]?'unpowered':''}>
          {items[id].mark}<br/>{p.controls[id]?'ON':'OFF'} · {l[id]?id==='Pitot'?'用电':'亮':p.controls[id]?'无电':id==='Pitot'?'停':'灭'}
        </span>)}
    </div>
  </div>
}
