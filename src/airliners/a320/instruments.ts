import { CanvasTexture, SRGBColorSpace } from 'three'
import { powerIndications, type PowerState } from './power'

// 课堂冻结画面。PFD 自检不能证明供电来源，SD 单独标出当前交流来源。
export function display(name:string,state:PowerState) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=768
  const c=canvas.getContext('2d')!
  const {source}=powerIndications(state)
  const green='#65ff8b',blue='#55ecff',white='#f0f3fd',amber='#ffc25f'
  c.textAlign='center'
  c.fillStyle='#080d17'
  c.fillRect(0,0,768,768)
  function label(text:string,x:number,y:number,size=28,color=white) {
    c.font='600 '+size+'px monospace'
    c.fillStyle=color
    c.fillText(text,x,y)
  }
  function line(x:number,y:number,dx:number,dy:number,color=green) {
    c.beginPath()
    c.strokeStyle=color
    c.lineWidth=3
    c.moveTo(x,y)
    c.lineTo(x+dx,y+dy)
    c.stroke()
  }
  if(source && name==='sd') {
    label('ELEC',384,59,42)
    line(321,68,126,0,white)
    for(const [x,id,on] of [[184,1,state.bat1],[584,2,state.bat2]] as const) {
      c.strokeStyle=white
      c.strokeRect(x-97,106,194,112)
      label('BAT '+id,x,141)
      label(on?'AUTO':'OFF',x,190,34,on?green:amber)
      label('AC '+id,x,346,38,green)
      line(x,373,0,61)
      line(x,434,384-x,0)
    }
    line(384,434,0,67)
    c.strokeStyle=white
    c.strokeRect(247,501,274,147)
    label(source,384,554,41,green)
    label('115 V',384,592,28,blue)
    label('400 HZ',384,628,28,blue)
    line(10,690,748,0,white)
    label('TAT +14 °C',164,740,26)
    label('13 H 42',384,740,26,green)
    label('GW -- KG',608,740,26)
  } else if(source) {
    label('SELF TEST IN PROGRESS',384,393,29,green)
  }
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  texture.flipY=false
  texture.anisotropy=4
  return texture
}
