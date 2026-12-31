import { panelExercises } from '../panelExercises'
import type { Aircraft } from '../homeStudy'
import { controls as airbus } from '../airliners/a320'
import { controls as boeing } from '../airliners/737'
import { segments } from './course'
import { workshopCards, workshopLocation } from './workshopCards'
import { a320Guide } from './a320Guide'
import { maxGuide } from './maxGuide'
import { packLabels } from './offlinePack'

export type Position={aircraft:Aircraft;chapter?:string;step?:number;shortPractice?:boolean}
type Chapter={id:string;title:string;steps:string[]}
type Link={href:string;path:string;level:'步骤'|'段落'|'目录'|'控件卡'}

const guides={a320:a320Guide,'737':maxGuide}
function jetChapters(aircraft:keyof typeof guides) {
  const controls=aircraft==='a320'?airbus:boeing
  const labels=new Map(controls.map(c=>[c.id,c.label]))
  return guides[aircraft].map(({id,title,steps})=>({id,title,steps:steps.map(([key])=>labels.get(key)!)}))
}

const chapters:Record<Aircraft,Chapter[]>={
  c172:[
    ...segments.map((s,i)=>({id:String(i+1),title:s.name,steps:s.steps.map(step=>step.title)})),
    ...workshopCards.flatMap(c=>c.segments.map(s=>({id:s.target,title:s.title,steps:s.steps.map(step=>step.title)})))
  ],
  a320:jetChapters('a320'),'737':jetChapters('737')
}

export function chaptersFor(aircraft:Aircraft) {
  return chapters[aircraft]
}

export function positionLink({aircraft,chapter,step,shortPractice}:Position):Link {
  if(shortPractice) {
    const {reference,mark}=panelExercises[aircraft]
    return {level:'控件卡',href:'/companion/#'+reference,path:packLabels[aircraft]+(aircraft==='c172'?' → 控件图鉴 → ':' → 速查 → ')+mark}
  }
  const list=chaptersFor(aircraft)
  const entry=list.find(c=>c.id===chapter)
  const name=packLabels[aircraft]
  const cold=aircraft==='c172'
  if(!entry) return {level:'目录',href:cold?'/companion/':'/companion/#'+aircraft,path:cold?'C172 入门目录':name+' 速查目录'}

  const place=cold&&workshopLocation(entry.id)
  const href='/companion/#'+(cold?'':aircraft+'/guide/')+entry.id
  let path=name+' → '
  if(!place) path+=(cold?'冷舱启动':'分段伴学')+' → 第 '+(list.indexOf(entry)+1)+' 段 · '
  else if(place.card.id==='turnaround') path+='综合伴学 → '+place.card.title+' → 第 '+(place.card.segments.indexOf(place.segment)+1)+' 段 · '
  else path+='综合伴学 → 哪里卡住了 → '
  path+=entry.title
  if(!step||!entry.steps[step-1]) return {href,path,level:'段落'}
  return {href:href+(place?'/step/':'/')+step,path:path+' → 第 '+step+' 步 · '+entry.steps[step-1],level:'步骤'}
}

// C172 步骤只有示意图标识，同一图可能用于相反动作。按教学内容对应图鉴和面板，默认先找入门操作。
const c172Controls:[chapter:string,step:number|undefined,...ids:string[]][]=[
  ['1',5,'30','ParkBrake','BrakeL','BrakeR'],['1',7,'31'],['1',11,'32','Landing','Taxi','Strobe'],
  ['1',13,'Pitot'],['1',14,'05'],['1',15,'22','FuelSelector'],['1',16,'21','FuelShutoff'],['1',17,'26','Throttle'],
  ['2',undefined,'02','Standby'],['2',1,'03'],['2',7,'01','Bat','Alt'],['2',8,'Beacon'],
  ['3',undefined,'19','Mixture','FuelPump'],['3',4,'fuel-flow'],['3',7,'33','Key'],
  ['4',1,'rpm'],['4',2,'oil-pressure'],
  ['5',1,'volts'],['5',2,'amps'],['5',4,'NavLight'],['5',5,'04','Bus1','Bus2'],['5',6,'10'],
  ['workshop/turnaround/setup',1,'COM'],['workshop/turnaround/setup',2,'05:COM ↔'],
  ['workshop/turnaround/setup',3,'07','Mic1','Listen2','COMVolume','PttL','PttR','14'],
  ['workshop/turnaround/setup',4,'Baro'],['workshop/turnaround/setup',5,'09','09:IN HG','StandbyBaro'],
  ['workshop/turnaround/setup',6,'05:D→ · DIRECT-TO','05:ENT'],['workshop/turnaround/setup',undefined,'05:NRST','05:FMS'],
  ['workshop/route-a',1,'05:CDI'],['workshop/route-a',2,'05:NAV','05:AP'],
  ['workshop/altitude-a',1,'Altitude'],['workshop/altitude-a',2,'05:VS','05:NOSE +'],['workshop/altitude-b',2,'05:NOSE −'],

  // 从复盘带入章节时，限于当时的起点与操作。
  ['1',6,'33','Key'],['1',8,'01','Bat','Alt'],['1',9,'02','Standby'],['1',10,'04','Bus1','Bus2'],
  ['1',11,'NavLight','Beacon'],['1',12,'FuelPump'],['1',18,'19','Mixture'],
  ['2',3,'05'],['2',4,'volts'],['2',5,'amps'],['2',9,'rpm'],
  ['3',9,'26','Throttle'],['3',10,'oil-pressure'],['5',7,'rpm','oil-pressure'],
  ['workshop/mfd-a',1,'01','Bat','Bus1'],['workshop/mfd-a',2,'04','Bus2'],['workshop/mfd-a',3,'volts','10:ENT'],
  ['workshop/mfd-b',1,'10'],['workshop/mfd-b',2,'04','Bus2'],['workshop/mfd-b',3,'volts','10:ENT'],
  ['workshop/com2-a',2,'05:COM ↔'],['workshop/com2-a',3,'07','Listen2','Mic1','COMVolume'],
  ['workshop/com2-b',2,'07','Listen2','Mic1','COMVolume'],['workshop/route-a',1,'navSource','05:CDI'],
  ['workshop/radio-a',1,'COM'],['workshop/radio-a',2,'05:COM ↔'],['workshop/radio-a',3,'07','Listen2','Mic1','COMVolume'],
  ['workshop/radio-b',1,'COM'],['workshop/radio-b',2,'05:COM ↔'],['workshop/radio-b',3,'07','Listen1','Mic2','COMVolume'],
  ['workshop/radio-a',4,'PttL','PttR','14'],['workshop/radio-b',4,'PttL','PttR','14'],
  ['workshop/route-b',2,'05:NAV','05:AP','armed','captured','lateral'],
  ['workshop/altitude-b',1,'Altitude'],['workshop/altitude-b',2,'05:VS'],
  ['workshop/turnaround/cold',2,'30','ParkBrake'],['workshop/turnaround/cold',3,'22','FuelSelector'],
  ['workshop/turnaround/cold',4,'21','FuelShutoff'],['workshop/turnaround/cold',5,'19','Mixture','26','Throttle'],
  ['workshop/turnaround/cold',6,'33','Key','01','Alt','Bat','02','Standby'],['workshop/turnaround/cold',7,'04','Bus1','Bus2','FuelPump'],
  ['workshop/turnaround/start',1,'02','Standby','03'],['workshop/turnaround/start',2,'volts','amps'],
  ['workshop/turnaround/start',3,'01','Alt','Bat','Beacon'],['workshop/turnaround/start',5,'fuel-flow'],
  ['workshop/turnaround/start',6,'33','Key'],['workshop/turnaround/start',7,'rpm','oil-pressure'],
  ['workshop/turnaround/running',1,'rpm','oil-pressure'],['workshop/turnaround/running',2,'volts','amps'],
  ['workshop/turnaround/running',3,'04','Bus1','Bus2','10'],
  ['workshop/turnaround/cross',1,'COM','07','Listen2','Mic1','COMVolume'],
  ['workshop/turnaround/cross',2,'Baro','09','09:IN HG','StandbyBaro'],['workshop/turnaround/cross',3,'05:D→ · DIRECT-TO'],
  ['workshop/turnaround/park',1,'30','ParkBrake','26','Throttle'],['workshop/turnaround/park',2,'04','Bus1','Bus2','FuelPump'],
  ['workshop/turnaround/park',3,'19','Mixture'],['workshop/turnaround/park',4,'rpm'],
  ['workshop/turnaround/park',5,'33','Key','01','Alt','Bat','02','Standby'],['workshop/turnaround/park',6,'22','FuelSelector']
]

export function controlPosition(aircraft:Aircraft,id:string,chapter?:string):Position {
  if(chapter!==undefined&&!chaptersFor(aircraft).some(c=>c.id===chapter)) return {aircraft}
  if(aircraft==='c172') {
    const match=c172Controls.find(([key,,...ids])=>(!chapter||key===chapter)&&ids.includes(id))
    if(!match) return chapter?{aircraft,chapter}:{aircraft}
    return {aircraft,chapter:match[0],step:match[1]}
  }

  // 同一开关既用于上电也用于关车时，从控件卡优先回到初次操作；带有原课的复盘不跨段。
  const guide=guides[aircraft]
  const entry=chapter?guide.find(c=>c.id===chapter):
    guide.find(c=>c.steps.some(([key])=>key===id))??guide.find(c=>c.related.includes(id))
  if(!entry) return {aircraft}
  const steps=entry.steps.flatMap(([key],i)=>key===id?[i+1]:[])
  return {aircraft,chapter:entry.id,step:steps.length===1?steps[0]:undefined}
}
