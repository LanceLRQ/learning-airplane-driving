import { createRoot } from 'react-dom/client'
import Companion from './Companion'
import { changeSession, readSession, saveSession } from './session'
import './companion.css'

const initial = readSession()
const linked=/^#[1-5]$/.test(location.hash)
// 分享链接只指定本次的落点，消费后清掉锚点，刷新时继续实际练到的段落。
if (linked) {
  initial.session=changeSession({...initial.session,screen:'guide'},{type:'jump',index:Number(location.hash.slice(1))-1})
  initial.warning=saveSession(initial.session) || initial.warning
  history.replaceState(null,'',location.pathname)
}

createRoot(document.getElementById('root')!).render(<Companion initial={initial} linked={linked}/>)
