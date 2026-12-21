import { useLayoutEffect, useMemo } from 'react'
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace, type Mesh } from 'three'
import { light, type Panel } from './panel'

export const readout = (powered: boolean, rpm: number) => powered ? rpm + ' RPM' : null

// 姿态、航向、频率等是固定的画质样本，只有主电源、调光和转速接入试件。
function draw(g: CanvasRenderingContext2D, bat: boolean, alt: boolean, rpm: number) {
  const value = readout(bat, rpm)
  const white = '#f4f7fa', black = '#05080d', grey = '#a0b1c1'
  g.fillStyle = value === null ? '#040505' : black
  g.fillRect(0, 0, 1024, 768)
  if (value === null) return

  const cyan = '#5de7ff', green = '#52f882', yellow = '#ffdc35', magenta = '#ff60f6'
  const degree = Math.PI / 180
  g.textAlign = 'center'
  g.textBaseline = 'middle'

  function label(text: string, x: number, y: number, size: number, color = white) {
    g.font = `bold ${size}px Arial, "PingFang SC", "Microsoft YaHei", sans-serif`
    g.fillStyle = color
    g.fillText(text, x, y)
  }
  function box(x: number, y: number, w: number, h: number, color = black) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function line(x: number, y: number, endX: number, endY: number, width = 3, color = white) {
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(endX, endY)
    g.lineWidth = width
    g.strokeStyle = color
    g.stroke()
  }
  function shape(color: string, points: number[], border?: string) {
    g.beginPath()
    g.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
    g.closePath()
    g.fillStyle = color
    g.fill()
    if (border) {
      g.lineWidth = 3
      g.strokeStyle = border
      g.stroke()
    }
  }

  // 顶栏与四角标识用来核对 GLB 的 UV 方向。
  for (const [i, y] of [21, 53].entries()) {
    label('NAV' + (i + 1), 88, y, 20, grey)
    label(i ? '112.20' : '110.30', 174, y, 26, i ? white : green)
    label(i ? '109.20' : '113.90', 284, y, 26)
    label(i ? '123.450' : '118.300', 730, y, 26)
    label(i ? '119.800' : '121.700', 845, y, 26, i ? white : green)
    label('COM' + (i + 1), 935, y, 20, grey)
  }
  for (const x of [350, 674]) line(x, 6, x, 65, 2, grey)
  label('样件测试', 512, 37, 39, '#ffc24b')
  const keys = ['', 'ENGINE', 'PFD', 'OBS', 'CDI', 'DME', 'XPDR', 'IDENT', 'TMR', 'NRST', 'ALERTS', '']
  line(0, 720, 1024, 720, 2, grey)
  keys.forEach((key, i) => {
    const x = i * 1024 / keys.length
    if (i) line(x, 721, x, 768, 2, grey)
    label(key, x + 43, 745, 19)
  })
  for (const [i, mark] of ['A', 'B', 'C', 'D'].entries()) {
    const x = i % 2 ? 997 : 27, y = i < 2 ? 36 : 744
    box(x - 17, y - 17, 34, 34, cyan)
    label(mark, x, y + 1, 28, black)
  }

  // 左侧发动机仪表。刻度以百转为单位，数字窗显示完整转速。
  g.save()
  g.translate(124, 195)
  g.beginPath()
  g.arc(0, 0, 81, 155 * degree, 385 * degree)
  g.lineWidth = 7
  g.strokeStyle = green
  g.stroke()
  for (let i = 0; i <= 30; i++) {
    const angle = (i / 30 - .5) * 230 * degree
    g.save()
    g.rotate(angle)
    line(0, -84, 0, i % 5 ? -73 : -65, i % 5 ? 2 : 4)
    g.restore()
    if (i % 5 === 0) label(String(i), 101 * Math.sin(angle), -101 * Math.cos(angle), 21)
  }
  g.rotate((rpm / 3000 - .5) * 230 * degree)
  shape(white, [-7, 9, 0, -77, 7, 9], black)
  g.restore()
  label('×100', 124, 223, 20, grey)
  label(value, 124, 271, 46, green)
  for (const [i, title] of ['OIL PRES', 'OIL TEMP', 'FUEL FLOW'].entries()) {
    const y = 331 + i * 74
    label(title, 91, y, i === 0 ? 33 : 26)
    label('—', 207, y, 41)
    box(19, y + 27, 210, 7, '#728290')
    for (let j = 0; j <= 6; j++) box(18 + j * 35, y + 22, 3, 17, grey)
  }
  line(18, 554, 74, 554, 2, grey)
  line(174, 554, 230, 554, 2, grey)
  label('ELEC', 124, 555, 24, grey)
  label('BAT', 59, 609, 33)
  label('ON', 184, 609, 33, green)
  label('ALT', 59, 668, 33)
  label(alt ? 'ON' : 'OFF', 184, 668, 33, alt ? green : white)

  // 姿态指引。以飞机符号中心为原点绘制滚转与俯仰刻度。
  const horizon = g.createLinearGradient(0, 72, 0, 719)
  horizon.addColorStop(0, '#1051aa')
  horizon.addColorStop(.35, '#3298ea')
  horizon.addColorStop(.36, '#a76e3f')
  horizon.addColorStop(1, '#694020')
  g.fillStyle = horizon
  g.fillRect(248, 72, 776, 647)
  line(248, 300, 1024, 300, 4)
  g.save()
  g.translate(608, 300)
  for (const angle of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) {
    g.save()
    g.rotate(angle * degree)
    line(0, -190, 0, angle % 30 ? -204 : -216, 4)
    g.restore()
  }
  shape(white, [-12, -210, 12, -210, 0, -190])
  shape(white, [-11, -169, 11, -169, 0, -187])
  box(-14, -164, 28, 7, white)
  for (let i = -6; i <= 6; i++) {
    if (i === 0) continue
    const w = i % 2 ? 15 : i % 4 ? 34 : 70
    line(-w, i * 20, w, i * 20)
    if (i % 4 === 0) {
      label('10', -93, i * 20, 24)
      label('10', 93, i * 20, 24)
    }
  }
  for (const side of [-1, 1]) {
    g.save()
    g.scale(side, 1)
    shape(yellow, [0, 0, 71, 27, 57, 8, 0, -8], black)
    shape(yellow, [94, -6, 186, -6, 186, 6, 115, 6], black)
    g.restore()
  }
  g.restore()

  // 左右读数带与垂直速度刻度。
  box(266, 135, 120, 312, '#14283fa8')
  box(828, 135, 130, 312, '#14283fa8')
  box(266, 94, 120, 41)
  box(828, 94, 130, 41)
  label('KIAS', 326, 116, 26, cyan)
  label('1500 FT', 893, 116, 26, cyan)
  for (let i = 1; i <= 6; i++) {
    const y = 300 - i * 24
    line(i % 2 ? 372 : 360, y, 386, y)
    if (i % 2 === 0) label(String(i * 5), 318, y, 30)
  }
  for (let i = -14; i <= 15; i++) {
    const y = 300 - i * 10
    line(828, y, i % 5 ? 840 : 850, y)
    if (i % 5 === 0) label(String(500 + i * 20), 902, y, 30)
  }
  shape(black, [261, 267, 362, 267, 386, 300, 362, 333, 261, 333], white)
  shape(black, [823, 300, 847, 267, 960, 267, 960, 333, 847, 333], white)
  label('0', 319, 303, 52)
  label('500', 901, 303, 48)
  box(963, 154, 61, 292, '#14283fa8')
  for (let i = -4; i <= 4; i++) {
    line(963, 300 + i * 32, i % 2 ? 973 : 981, 300 + i * 32)
    if (i % 2 === 0) label(String(Math.abs(i / 2)), 1000, 301 + i * 32, 22)
  }
  shape(white, [961, 300, 983, 287, 983, 313])
  box(266, 447, 120, 38)
  box(828, 447, 130, 38)
  label('GS  0 KT', 326, 467, 24)
  label('29.92 IN', 893, 467, 25, cyan)

  // 航向罗盘与 GPS 航道指针。
  g.save()
  g.translate(608, 585)
  g.beginPath()
  g.arc(0, 0, 128, 0, 2 * Math.PI)
  g.fillStyle = '#11161ee0'
  g.fill()
  g.lineWidth = 2
  g.strokeStyle = grey
  g.stroke()
  for (let i = 0; i < 72; i++) {
    g.save()
    g.rotate(i * 5 * degree)
    line(0, -127, 0, i % 2 ? -119 : -110, i % 2 ? 2 : 4)
    if (i % 6 === 0) label(i % 18 ? String(i / 2) : 'NESW'[i / 18], 0, -92, 24)
    g.restore()
  }
  shape(cyan, [-19, -132, 19, -132, 19, -115, 0, -124, -19, -115])
  shape(magenta, [0, -77, 16, -50, 4, -55, 4, 77, -4, 77, -4, -55, -16, -50])
  for (const x of [-60, -40, 40, 60]) box(x - 3, -3, 6, 6, white)
  line(0, -31, 0, 34, 7)
  line(-34, -4, 34, -4, 5)
  line(-15, 27, 15, 27, 5)
  g.restore()
  box(551, 415, 114, 41)
  label('360°', 608, 437, 34)
  box(266, 523, 167, 38)
  box(828, 523, 173, 38)
  label('HDG  360°', 349, 544, 26, cyan)
  label('CRS  360°', 914, 544, 26, magenta)
  label('GPS', 797, 605, 26, magenta)
  box(248, 669, 179, 43)
  box(775, 669, 249, 43)
  label('OAT   — °C', 338, 692, 24)
  label('XPDR   1200   STBY', 900, 692, 23)
}

type Inputs = { screen: Mesh; p: Panel; rpm: number }
export function Instruments({ screen, p, rpm }: Inputs) {
  const display = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 768
    const map = new CanvasTexture(canvas)
    map.flipY = false
    map.colorSpace = SRGBColorSpace
    return { g: canvas.getContext('2d')!, map, material: new MeshBasicMaterial({ map, toneMapped: false }) }
  }, [])
  useLayoutEffect(() => {
    const original = screen.material
    screen.material = display.material
    return () => {
      screen.material = original
      display.material.dispose()
      display.map.dispose()
    }
  }, [screen, display])
  useLayoutEffect(() => {
    draw(display.g, p.bat, p.alt, rpm)
    display.map.needsUpdate = true
  }, [display, p.bat, p.alt, rpm])
  useLayoutEffect(() => {
    display.material.color.setScalar(p.bat ? light(p) : 1)
  }, [display, p])
  return null
}
