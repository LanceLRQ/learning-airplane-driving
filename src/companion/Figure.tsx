import { useState } from 'react'
import type { Illustration } from './course'
import { figures, panelAreas, spotName, type DetailSpot } from './figures'

function View({spot,photo,paired=false,close}:{spot:DetailSpot;photo?:string;paired?:boolean;close:boolean}) {
  const [missing,setMissing]=useState(false)
  const scene=figures[spot]
  const alt=photo==='both'?'松开钥匙后回到 BOTH 档':scene.alt
  const [x,y,w,h]=scene.box
  const [cx,cy,zoom]=paired?[x+w/2,spot==='mix'?55:39,2.46]:scene.focus
  // 手机上的弹窗和概览几乎等宽，按目标框重新取景才能看清铭牌。
  const scale=close ? Math.min(6.2,(paired?138:70)/w,68/h*(paired?2:1)) : zoom
  const centerX=close?Math.max(50/scale,Math.min(100-50/scale,x+w/2)):cx
  const centerY=close?Math.max(49/scale,Math.min(100-49/scale,y+h/2)):cy

  return <div className="photo">
    {missing ? <span className="no-image">{alt}</span> :
      <div className="framing" style={{width:scale*100+'%',left:50-centerX*scale+'%',transform:'translateY(-'+centerY+'%)'}}>
        <img src={'/companion/'+(photo??scene.file)+'.webp'} width="1520" height="962"
          alt={alt} onError={()=>setMissing(true)}/>
        <div className="target" aria-hidden="true" style={{left:x+'%',top:y+'%',width:w+'%',height:h+'%'}}>
          {!close && <b className={paired?'above':scene.side}>{photo==='both'?'BOTH':scene.mark}</b>}
        </div>
      </div>}
  </div>
}

export default function Figure({spot,photos,close=false}:Illustration & {close?:boolean}) {
  return <div className={'figure'+(spot==='pair'?' paired':'')}>
    {spot==='pair' ? <><View spot="key" photo={photos?.key} paired close={close}/>
      <View spot="mix" photo={photos?.mix} paired close={close}/></> :
      <View key={spot} spot={spot} photo={photos?.[spot]} close={close}/>}
  </div>
}

export function Inspection({spot,photos}:Illustration) {
  const [view,setView]=useState<'close'|'near'|'panel'>('close')
  const areas=panelAreas[spot]
  const onPfd=spot!=='pair' && figures[spot].file==='display-detail'
  return <>
    {view==='panel' && areas ? <div className="figure panel-map">
      <img src={onPfd?'/companion/double.webp':'/companion/panel.webp'}
        alt={(onPfd?'点亮的双屏，标出':'隐藏驾驶盘后的前面板，标出')+(spot==='pair'?'钥匙和混合比手柄':spotName(spot))}/>
      {areas.map(([x,y,w,h],i)=><div key={i} className="target" aria-hidden="true"
        style={{left:x+'%',top:y+'%',width:w+'%',height:h+'%'}}/>)}
    </div> : <Figure spot={spot} photos={photos} close={view==='close'}/>}
    <div className="inspect-tools" role="group" aria-label="定位图视角">
      <button aria-pressed={view==='close'} aria-label="查看局部特写" onClick={()=>setView('close')}>局部特写</button>
      <button aria-pressed={view==='near'} aria-label="查看周围位置" onClick={()=>setView('near')}>周围位置</button>
      {areas && <button aria-pressed={view==='panel'} onClick={()=>setView('panel')}>驾驶位全景</button>}
    </div>
    <strong className="mark"><span>{spot==='pair'?(photos?.key==='both'?'BOTH':'START')+' · MIXTURE':figures[spot].mark}</span>
      {onPfd?<small>停机示例，仅供定位</small>:view==='panel' && <small>已隐藏驾驶盘</small>}</strong>
  </>
}
