import { useLayoutEffect, useRef, useState } from 'react'
import { Maximize2, X } from 'lucide-react'
import type { GuidePhoto, PhotoFrame } from './guidePhotos'
import './guidePhotos.css'

const views={area:'周围位置',detail:'局部特写',result:'仪表反馈'}

export function PhotoCrop({frame,alt,area=false,large,onError}:{
  frame:PhotoFrame;alt:string;area?:boolean;large:boolean;onError:()=>void
}) {
  const {file,box:[x,y,w,h]}=frame
  // 保留周围全图。两种近景按金框取景，贴边目标不能让画面露底。
  const fill=large?80:60
  const scale=area?1:Math.max(1,Math.min(fill/w,fill/h,large?9:6))
  const left=Math.max(100-100*scale,Math.min(0,50-(x+w/2)*scale))
  const top=Math.max(100-100*scale,Math.min(0,50-(y+h/2)*scale))
  return <div className="framing" style={{width:scale*100+'%',left:left+'%',top:top+'%'}}>
    <img key={file} src={'/companion/'+file+'.webp'} width="1520" height="962"
      alt={alt} onError={onError}/>
    <div className="target" aria-hidden="true" style={{left:x+'%',top:y+'%',width:w+'%',height:h+'%'}}/>
  </div>
}

export default function GuidePhotoViewer({photo,label}:{photo:GuidePhoto;label:string}) {
  const [view,setView]=useState<keyof GuidePhoto>('detail')
  const [missing,setMissing]=useState<string>()
  const dialog=useRef<HTMLDialogElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  const selectedView=useRef<HTMLButtonElement>(null)
  const {file,caption}=photo[view]

  // 上一步收起后，新图可能被移到视口上方。保留步骤标题的键盘焦点。
  useLayoutEffect(()=>{
    trigger.current?.scrollIntoView({block:'nearest'})
  },[])

  function picture(large:boolean) {
    return <figure className="guide-photos">
      {missing===file ? <p role="status">{navigator.onLine?'图片未加载，可按文字核对。':'此图未离线保存，可按文字核对。联网后到伴学工具补图。'}</p> :
        <div className="figure">
          <PhotoCrop frame={photo[view]} alt={label+' · '+views[view]} area={view==='area'}
            large={large} onError={()=>setMissing(file)}/>
          {!large && <button className="guide-enlarge" ref={trigger} aria-label={'放大图解，'+label}
            aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}><Maximize2/></button>}
        </div>}
      <div className="inspect-tools" role="group" aria-label="图解视角">
        {(['area','detail','result'] as const).map(key=>
          <button key={key} ref={!large && view===key?selectedView:null}
            aria-pressed={view===key} onClick={()=>setView(key)}>{views[key]}</button>)}
      </div>
      <figcaption aria-live="polite"><small>网页示意</small>{caption}</figcaption>
    </figure>
  }

  return <>
    {picture(false)}
    <dialog ref={dialog} className="sheet wide guide-dialog" aria-label={label+' 图解'}
      onClose={()=>(trigger.current??selectedView.current)?.focus({preventScroll:true})}>
      <div className="sheet-heading">
        <strong>{label}</strong>
        <button aria-label="关闭" onClick={()=>dialog.current?.close()}><X/></button>
      </div>
      {picture(true)}
    </dialog>
  </>
}
