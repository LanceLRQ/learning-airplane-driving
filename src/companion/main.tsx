import { createRoot } from 'react-dom/client'
import Companion from './Companion'
import { changeSession, readSession, saveSession } from './session'
import { consumeSegmentLink } from './sharing'
import './companion.css'

const initial = readSession()
const index=consumeSegmentLink()
if (index!==undefined) {
  const base=initial.session
  initial.session=changeSession({...base,screen:'guide'},{type:'jump',index})
  initial.warning=saveSession(initial.session,base,initial.warning) || initial.warning
}

createRoot(document.getElementById('root')!).render(<Companion initial={initial} linked={index!==undefined}/>)
