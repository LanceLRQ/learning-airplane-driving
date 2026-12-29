import { describe, expect, it } from 'vitest'
import { locateHash, locateRoute, locateTargets, readLocateHistory, recordLocate, type LocateRecord } from './locateTraining'
import { c172Hit, airbusHit, boeingHit } from './locateInputs'
import { initialPanel } from './panel'
import { initialModes as airbus } from './airliners/a320/modes'
import { initialModes as boeing } from './airliners/737/modes'
import { explain, type Device } from './guide'

describe('独立控件定位',()=>{
  it('737 侧台手轮使用实物的左右与中立位刻字',()=>{
    expect(locateTargets['737'].find(t=>t.id==='tiller')?.mark).toBe('L / 0 / R')
  })
  it('每机目标能直达，拒绝跨机或多余路径',()=>{
    for(const aircraft of ['c172','a320','737'] as const) {
      for(const {id} of locateTargets[aircraft]) expect(locateRoute(locateHash(aircraft,id))).toEqual({aircraft,target:id})
    }
    expect(locateRoute('#/locate-training/c172/bat-1')).toBeUndefined()
    expect(locateRoute('#/locate-training/737/heading/extra')).toBeUndefined()
  })
  it('保存误点和改正，跨机分开并容忍旧值损坏',()=>{
    const values=new Map<string,string>()
    const storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
    const record:LocateRecord={aircraft:'737',target:'heading',level:'independent',correct:false,at:3}
    recordLocate(record,storage)
    recordLocate({...record,correct:true,at:4},storage)
    expect(readLocateHistory('737',storage).map(r=>r.correct)).toEqual([true,false])
    expect(readLocateHistory('c172',storage)).toEqual([])
    values.set([...values.keys()][0],JSON.stringify([{},null,record,{...record,target:'missing'}]))
    expect(readLocateHistory('737',storage)).toEqual([record])
  })
  it('C172 旋钮须左屏实际右转且有电，读数需命中 MFD 的 RPM',()=>{
    const p=initialPanel('powered'),knob=explain('Heading')!
    expect(c172Hit(p,knob,'right').success).toBe(true)
    expect(c172Hit(p,knob,'press').success).toBe(false)
    expect(c172Hit(p,{...knob,view:'mfd'},'right').success).toBe(false)
    expect(c172Hit(initialPanel('cold'),knob,'right').success).toBe(false)
    const rpm={readout:170,view:'mfd'} as Device
    expect(c172Hit(p,rpm,'press').success).toBe(true)
    expect(c172Hit(initialPanel('cold'),rpm,'press').success).toBe(false)
  })
  it('A320 铭牌不能按电瓶，拨错方向和副驾件不能通过',()=>{
    const state={...airbus('heading'),bat1:false}
    for(const name of ['bat-1Legend','bat-1Off','bat-1On']) {
      expect(airbusHit(state,name,'press','bat-1')).toMatchObject({state,success:false})
    }
    expect(airbusHit(state,'bat-1','press').state.bat1).toBe(true)
    expect(airbusHit(state,'hdg','left').success).toBe(false)
    expect(airbusHit(state,'hdg','right').state.selected.hdg).toBe(state.selected.hdg+1)
    expect(airbusHit(state,'right-pedals','press').success).toBe(false)
  })
  it('737 护盖、窗和旋钮分别命中，旋钮只有方向匹配才通过',()=>{
    const state=boeing('manual')
    expect(boeingHit(state,'bat-guard','press').state.systems.guardOpen).toBe(true)
    expect(boeingHit(state,'headingWindow','right').success).toBe(false)
    expect(boeingHit(state,'heading','press').success).toBe(false)
    expect(boeingHit(state,'heading','right').state.heading).toBe(89)
    expect(boeingHit(state,'right-tiller','press').success).toBe(false)
  })
})

it('基础题逐项拒绝相邻实物和镜像，保留原四题判据',()=>{
  const p=initialPanel('powered'),a={...airbus('heading'),bat1:false},b=boeing('manual')
  const wrong=[
    c172Hit(p,explain('NavLight'),'press','beacon'),
    c172Hit(p,{mark:'HDG'} as Device,'right','heading'),
    c172Hit(p,{readout:281,view:'mfd'} as Device,'press','rpm'),
    c172Hit(p,{no:'08'} as Device,'press','airspeed'),
    airbusHit(a,'bat-2','press','bat-1'),
    airbusHit(a,'hdg','press','hdg'),
    airbusHit(a,'bat-1','press','voltage-1'),
    airbusHit(a,'right-pedals','press','pedals'),
    boeingHit(b,'bat','press','bat-guard'),
    boeingHit(b,'hdg-sel','right','heading'),
    boeingHit(b,'ground-available','press','meters'),
    boeingHit(b,'pedal-l','press','tiller')
  ]
  for(const [i,result] of wrong.entries()) {
    expect(result.success).toBe(false)
    expect(result.state).toBe(i<4?p:i<8?a:b)
  }
})
