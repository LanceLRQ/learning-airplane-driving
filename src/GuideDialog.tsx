import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { QRCodeSVG } from 'qrcode.react'
import { X } from 'lucide-react'
import type { GuideProps } from './SendGuide'
import { controlPosition, positionLink } from './companion/positions'
import { shareOrigin } from './companion/sharing'
import './guideDialog.css'

export default function GuideDialog({aircraft,chapter,step,control,next,shortPractice,close}:GuideProps & {close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>dialog.current!.showModal(),[])
  const target=control && !step?controlPosition(aircraft,control,chapter):{aircraft,chapter,step,shortPractice}
  const links=[positionLink(target)]
  if(next) for(const id of [next].flat()) links.push(positionLink({aircraft,chapter:id}))
  const origin=shareOrigin(new URL(location.href))
  return createPortal(<dialog ref={dialog} className="guide-dialog" aria-label="带到游戏练"
    onClose={close} onKeyDown={e=>e.stopPropagation()}>
    <div><h2>带到游戏练</h2><button type="button" aria-label="关闭" onClick={()=>dialog.current?.close()}><X/></button></div>
    <p>{origin?'平板扫码打开，进度各自保存。':'当前是本机地址。请在平板上打开伴学，按以下路径查找。'}</p>
    {links.map(({level,href,path})=><a key={href} href={href} target={shortPractice?'_blank':undefined} rel="noopener">
      {origin && <QRCodeSVG value={origin+href} marginSize={4} role="img" title={path+'二维码'}/>}
      <span><small>打开{level}{level==='目录'?' · 暂无对应段落':''}</small>{path}</span>
    </a>)}
  </dialog>,document.body)
}
