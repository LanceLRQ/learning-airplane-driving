import type { Progress } from './progress'

export const lessons = [1,2,3,4,5] as const
export type Lesson = typeof lessons[number]
export type Course = Lesson | 'exam'
export const lessonTitles:Record<Lesson,string> = {
  1:'找到自己',2:'读冷舱',3:'理解电源',4:'理解供油和点火',5:'启动后检查'
}

export const courseInfo:Record<Course,{summary:string;goals:string[]}> = {
  1:{
    summary:'从左座往下看，记住仪表、手柄和选油器的位置。',
    goals:['找到主屏和备用姿态仪','分清黑色油门和红色混合比手柄','找到地板上的选油器，再回正视角']
  },
  2:{
    summary:'在断电的座舱里，学会从手柄和开关的位置判断状态。',
    goals:['锁定停车刹车，核对油路','调整油门，检查混合比和航电开关','分清没有读数和读数为零']
  },
  3:{
    summary:'观察主屏通电后的变化，用转速判断发动机有没有转动。',
    goals:['测试备用电池，观察主屏自检','查看电流方向，接通主电源','读出发动机转速 RPM']
  },
  4:{
    summary:'练习点火和供油，观察松开钥匙后发动机能否持续运转。',
    goals:['查看预注时的燃油流量 FFLOW','练习何时松开钥匙、推入红杆','观察转速能否维持']
  },
  5:{
    summary:'根据两块屏幕上的读数，判断发动机、润滑和供电状态。',
    goals:['检查滑油压力是否进入绿色区','结合电压和电流判断供电状态','接通两路航电，核对双屏显示']
  },
  exam:{
    summary:'从冷舱独立完成启动，选出支持你判断的仪表读数。',
    goals:['判断发动机能否持续运转','判断滑油压力是否正常','用两处读数判断供电状态']
  }
}

export function recommended(data:Progress):Course {
  return data.completed===lessons.length ? 'exam' : data.current
}

export function courseStatus(data:Progress,course:Course):'done'|'ready'|'locked' {
  if (course==='exam') return data.passed>0 ? 'done' : 'ready'
  if (course<=data.completed) return 'done'
  return course===data.completed+1 ? 'ready' : 'locked'
}

// 成绩只保存检查项标题。用正式考核逐项核对映射，旧版本中不认识的标题不推断。
export function coldChapter(lesson:Lesson,title:string) {
  return lesson===5 && ['发电状态','航电与显示','供电'].includes(title)?'5':String(Math.max(1,lesson-1))
}

export const lessonByFinding=new Map<string,Lesson>([
  ['停车与油路',2],['备用电源',3],['主开关与信标',3],
  ['冷车预注',4],['点火准备',4],['供油与点火',4],
  ['持续运转',5],['滑油压力范围',5],['发电状态',5],['航电与显示',5],
  ['发动机',5],['滑油压力',5],['供电',5]
])
