import { ChevronRight } from 'lucide-react'

export const symptoms={
  mfd:'右屏暂时读不到',
  start:'钥匙已转，却没保持运转',
  rpm:'转速上来就能说正常吗？',
  charge:'发动机稳定，主电池还在放电吗？',
  a320:'APU 可用，右发却没启动',
  '737':'一侧发动机没有带转'
}
type Topic=keyof typeof symptoms
const prefix=(topic:Topic)=>'#/cockpit/'+(topic==='a320'||topic==='737'?topic+'/contrast':'contrast/'+topic)

// 只记本次访问实际打开的起点。刷新和原链接仍重现同一条件，不占用续学书签。
const last=new Map<Topic,string>()
export function rememberContrast(hash:string) {
  if(!hash.includes('/contrast/')) return
  for(const key of Object.keys(symptoms) as Topic[]) {
    if(hash===prefix(key)+'/a'||hash===prefix(key)+'/b') last.set(key,hash.slice(-1))
  }
}

export function ContrastLink({topic}:{topic:Topic}) {
  const model=topic==='a320'?'A320neo':topic==='737'?'737 MAX 8':'C172'
  return <a className="practice-link contrast-link" href={prefix(topic)+(last.get(topic)==='a'?'/b':'/a')}>
    <span>{model}</span>{symptoms[topic]}<ChevronRight/>
  </a>
}

export function jetReturn(hash:string) {
  if(hash===prefix('a320')+'/practice'||hash===prefix('737')+'/practice') return '#/courses/integrated'
}

export function ContrastMenu() {
  return <section className="ac-contrast" aria-label="按现象对照补练">
    <p>选择你看到的现象，在座舱核对两种起点。补练不计分。</p>
    <div>{(['mfd','start','rpm','charge','a320','737'] as const).map(topic=>
      topic==='a320'||topic==='737'?<div className="ac-jet-start" key={topic}>
        <ContrastLink topic={topic}/>
        <button id={prefix(topic)+'/practice'} aria-label={(topic==='737'?'737 MAX 8':'A320neo')+' · 不看组别练'}
          onClick={()=>{location.hash=prefix(topic)+'/practice'}}>不看组别练</button>
      </div>:<ContrastLink key={topic} topic={topic}/>)}</div>
  </section>
}
