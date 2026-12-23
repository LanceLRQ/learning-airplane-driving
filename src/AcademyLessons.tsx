import { ArrowRight, ArrowUpRight, ChevronRight, ListChecks } from 'lucide-react'
import { chapters, basics, type Chapter } from './basics'
import { measure, type StudyBook } from './studyBook'
import { Handling, Structure } from './FlightLab'
import { Aerodynamics } from './Aerodynamics'
import { Instruments, Engines, Power, Units } from './Labs'
import { Airport, Weather, Radio } from './AirportLabs'

const demos={structure:Structure,forces:Aerodynamics,controls:Handling,instruments:Instruments,
  engine:Engines,electric:Power,units:Units,airport:Airport,weather:Weather,radio:Radio}

const number=(topic:Chapter)=>String(chapters.indexOf(topic)+1).padStart(2,'0')

export default function Basics({hash,book}:{hash:string;book:StudyBook}) {
  const topic=chapters.find(c=>hash==='#/basics/'+c) ?? 'structure'
  const data=basics[topic]
  const result=measure(book,topic)
  const next=chapters[chapters.indexOf(topic)+1]
  const Demo=demos[topic]
  return <div className="basics">
    <div className="basic-index">
      <h2>航空基础</h2>
      <nav aria-label="基础章节">
        {chapters.map(c=><a key={c} href={'#/basics/'+c} aria-label={basics[c].title}
          aria-current={c===topic?'page':undefined}><span>{number(c)}</span>{basics[c].title}
          {c===topic && <ChevronRight/>}</a>)}
      </nav>
      <select value={topic} aria-label="切换章节" onChange={e=>{location.hash='/basics/'+e.target.value}}>
        {chapters.map(c=><option key={c} value={c}>{number(c)}　{basics[c].title}</option>)}
      </select>
    </div>
    <div className="basic-lesson" key={topic}>
      <div className="basic-title">
        <div><h1>{data.title}</h1><p>{data.intro}</p></div>
        <a className="ac-outline" href={'#/quiz/'+topic}><ListChecks/>随堂练习
          <span>{result.answered?'已答对 '+result.correct+' / '+result.total:result.total+' 题'}</span></a>
      </div>
      <div className={'lab lab-'+topic}>
        <Demo/>
      </div>
      <article className="lesson-copy">
        <div className="row"><h2>看懂原理</h2>
          <a href={data.source.url} target="_blank" rel="noreferrer" title={data.source.name}>资料来源<ArrowUpRight/></a></div>
        {data.points.map(pt=><div key={pt.name}><h3>{pt.name}</h3><p>{pt.body}</p></div>)}
        <div className="lab-trap"><h3>容易混淆</h3><p>{data.trap}</p></div>
        <a href={next?'#/basics/'+next:'#/courses'} className="ac-action">
          {next?'下一课 · '+basics[next].title:'进入座舱课程'}<ArrowRight/>
        </a>
      </article>
    </div>
  </div>
}
