import { useState } from 'react'
import type { Illustration } from './course'
import { figures, mfdSelfTest, panelAreas, spotName, type DetailSpot } from './figures'
import { PhotoCrop } from './GuidePhotoViewer'
import type { PhotoFrame } from './guidePhotos'
import type { C172Photo } from './c172Photos'

function View({spot,photo,paired=false,close}:{spot:DetailSpot;photo?:string;paired?:boolean;close:boolean}) {
  const [missing,setMissing]=useState(false)
  const scene=photo===mfdSelfTest.file?mfdSelfTest:figures[spot]
  const alt=photo==='both'?'松开钥匙后回到 BOTH 档':
    photo==='c172-volts'?'发动机停转，右屏地图左侧 VOLTS 的 M 和 E 两列均有电压':scene.alt
  const [x,y,w,h]=scene.box
  const [cx,cy,zoom]=paired?[x+w/2,spot==='mix'?55:39,2.46]:scene.focus
  // 手机上的弹窗和概览几乎等宽，按目标框重新取景才能看清铭牌。
  const scale=close ? Math.min(6.2,(paired?138:70)/w,68/h*(paired?2:1)) : zoom
  const centerX=close?Math.max(50/scale,Math.min(100-50/scale,x+w/2)):cx
  const centerY=close?Math.max(49/scale,Math.min(100-49/scale,y+h/2)):cy

  return <div className="photo">
    {missing ? <span className="no-image">{alt}{!navigator.onLine && "。此图未离线保存，联网后可到伴学工具补图。"}</span> :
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
    {spot==='pair' ? <><View key={photos?.key??'key'} spot="key" photo={photos?.key} paired close={close}/>
      <View key={photos?.mix??'mix'} spot="mix" photo={photos?.mix} paired close={close}/></> :
      <View key={photos?.[spot]??spot} spot={spot} photo={photos?.[spot]} close={close}/>}
  </div>
}

function Reading({frame}:{frame:PhotoFrame}) {
  const [missing,setMissing]=useState(false)
  return missing?<p role="status">{navigator.onLine?'图片未加载，可按文字核对。':'此图未离线保存，可按文字核对。联网后到伴学工具补图。'}</p>:
    <div className="figure"><PhotoCrop frame={frame} alt={frame.caption} large onError={()=>setMissing(true)}/></div>
}

export function Inspection({spot,photos,guide,feedback}:Illustration & {guide?:C172Photo;feedback?:boolean}) {
  const [view,setView]=useState<'close'|'near'|'panel'|'action'|'result'>(feedback && guide?'result':'close')
  const [missing,setMissing]=useState(false)
  const frames=view==='action' || view==='result'?guide?.[view]:undefined
  const areas=panelAreas[spot]
  const onPfd=spot!=='pair' && figures[spot].file==='display-detail'
  let picture=<Figure spot={spot} photos={photos} close={view==='close'}/>
  if (frames) picture=<div className="c172-frames">
    {frames.map((frame,i)=><Reading key={frame.file+i} frame={frame}/>)}
  </div>
  if (view==='panel' && areas) {
    picture=missing?<p role="status">全景未加载，请切换到周围位置。</p>:<div className="figure panel-map">
      <img src={onPfd?'/companion/double.webp':'/companion/panel.webp'}
        onError={()=>setMissing(true)}
        alt={(onPfd?'点亮的双屏，标出':'隐藏驾驶盘后的前面板，标出')+(spot==='pair'?'钥匙和混合比手柄':spotName(spot))}/>
      {areas.map(([x,y,w,h],i)=><div key={i} className="target" aria-hidden="true"
        style={{left:x+'%',top:y+'%',width:w+'%',height:h+'%'}}/>)}
    </div>
  }
  const content=<>
    {picture}
    <div className="inspect-tools" role="group" aria-label="定位图视角">
      <button aria-pressed={view==='close'} aria-label="查看局部特写" onClick={()=>setView('close')}>局部特写</button>
      <button aria-pressed={view==='near'} aria-label="查看周围位置" onClick={()=>setView('near')}>周围位置</button>
      {areas && <button aria-pressed={view==='panel'} onClick={()=>setView('panel')}>驾驶位全景</button>}
      {guide && <>
        <button aria-pressed={view==='action'} onClick={()=>setView('action')}>操作示意</button>
        <button aria-pressed={view==='result'} onClick={()=>setView('result')}>仪表反馈</button>
      </>}
    </div>
    {frames?<p className="c172-caption" aria-live="polite"><small>网页示意</small>{frames.map(f=>f.caption).join('')}</p>:
      <strong className="mark"><span>{spot==='pair'?(photos?.key==='both'?'BOTH':'START')+' · MIXTURE':figures[spot].mark}</span>
        {onPfd?<small>停机示例，仅供定位</small>:view==='panel' && <small>已隐藏驾驶盘</small>}</strong>}
  </>
  return guide?<div className="c172-guide">{content}</div>:content
}
