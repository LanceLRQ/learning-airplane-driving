import { CanvasTexture, CircleGeometry, Mesh, MeshStandardMaterial, SRGBColorSpace } from 'three'

// 装在原表壳的玻璃下。刻度、气压窗、两针和轴帽共用一张有背光的表盘。
export function standbyAltimeter() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=768
  const g=canvas.getContext('2d')!
  const map=new CanvasTexture(canvas)
  map.anisotropy=4
  map.colorSpace=SRGBColorSpace
  const face=new Mesh(new CircleGeometry(.033,64),new MeshStandardMaterial({
    map,roughness:.86,emissiveMap:map,emissive:'#ffcd91'
  }))
  face.name='AltimeterFace'
  face.position.set(.261,-.249,-.61625)
  face.receiveShadow=true
  g.translate(384,384)
  g.scale(384/33,384/33)
  g.textAlign='center'
  g.textBaseline='middle'
  const white='#fcf9ed'
  const cap=g.createLinearGradient(-2,-2,2,2)
  for (const [stop,color] of [[0,'#c2c3c4'],[.25,'#575960'],[.68,'#212226'],[1,'#777b81']] as const)
    cap.addColorStop(stop,color)
  let last:number|undefined,previousFeet:number
  function update(feet:number,setting:number,light:number) {
    face.material.emissiveIntensity=1.26*light
    if (last===setting && feet===previousFeet) return
    last=setting
    previousFeet=feet
    g.fillStyle='#121416'
    g.fillRect(-33,-33,66,66)
    g.fillStyle=white
    g.font='bold 5.7px Arial'
    for (let i=0;i<50;i++) {
      const a=i*Math.PI/25
      g.save()
      g.rotate(a)
      g.fillRect(i%5?-.31:-.58,-30.7,i%5?.62:1.16,i%5?3.3:5.6)
      g.restore()
      if (!(i%5)) g.fillText(String(i/5),21.7*Math.sin(a),-21.7*Math.cos(a))
    }
    g.font='bold 3.5px Arial'
    g.fillText('ALT',0,10)
    g.font='bold 2.4px Arial'
    g.fillText('FEET',0,13.5)
    // 长针一转 1000 ft，短针一转 10000 ft。过零时两针继续逆时针走。
    for (const [period,path] of [
      [10000,'M-1.8 4V-11H-3.1L0-18L3.1-11H1.8V4Z'],
      [1000,'M-1.6 5L-.65-20H-1.45L0-29L1.45-20H.65L1.6 5Z']
    ] as const) {
      g.save()
      g.rotate(feet/period*2*Math.PI)
      g.lineWidth=.65
      g.strokeStyle='#0e1011'
      const needle=new Path2D(path)
      g.stroke(needle)
      g.fill(needle)
      g.restore()
    }
    g.fillStyle='#747474'
    g.fillRect(5,-3.7,18.5,7.4)
    g.fillStyle='#030303'
    g.fillRect(5.35,-3.35,17.8,6.7)
    g.fillStyle=white
    g.font='bold 5.55px Arial'
    g.fillText((setting/100).toFixed(2),14.25,.25)
    if (feet<0) {
      g.fillStyle='#111214'
      g.fillRect(-18,-3.5,14,7)
      g.fillStyle='#ffd473'
      g.font='bold 4.4px Arial'
      g.fillText('NEG',-11,0)
    }
    for (const [radius,color] of [[3.2,'#060707'],[2.86,cap],[1.5,'#0e0e10']] as const) {
      g.beginPath()
      g.arc(0,0,radius,0,Math.PI*2)
      g.fillStyle=color
      g.fill()
    }
    map.needsUpdate=true
  }
  function dispose() {
    face.geometry.dispose()
    face.material.dispose()
    map.dispose()
  }
  return {face,update,dispose}
}
