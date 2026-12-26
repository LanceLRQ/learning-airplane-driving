// 仅用于演示相对变化。未按具体游戏版本或实机行程标定。
export type Inputs={Roll:number;Pitch:number;Rudder:number;flapAngle:number;TrimWheel?:number}

export function surfaceAngles({Roll,Pitch,Rudder,flapAngle,TrimWheel=0}:Inputs) {
  // GLB 横轴正角使后缘下偏，偏航轴正角使后缘向右。
  const elevator=Pitch*(Pitch>0?-24:-18)
  return {
    AileronL:Roll*(Roll>0?15:20),AileronR:-Roll*(Roll>0?20:15),
    ElevatorL:elevator,ElevatorR:elevator,Rudder:Rudder*20,
    // 机头向下配平时，配平片相对右升降舵上偏。停机不联动升降舵。
    TrimTab:TrimWheel*22,FlapL:flapAngle,FlapR:flapAngle
  }
}

// 对齐来流的二维示意。取 5°、80 kt 时两对力平衡作为相对标尺。
export function forces(alpha:number,speed:number) {
  const q=(speed/80)**2
  const separated=Math.max(0,alpha-15)
  const lift=(alpha<=15?(alpha+3)/8:2.25-.15*separated)*q
  const drag=(.22+.08*(alpha/5)**2+.1*separated)*q
  return {lift,drag,weight:1,thrust:.3,stalled:alpha>15}
}

// 风向和机头方向使用同一北向基准，风向表示来向。
export function resolveWind(heading:number,from:number,knots:number) {
  const angle=(from-heading)*Math.PI/180
  return {head:knots*Math.cos(angle),cross:knots*Math.sin(angle)}
}

export const standardUnits={
  kt:{name:'速度',unit:'kt',to:'km/h',sample:90,convert:(v:number)=>v*1.852},
  nm:{name:'距离',unit:'NM',to:'km',sample:12,convert:(v:number)=>v*1.852},
  ft:{name:'高度',unit:'ft',to:'m',sample:3000,convert:(v:number)=>v*.3048},
  pressure:{name:'气压',unit:'inHg',to:'hPa',sample:29.92,convert:(v:number)=>v*33.86388667},
  mach:{name:'马赫数',unit:'Mach',to:'m/s',sample:.78,convert:(v:number)=>v*340.3}
}
