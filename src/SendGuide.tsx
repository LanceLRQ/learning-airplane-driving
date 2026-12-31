import { TabletSmartphone } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import type { Position } from './companion/positions'

const GuideDialog=lazy(()=>import('./GuideDialog'))
export type GuideProps=Position & {control?:string;next?:string|string[]}

export default function SendGuide({primary,...props}:GuideProps & {primary?:boolean}) {
  const [open,setOpen]=useState(false)
  return <>
    <button type="button" className={primary?'primary':'send-guide'} aria-haspopup="dialog" onClick={()=>setOpen(true)}><TabletSmartphone size={16}/>带到游戏练</button>
    {open && <Suspense fallback={<span role="status">正在定位伴学…</span>}>
      <GuideDialog {...props} close={()=>setOpen(false)}/>
    </Suspense>}
  </>
}
