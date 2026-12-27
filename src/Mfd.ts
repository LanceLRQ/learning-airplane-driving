import { previewApproach, type ProcedureWindow } from './procedures'
import type { FlightPlan, guidance } from './flightPlan'
import { airportPoints, waypoints, type Waypoint } from './waypoint'
import { mapPoint, type MfdPage } from './mfdPages'

// 虚构的停机位与周边地形。局部坐标单位为海里，原点在停机坪，正上方为北。
export function drawMap(g: CanvasRenderingContext2D, left: number, range: number, m:MfdPage, heading:number, {target:active,leg,from}:ReturnType<typeof guidance>,plan:FlightPlan,proc?:ProcedureWindow|null) {
  const full=m.page==='map' && !plan.mfd && !proc
  const preview=proc && proc.phase!=='menu' && proc.phase!=='modified'
  const approach=preview?previewApproach(proc):plan.approach
  const width = (full?1024:638)-left
  const radius = full?242:166, scale = radius/range
  const dx=m.pointer?.x ?? 0, dy=m.pointer?.y ?? 0
  const ink = '#071623', light = '#f2f6fa', sea = '#1d568d'
  g.save()
  g.beginPath()
  g.rect(left, 72, width, 648)
  g.clip()
  g.translate(left+width/2, 415)
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  g.lineJoin = 'round'
  function text(name: string, x: number, y: number, size: number, color = light) {
    g.font = 'bold ' + size + 'px Arial, sans-serif'
    g.lineWidth = 3
    g.strokeStyle = ink
    g.strokeText(name, x, y)
    g.fillStyle = color
    g.fillText(name, x, y)
  }
  function fill(path: string, color: string) {
    g.fillStyle = color
    g.fill(new Path2D(path))
  }
  function stroke(path: string, color: string, pixels: number) {
    g.strokeStyle = color
    g.lineWidth = pixels/scale
    g.stroke(new Path2D(path))
  }
  // 仅切换地图或量程时重算低分辨率分层设色，航图符号仍以屏幕原生分辨率绘制。
  const terrain = document.createElement('canvas')
  terrain.width = width/4
  terrain.height = 648/4
  const ctx = terrain.getContext('2d')!
  const raster = ctx.createImageData(terrain.width, terrain.height)
  const ridge = (x: number, y: number) => Math.sin(x+Math.sin(y)) + Math.cos(y+x*.6)
  for (let j = 0; j < terrain.height; j++) {
    const y = (j*4-343)/scale+dy
    for (let i = 0; i < terrain.width; i++) {
      const x = (i*4-width/2)/scale+dx
      const h = .17 - (x+y*.48)/62 + .09*ridge(x*.7,y) + .04*ridge(3*x,4*y)
      const level = Math.round(Math.max(0, Math.min(1, h))*12)/12
      const shade = 5*ridge(5*x,8*y) + 3*ridge(15*x,17*y)
      const k = (j*terrain.width+i)*4
      raster.data[k] = 62 + 143*level + shade
      raster.data[k+1] = 119 + 106*level - 91*level*level + shade
      raster.data[k+2] = 53 + 34*level + shade*.6
      raster.data[k+3] = 255
    }
  }
  ctx.putImageData(raster, 0, 0)
  g.drawImage(terrain, -width/2, -343, width, 648)
  g.save()
  g.scale(scale, scale)
  g.translate(-dx,-dy)
  fill('M38 -68L25 -42Q37 -32 15 -19L14 -9C11 -9 6 -8 7 -4S10 -2 6 -1Q5.4 -.4 5.5 1C7 3 9 -2 12 4L20 5L23 22Q34 18 42 24L29 39L35 51L27 68H90V-68Z', sea)
  fill('M9.3 -3Q11 -7 12 -3Q9 -1 9.3 -3M20 -4L33 -14L37 -6L31 -5L23 1Z', '#68884b')
  fill('M-4.5 2Q-3.2 2.7 -2.4 2.1L-1.6 2.9Q-3 3 -3.3 4L-4.3 3.2Z', sea)
  const river = 'M-60 -68Q-46 -22 -25 -23C-13 -24 -15 -5 -10 -5S-5 -2 -2 -1.5S.7 -2 1.6 -.6S3 1.6 6.5 .2'
  stroke(river, sea, Math.max(3, scale*.14))
  stroke('M-3.4 3Q-1 2.6 1.5 4T9 4L12 4M-9 14Q-.5 8 -3.5 3', sea, Math.max(2, scale*.06))
  if (!m.detail) {
    const roads = 'M-32 63L-20 26L-20 17L-6 5L-2 .8L-1 .5L1.8 .5L6 -8L13 -15L18 -44L9 -68M-90 6L-39 12L-28 5L-15 6L-7 -.1L-4 -.1L-3 -.8H1.6L2.2 -.1L2.6 1.5L8 8L31 53'
    stroke(roads, '#626434', 3.5)
    stroke(roads, '#e9c678', 1.6)
    if (range <= 10) {
      for (const [x,y] of [[-2.5,-.8],[2.7,1.6],[3.9,-3.2],[-5,3.4],[-.9,.65]]) {
        g.save()
        g.translate(x,y)
        g.rotate(x/3)
        g.fillStyle = '#c5b98360'
        for (let i = -5; i <= 5; i++) {
          for (let j = -5; j <= 5; j++) {
            if (i*i+j*j < 21 + (i*j+x*5)%9) g.fillRect(i*.14, j*.12, .115, .096)
          }
        }
        g.restore()
      }
    }
  }
  if (!m.detail || m.detail===3) {
    // 虚构航路与分层空域。细线宽度独立于量程，缩放时保留可读性。
    stroke('M-97 -22L-39 -28L-14 -6L-4.6 -3.4L3 -3.5L14 -9L28 -31L71 -36M-97 54L-42 34L-19 11L-4.6 -3.4L-7 -18L-3 -58M-19 11L-5 3.9L3 -3.5L4 -11L-3 -58M-5 3.9L4 4.3L11 15L43 26L73 28', '#253d50', 1.8)
    stroke('M-4.6 -3.4L-5 3.9L11 15L21 5L14 -9L4 -11L-7 -18L-14 -6L-19 11L-20 24L-42 34', '#824dae', 2.5)
    for (const [x,y,r] of [[0,0,4.2],[0,0,8],[-19,11,6],[14,-9,4],[-39,-28,13],[43,26,16]]) {
      if (r*scale < 30) continue
      g.beginPath()
      g.arc(x,y,r,0,Math.PI*2)
      g.lineWidth = 2.5/scale
      g.strokeStyle = '#55bcf1'
      g.setLineDash([9/scale,4/scale])
      g.stroke()
    }
    g.setLineDash([])
  }
  if (range <= 5 && m.detail!==1) {
    g.rotate(-.4)
    fill('M-.65 -.33H.52V.06H-.65Z', '#7a825f')
    stroke('M-.59 -.15V-.04H.45V-.15M-.32 -.15V-.05M.05 -.15V-.02M0 -.02V.04', '#edd56f', Math.max(1.5,scale*.018))
    g.fillStyle = '#384149'
    g.fillRect(-.62,-.19,1.1,.055)
    stroke('M-.61 -.163H.47', light, 1.5)
    if (range <= 2) {
      stroke('M-.23 .1L-.33 .12L-.46 .4L-.72 .4M.23 .1H.52L.64 -.05V-.9M-.8 -.87L-.8 .65L.73 .65', '#cab06c', 1.4)
      g.fillStyle = '#a1a499'
      g.fillRect(-.23,-.03,.47,.13)
      g.fillStyle = '#485355'
      for (let i = -4; i <= 4; i++) g.fillRect(i*.052,.074,.045,.037)
      g.fillStyle = '#f6f6e7'
      for (const x of [-.61, .42]) {
        for (let i = 0; i < 4; i++) g.fillRect(x, -.185+i*.013, .035, .006)
      }
      g.scale(1/scale,1/scale)
      text('07', -.72*scale, -.17*scale, 17)
      text('25', .58*scale, -.17*scale, 17)
    }
  }
  g.restore()

  function route(a:Waypoint,b:Waypoint,guided:boolean,program=false) {
    const start=mapPoint(m,range,a.x,a.y,full),end=mapPoint(m,range,b.x,b.y,full)
    g.save()
    g.translate(-left-width/2,-415)
    g.beginPath()
    g.moveTo(start.x,start.y)
    g.lineTo(end.x,end.y)
    g.lineWidth=11
    g.strokeStyle=ink
    g.stroke()
    g.lineWidth=guided?7:4
    g.strokeStyle=guided?'#ff54f2':program?preview?'#ffdc35':'#5de7ff':light
    g.stroke()
    g.restore()
  }
  const {points}=plan
  for (let i=1;i<points.length;i++) if (i!==leg) route(points[i-1],points[i],false)
  if (approach) {
    route(approach.transition,approach.final,false,true)
    route(approach.final,approach.airport,false,true)
  }
  if (active) route(from ?? airportPoints[0],active,true)
  // 目标名放在航段延伸的一侧，边缘处折回。相邻符号和文字优先让出目标位置。
  const targetY=active?(active.y-dy)*scale:0
  const south=active && active.y>(from?.y ?? 0)
  const originOffset=range===1?65:40
  const targetOffset=active && !active.x && !active.y?Math.max(48,originOffset):targetY < -235 || targetY<230 && south?25:-24
  // 保持航点和机场符号的像素大小，放大时只改变它们的相对位置。
  for (const {id,x,y,airport} of approach?[...waypoints,...(approach.lpv?[approach.transition]:[]),approach.final]:waypoints) {
    const selected=id===active?.id
    const program=approach && [approach.transition,approach.final,approach.airport].some(w=>w.id===id)
    const planned=program || points.some(w=>w.id===id)
    if (!selected && !planned && (m.detail===1 || m.detail===2 && !airport)) continue
    const px = (x-dx)*scale, py = (y-dy)*scale
    if (Math.abs(px)>width/2-36 || Math.abs(py)>268 || (x && Math.hypot(x,y)*scale<(selected || planned?30:82))) continue
    const offset=selected?targetOffset:!x?originOffset:y>0 && py<100?25:-24
    const gap=active && !selected?Math.abs((x-active.x)*scale)-10*active.id.length:Infinity
    if (x && !planned && gap<14 && Math.abs(py-targetY-targetOffset)<25) continue
    g.save()
    g.translate(px, py)
    if (airport && x) {
      g.beginPath()
      g.arc(0,0,11,0,Math.PI*2)
      g.fillStyle = '#3166a8'
      g.fill()
      g.strokeStyle = light
      g.lineWidth = 2
      g.stroke()
      fill('M-7 3L6 -6L8 -3L-5 6Z', light)
    } else if (x) {
      fill('M0 -9L10 8H-10Z', ink)
      fill('M0 -5L6 6H-6Z', '#eda5ff')
    }
    if (gap>8*id.length || Math.abs(py+offset-targetY-targetOffset)>29)
      text(id, 0, offset, selected?26:airport ? 21 : 17, selected?'#ff9af4':program?preview?'#ffdc35':'#5de7ff':airport ? light : '#f8bcff')
    g.restore()
  }

  // 量程环朝北，机头按停机航向绘制。静止时没有航迹。
  g.beginPath()
  g.arc(0,0,radius,0,Math.PI*2)
  g.lineWidth = 1.5
  g.strokeStyle = '#e8edfaad'
  g.stroke()
  for (let i = 0; i < 36; i++) {
    g.save()
    g.rotate(i*Math.PI/18)
    g.fillStyle = light
    g.fillRect(-1,-radius,2,i%3 ? 6 : 13)
    if (i%9 === 0) text('NESW'[i/9], 0, -radius+26, 16)
    g.restore()
  }
  g.save()
  g.translate(-dx*scale,-dy*scale)
  g.rotate(heading*Math.PI/180)
  const plane = new Path2D('M0 -26Q4 -24 4 -6L24 4V9L4 4L3 17L10 21V24L0 22L-10 24V21L-3 17L-4 4L-24 9V4L-4 -6Q-4 -24 0 -26Z')
  g.lineWidth = 4
  g.strokeStyle = ink
  g.stroke(plane)
  g.fillStyle = light
  g.fill(plane)
  g.restore()
  if (m.pointer) {
    const arrow=new Path2D('M0 0L10 34L16 22L32 17Z')
    g.stroke(arrow)
    g.fillStyle='#56f6ff'
    g.fill(arrow)
    g.fillStyle=ink
    g.fillRect(-width/2,-309,224,38)
    const bearing=(Math.atan2(dx,-dy)*180/Math.PI+360)%360
    const direction=dx || dy?String(Math.round(bearing)%360).padStart(3,'0')+'°T':'---'
    text(direction+'   '+Math.hypot(dx,dy).toFixed(1)+' NM',-width/2+112,-289,24,'#79e1ff')
  }
  g.fillStyle = '#08101cd9'
  g.fillRect(-width/2,-343,width,34)
  g.fillRect(width/2-114,-309,114,30)
  g.fillRect(width/2-101,260,101,45)
  if (approach) text((preview?'PREVIEW':approach.active?'ACTIVE':'LOADED')+'  ·  '+approach.airport.id+'  '+approach.name,0,-325,21,preview?'#ffdc35':'#5de7ff')
  else if (full) text('MAP  –  NAVIGATION MAP', 0, -325, 21, '#79e1ff')
  text('NORTH UP', width/2-57, -292, 17)
  text(range + ' NM', width/2-51, 284, 24, '#7ceaff')
  g.restore()
}
