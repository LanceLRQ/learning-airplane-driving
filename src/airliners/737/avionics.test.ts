import { expect, test } from 'vitest'
import { initialAvionics, avionicsReading, operateAvionics, type Avionics, type AvionicsAction, type AvionicsStep, type AvionicsStart } from './avionics'
import { createActor } from 'xstate'
import { avionicsComplete, avionicsLesson, nextAvionicsCheck } from './avionicsLesson'

test('CDU 与常用航电从一条有效航线开始，未收到待执行修改',()=>{
  expect(initialAvionics('A').pendingChange).toBe(false)
})

type Touch=AvionicsAction|[AvionicsAction,AvionicsStep]
const move=(s:Avionics,...keys:Touch[])=>keys.reduce<Avionics>((prev,k)=>Array.isArray(k)?operateAvionics(prev,...k):operateAvionics(prev,k),s)
const type=(text:string)=>Array.from(text,x=>'cdu-'+x as AvionicsAction)

test('冷舱、仅 BAT 和交流自检期间无航电输入读回，掉电清除未提交项，保留有效航段和代码',()=>{
  const cold=initialAvionics('A')
  const battery=move(cold,'bat-guard')
  const test=move(battery,'grd-pwr')
  for(const s of [cold,battery,test]) {
    expect(move(s,'cdu-legs','cdu-A','rtp-1','xpdr-0')).toEqual(s)
    for(const id of ['cdu','nd','rtp-active','audio-1','xpdr','xpdr-mode'] as const) expect(avionicsReading(s,id)).toBeUndefined()
  }
  const ready=move(test,'advance','cdu-legs',...type('NEROT'),'lsk-2l','exec',...type('NEK12'),'lsk-2l','cdu-4','xpdr-2')
  expect(ready.pendingChange).toEqual(['LUMAB','NEK12','VESIK'])
  const off=move(ready,'grd-off')
  expect(avionicsReading(off,'nd')).toBeUndefined()
  expect(move(off,'grd-pwr','advance')).toMatchObject({
    active:['LUMAB','NEROT','VESIK'],pendingChange:false,scratchpad:'',entry:'',code:'2000'
  })
})

test('RTE 读回航班，前后翻页和行选均不能提交暂存内容；CLR 纠错后仅 LEGS 左行接受',()=>{
  const s=move(initialAvionics('B'),'cdu-rte')
  expect(avionicsReading(s,'cdu')).toContain('LAB42')
  const via=move(s,'cdu-next',...type('LUMAX'),'lsk-1l')
  expect(via).toMatchObject({page:'VIA',scratchpad:'LUMAX',pendingChange:false,message:'INVALID ENTRY'})
  const legs=move(via,'cdu-clr','cdu-clr','cdu-B','cdu-prev','cdu-legs','exec')
  expect(legs).toMatchObject({page:'LEGS',scratchpad:'LUMAB',pendingChange:false})
  expect(move(legs,'lsk-1r')).toMatchObject({scratchpad:'LUMAB',pendingChange:false})
  const mod=move(legs,'lsk-1l')
  expect(avionicsReading(mod,'cdu')).toContain('MOD RTE 1 LEGS')
  expect(avionicsReading(mod,'exec-light')).toBe('亮')
  expect(avionicsReading(mod,'nd')).toContain('VOTEL')
  expect(move(mod,'cdu-rte','cdu-next','cdu-legs')).toEqual(mod)
  expect(move(mod,'lsk-6l')).toMatchObject({active:['VOTEL','NEROT','VESIK'],pendingChange:false})
  const act=move(mod,'exec')
  expect(avionicsReading(act,'cdu')).toContain('ACT RTE 1 LEGS')
  expect(avionicsReading(act,'exec-light')).toBe('灭')
  expect(avionicsReading(act,'nd')).toContain('LUMAB')
  expect(mod.active).toEqual(['VOTEL','NEROT','VESIK'])
})

test('非指定答案也能录入，空暂存可抄录、错误点或重复点不能污染原修改，DEL 与 ERASE 分开',()=>{
  const active=move(initialAvionics('B'),'cdu-legs')
  expect(move(active,'lsk-3l').scratchpad).toBe('VESIK')
  const mod=move(active,...type('NEK12'),'lsk-3l')
  expect(mod.pendingChange).toEqual(['VOTEL','NEROT','NEK12'])
  for(const keys of [type('Q99'),type('NEROT'),['cdu-del'] as const]) {
    const error=move(mod,...keys,'lsk-3l')
    expect(error.message).toBeTruthy()
    expect(move(error,'exec').active).toEqual(['VOTEL','NEROT','VESIK'])
    expect(error.pendingChange).toEqual(['VOTEL','NEROT','NEK12'])
  }
  expect(move(mod,...type('LUQ34'),'lsk-1l','exec').active).toEqual(['LUQ34','NEROT','NEK12'])
})

test('RTP 分台选频、双圈和交换独立，ACP 监听还需有音量；已现用起点不强迫交换',()=>{
  const s=initialAvionics('radio-A')
  const wrong=move(s,'rtp-swap','rtp-1')
  expect(avionicsReading(wrong,'rtp-active')).toBe('121.900')
  expect(avionicsReading(wrong,'rtp-standby')).toBe('124.250')
  const active=move(wrong,'rtp-swap')
  expect(avionicsReading(active,'rtp-active')).toBe('124.250')
  expect(avionicsReading(active,'audio-1')).toContain('关')
  const listening=move(active,'audio-1')
  expect(avionicsReading(listening,'audio-1')).toContain('监听')
  expect(avionicsReading(move(listening,['audio-1','back'],['audio-1','back']),'audio-1')).toContain('静音')
  expect(move(listening,['audio-1','read'])).toEqual(listening)
  const ready=move(initialAvionics('radio-B'),'rtp-1','audio-1')
  expect(avionicsReading(ready,'rtp-active')).toBe('123.850')
  const tuned=move(initialAvionics('radio-C'),'rtp-1','rtp-coarse','rtp-fine')
  expect(avionicsReading(tuned,'rtp-active')).toBe('121.900')
  expect(avionicsReading(tuned,'rtp-standby')).toBe('124.250')
  expect(avionicsReading(move(tuned,['rtp-fine','back'],['rtp-coarse','back']),'rtp-standby')).toBe('123.225')
})

test('ATC 四位八进制带前导零，部分输入不作有效码，纠错、方式、选机和 IDENT 分离',()=>{
  const start=initialAvionics('atc-A')
  const partial=move(start,'xpdr-0','xpdr-7','xpdr-clr','xpdr-6','xpdr-1')
  expect(partial).toMatchObject({code:'2000',entry:'061'})
  expect(avionicsReading(partial,'xpdr')).toBe('061-')
  const valid=move(partial,'xpdr-2','xpdr-ident')
  expect(avionicsReading(valid,'xpdr')).toBe('0612')
  expect(avionicsReading(valid,'xpdr-mode')).toBe('STBY')
  const mode=move(valid,'xpdr-select',['xpdr-mode','forward'],['xpdr-mode','forward'])
  expect(mode).toMatchObject({unit:2,code:'0612'})
  expect(avionicsReading(mode,'xpdr-mode')).toBe('XPNDR')
  expect(move(mode,['xpdr-mode','read'])).toEqual(mode)
  expect(avionicsReading(move(mode,['xpdr-mode','back']),'xpdr-mode')).toBe('ALT OFF')
})

function lesson(input:AvionicsStart) {
  const actor=createActor(avionicsLesson,{input}).start()
  const context=()=>actor.getSnapshot().context
  return {
    context,
    tap(...actions:Touch[]) {
      for(const a of actions) {
        const [id,step]=Array.isArray(a)?a:[a]
        actor.send({type:'touch',id,step})
      }
    },
    answer(choice:number) {actor.send({type:'answer',choice})},
    reset() {actor.send({type:'reset',start:input})},
    passed:()=>avionicsComplete(context())
  }
}

test('A 从冷舱核对 RTE、LEGS，先撤回保留原样，实际执行后须重读 ACT 与 ND，动作可回放',()=>{
  const r=lesson('A')
  r.tap('cdu','nd','bat-guard','grd-pwr','advance','cdu-rte','cdu','cdu-legs','cdu')
  r.tap(...type('NEROT'),'cdu','lsk-2l','cdu','nd','lsk-6l','cdu')
  expect(r.context().state.active).toEqual(['LUMAB','RINAX','VESIK'])
  r.answer(1)
  expect(r.passed()).toBe(false)
  r.tap(...type('NEROT'),'cdu','lsk-2l','cdu','exec','cdu')
  expect(nextAvionicsCheck(r.context())?.target).toBe('nd')
  r.tap('nd')
  r.answer(0)
  expect(r.passed()).toBe(false)
  r.answer(1)
  expect(r.passed()).toBe(true)
  const played=lesson('A')
  for(const {id,step,choice} of r.context().history) {
    if(id) played.tap(step?[id,step]:id)
    else played.answer(choice!)
  }
  expect(played.context()).toEqual(r.context())
  r.tap('gpu')
  expect(r.passed()).toBe(false)
  r.reset()
  expect(r.context().history).toEqual([])
  expect(r.context().state).toEqual(initialAvionics('A'))
})

test('A 先执行没有撤回证据，B 换起点后只按 EXEC 或只读一个显示不能通过，先看 ND 再看 ACT 也可',()=>{
  const a=lesson('A')
  a.tap('bat-guard','grd-pwr','advance','cdu-rte','cdu','cdu-legs','cdu',...type('NEROT'),'cdu','lsk-2l','cdu','exec','nd','cdu')
  a.answer(1)
  expect(a.passed()).toBe(false)
  const b=lesson('B')
  b.tap('cdu-rte','cdu','cdu-legs','cdu',...type('LUMAB'),'cdu','lsk-1l','cdu','nd','exec','nd')
  b.answer(2)
  expect(b.passed()).toBe(false)
  b.tap('cdu')
  b.answer(2)
  expect(b.passed()).toBe(true)
  b.tap(...type('NEK12'),'lsk-2l')
  b.answer(2)
  expect(b.passed()).toBe(false)
  b.tap('lsk-6l','cdu','nd')
  b.answer(2)
  expect(b.passed()).toBe(true)
})

test.each([
  ['radio-A',['rtp-1','rtp-swap','audio-1'],0],
  ['radio-B',['rtp-1','audio-1'],1],
  ['radio-C',['rtp-1','rtp-coarse','rtp-fine','rtp-swap'],2]
] as const)('电台 %s 需读灯、现用窗和监听钮，调错后恢复须重新核对', (start,actions,answer)=>{
  const r=lesson(start)
  r.tap(...actions,'rtp-on-1','rtp-standby',['audio-1','read'])
  r.answer(answer)
  expect(r.passed()).toBe(false)
  r.tap('rtp-active')
  r.answer(answer)
  expect(r.passed()).toBe(true)
  r.tap('rtp-0','rtp-1')
  r.answer(answer)
  expect(r.passed()).toBe(false)
  r.tap('rtp-on-1','rtp-active')
  r.answer(answer)
  expect(r.passed()).toBe(true)
})

test('代码、设备和方式要分别点读，新输入、复位、无效读回或拨两档返回均不能假通过',()=>{
  const a=lesson('atc-A')
  a.tap('xpdr-0','xpdr-6','xpdr-1','xpdr-2','xpdr',['xpdr-select','read'])
  a.answer(2)
  expect(a.passed()).toBe(false)
  a.tap(['xpdr-mode','read'])
  a.answer(2)
  expect(a.passed()).toBe(true)
  a.tap('xpdr-0','xpdr')
  a.answer(2)
  expect(a.passed()).toBe(false)
  const b=lesson('atc-B')
  b.tap('xpdr-select',['xpdr-mode','back'],['xpdr-mode','back'],['xpdr-mode','read'],['xpdr-select','read'],'xpdr')
  b.answer(0)
  expect(b.passed()).toBe(true)
  b.tap(['xpdr-mode','forward'],['xpdr-mode','back'])
  b.answer(0)
  expect(b.passed()).toBe(false)
})

test('提前执行、误改其他行、MOD 页有残余字符时，提示能逐步带回正确计划',()=>{
  for(const wrong of [
    ['cdu-legs',...type('NEROT'),'lsk-2l','exec'],
    ['cdu-legs',...type('LUQ34'),'lsk-3l','exec'],
    ['cdu-rte','cdu','cdu-legs','cdu',...type('NEROT'),'cdu','lsk-2l','cdu-Z'],
    ['cdu-rte','cdu','cdu-legs','cdu',...type('NEK12'),'lsk-3l','exec',...type('NEROT'),'cdu','lsk-2l','exec']
  ] as Touch[][]) {
    const r=lesson('A')
    r.tap('bat-guard','grd-pwr','advance',...wrong)
    const path=followHints(r)
    r.answer(1)
    expect(r.passed(),path.join(' ')).toBe(true)
    expect(r.context().state.active).toEqual(['LUMAB','NEROT','VESIK'])
  }
})

test('未点读暂存行或 MOD 直接执行，仍需再次证明送入、执行与两处读回',()=>{
  for(const skip of ['scratch','mod']) {
    const r=lesson('B')
    r.tap('cdu-rte','cdu','cdu-legs','cdu',...type('LUMAB'))
    if(skip!=='scratch') r.tap('cdu')
    r.tap('lsk-1l')
    if(skip!=='mod') r.tap('cdu')
    r.tap('exec','cdu','nd')
    r.answer(2)
    expect(r.passed()).toBe(false)
  }
})

test('点读方式按 EXEC、ATC 数字、音量钮和拨杆均不触发动作',()=>{
  const ready=move(initialAvionics('B'),'cdu-legs',...type('LUMAB'),'lsk-1l')
  const result=move(ready,['exec','read'],['xpdr-3','read'],['audio-1','read'],['grd-off','read'])
  expect(result).toEqual(ready)
})

function followHints(r:ReturnType<typeof lesson>) {
  const path:AvionicsAction[]=[]
  for(let i=0;i<65;i++) {
    const next=nextAvionicsCheck(r.context())
    if(!next) break
    path.push(next.target)
    r.tap(next.target)
  }
  return path
}

test.each([false,true])('B 把 LUMAB 放在 2L，提示先释放占用行再完成 1L，已执行 %s',executed=>{
  const r=lesson('B')
  r.tap('cdu-rte','cdu','cdu-legs','cdu',...type('LUMAB'),'cdu','lsk-2l')
  if(executed) r.tap('exec')
  const {active,pendingChange}=r.context().state
  expect(pendingChange||active).toEqual(['VOTEL','LUMAB','VESIK'])
  const path=followHints(r)
  expect(path.find(id=>id.startsWith('lsk-'))).toBe('lsk-2l')
  expect(r.context().state.active).toEqual(['LUMAB','NEROT','VESIK'])
  r.answer(2)
  expect(r.passed(),path.join(' ')).toBe(true)
})

test.each([false,true])('B 漏读 1L 的 LUMAB，点读后写回 2L 不能补证，先改过 2L %s',changed=>{
  const r=lesson('B')
  r.tap('cdu-rte','cdu','cdu-legs','cdu',...type('LUMAB'),'lsk-1l')
  if(changed) r.tap(...type('RINAX'),'lsk-2l',...type('NEROT'))
  else r.tap('lsk-2l')
  r.tap('cdu','lsk-2l','cdu','exec','cdu','nd')
  r.answer(2)
  expect(r.passed()).toBe(false)
  const path=followHints(r)
  r.answer(2)
  expect(r.passed(),path.join(' ')).toBe(true)
})

test('B 先读回并送入 1L，再修复另一行，仍须重新点读 MOD，保留 1L 读回',()=>{
  const r=lesson('B')
  r.tap('cdu-rte','cdu','cdu-legs','cdu',...type('LUMAB'),'cdu','lsk-1l','cdu')
  r.tap(...type('RINAX'),'lsk-2l',...type('NEROT'),'lsk-2l')
  expect(nextAvionicsCheck(r.context())?.target).toBe('cdu')
  r.tap('cdu','exec','cdu','nd')
  r.answer(2)
  expect(r.passed()).toBe(true)
})

test('B 漏读后原样写回 1L 不能补证，未执行时提示撤回并重做',()=>{
  const r=lesson('B')
  r.tap('cdu-rte','cdu','cdu-legs','cdu',...type('LUMAB'),'lsk-1l','lsk-1l','cdu','lsk-1l','cdu')
  expect(nextAvionicsCheck(r.context())?.target).toBe('lsk-6l')
  const path=followHints(r)
  r.answer(2)
  expect(r.passed(),path.join(' ')).toBe(true)
})

test('B 漏读后把错误的第二行一并执行，提示能还原并重做',()=>{
  const r=lesson('B')
  r.tap('cdu-rte','cdu','cdu-legs','cdu',...type('LUMAB'),'lsk-1l',...type('RINAX'),'lsk-2l','exec')
  const path=followHints(r)
  r.answer(2)
  expect(r.passed(),path.join(' ')).toBe(true)
})

test.each([false,true])('A 撤回前已点读原航段 %s，撤回后点读不能补齐前后两次核对',before=>{
  const r=lesson('A')
  const change:Touch[]=[...type('NEROT'),'cdu','lsk-2l','cdu']
  r.tap('grd-pwr','bat-guard','advance','cdu-rte','cdu','cdu-legs')
  if(before) r.tap('cdu')
  r.tap(...change,'lsk-6l','cdu',...change,'exec','cdu','nd')
  r.answer(1)
  expect(r.passed()).toBe(before)
  if(!before) {
    const path=followHints(r)
    expect(path).toContain('lsk-6l')
    r.answer(1)
    expect(r.passed(),path.join(' ')).toBe(true)
  }
})

test('A 漏读原航段，撤回后连续点读仍须再改再撤回，按提示能完成',()=>{
  const r=lesson('A')
  r.tap('grd-pwr','bat-guard','advance','cdu-rte','cdu','cdu-legs',...type('NEROT'),'cdu','lsk-2l','cdu','lsk-6l','cdu')
  expect(r.context().seen.original).toBe(true)
  expect(r.context().seen.restored).toBeFalsy()
  r.tap('cdu')
  expect(r.context().seen.restored).toBeFalsy()
  const path=followHints(r)
  expect(path).toContain('lsk-6l')
  r.answer(1)
  expect(r.passed(),path.join(' ')).toBe(true)
})
