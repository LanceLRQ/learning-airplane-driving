export type Sweep={offset:number;whites:number|null;speed:number}

// 固定第一帧，每组只换第二帧的一条线索。读数只用于比较。
export const first:Sweep={offset:0,whites:2,speed:68}
export const sequences:Sweep[]=[
  first,{...first,speed:63},{...first,whites:3},{...first,whites:1},
  {...first,whites:null},{...first,offset:27},{...first,offset:-27},{...first,speed:73}
]

export const lamps=(whites:number|null)=>whites===null?'灯色不清':whites+' 白 '+(4-whites)+' 红'

export function compare({offset,whites,speed}:Sweep) {
  const side=offset<0?'左':'右'
  const drift=offset?side+'移':'居中'
  const path=whites===null?'未知':whites>2?'偏高':whites<2?'偏低':'线上'
  const trend=speed<first.speed?'减小':speed>first.speed?'增大':'不变'
  return [
    {label:'中线',choices:['左移','居中','右移'],answer:drift,
      why:offset?'入口中线从机头黄线处向'+side+'移。判断飞机偏向哪边，还要核对视角、机头方向和风。':'两次 36 入口都对着机头标记，边线向两侧均匀展开。'},
    {label:'高低',choices:['偏高','线上','偏低','未知'],answer:path,
      why:whites===null?'第二次看不清四灯，无法判断相对下滑线的高低。中线和空速都不能代替灯光。':
        '第二次 '+lamps(whites)+'，'+(whites===2?'在灯光指示的下滑线上。':(whites>2?'白':'红')+'灯变多，相对下滑线'+path+'。')},
    {label:'空速',choices:['减小','不变','增大'],answer:trend,
      why:'空速带从 '+first.speed+' 到 '+speed+' KIAS，读数'+trend+'。是否符合本机构型，还要查本局检查单。'}
  ]
}
