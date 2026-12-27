import { expect, test, vi } from 'vitest'
import { display, displayPage } from './instruments'
import { systemPower } from './systems'
import { initialModes, operateModes, type Modes } from './modes'
import { locatePart } from './cockpit'
import { readModeArea, modeDescription } from './modesInput'

test('机长主屏、导航屏与 FCU 同步。预位、截获、退出有独立可见证据，指引和 AP 分开',({onTestFinished})=>{
  const labels:string[]=[]
  const paths:string[]=[]
  const draw=()=>{}
  const context={canvas:{},beginPath:draw,stroke:draw,save:draw,restore:draw,clip:draw,moveTo:(x:number,y:number)=>paths.push(x+','+y),lineTo:draw,fillRect:draw,
    fill:draw,closePath:draw,scale:draw,strokeRect:draw,setLineDash:draw,arc:draw,fillText:(value:string)=>labels.push(value)}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
  onTestFinished(()=>{vi.unstubAllGlobals()})
  function read(name:string,state:Modes) {
    labels.length=paths.length=0
    display(name,systemPower(state),state).dispose()
    return [...labels]
  }
  const initial=initialModes('heading')
  expect(read('pfd',initial)).toEqual(expect.arrayContaining(['HDG','NAV','ALT','SPEED','1 FD 2','AP1','A/THR']))
  expect(read('nd',initial)).toContain('RIVER')
  expect(read('fcu',initial)).toEqual(expect.arrayContaining(['240','08000']))
  const off=operateModes(operateModes(initial,'ap-disc'),'fd')
  expect(read('pfd',off)).not.toContain('AP1')
  expect(read('pfd',off)).toContain('- FD 2')
  expect(paths).not.toContain('350,298')
  const right=displayPage('right-pfd',true,true)!
  expect(read(right,off)).toContain('- FD 2')
  expect(paths).toContain('350,298')
  const fpv=operateModes(off,'reference')
  read('pfd',fpv)
  expect(paths).not.toContain('414,409')
  expect(read(right,fpv)).toContain('- FD 2')
  expect(paths).toContain('414,409')
  const alt=operateModes(operateModes(initialModes('profile','B'),'alt','left'),'alt','push')
  expect(read('pfd',alt)).toEqual(expect.arrayContaining(['THR IDLE','DES','NAV','ALT']))
  expect(read('fcu',alt)).toContain('08900')
  const track=operateModes(operateModes(alt,'reference'),'vs','push')
  expect(read('fcu',track)).toEqual(expect.arrayContaining(['TRK','FPA','+0.0']))
  expect(read('pfd',track)).toContain('FPA')
  expect(read('pfd',{...initial,left:{...initial.left,running:false},right:{...initial.right,running:false}})).toEqual([])
})

test('速查可以找到真实 AP2、侧杆与自动推力断开钮、高度步进环及 FMA 而非相邻件',()=>{
  for(const [alias,node] of [['AP 2','ap-2'],['AP DISC','ap-disc'],['A/THR DISC','disc-1'],['高度步进','alt-step'],['THR CLB','pfd']])
    expect(locatePart(alias)?.view.node,alias).toBe(node)
})

test('模式栏按实际落点判读，第四列和姿态仪不替代任何读数，副驾屏不能取证',()=>{
  for(const [x,id] of [[.1,'thrust'],[.35,'vertical'],[.58,'lateral'],[.73,undefined],[.9,'status']] as const)
    expect(readModeArea('pfd',{x,y:.08})).toBe(id)
  expect(readModeArea('pfd',{x:.08,y:.5})).toBe('speed-band')
  expect(readModeArea('pfd',{x:.5,y:.5})).toBeUndefined()
  expect(readModeArea('right-pfd',{x:.1,y:.08})).toBeUndefined()
  expect(readModeArea('fcu',{x:.1,y:.08})).toBe('fcu')
  const h=initialModes('heading')
  expect(modeDescription({event:{type:'read',id:'lateral'},state:h})).toContain('HDG · NAV 预位')
  expect(modeDescription({event:{type:'read',id:'thrust'},state:h})).not.toContain('NAV')
})

test('同一发动机在 MCT 的 N1 示意高于 CL 平飞样本，全程不套用地面慢车',({onTestFinished})=>{
  const labels:string[]=[]
  const draw=()=>{}
  const context={beginPath:draw,stroke:draw,moveTo:draw,lineTo:draw,fillRect:draw,arc:draw,fillText:(value:string)=>labels.push(value)}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
  onTestFinished(()=>{vi.unstubAllGlobals()})
  function n1(state:Modes) {
    labels.length=0
    display('ewd',systemPower(state),state).dispose()
    return Number(labels[0])
  }
  const start=initialModes('thrust')
  expect(n1(start)).toBeGreaterThan(n1(operateModes(start,'thrust-1','retard')))
})
