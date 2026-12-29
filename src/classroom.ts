// 网页固定情景的能力，与资料说明和游戏验证状态分别记录。
export const classroomLevels=['可操作','有限演示','仅行程','可读','仅辨认','未证实','未装'] as const
export type ClassroomLevel=typeof classroomLevels[number]

export function matchesClassroom(level:ClassroomLevel,filter?:ClassroomLevel) {
  return !filter || level===filter || filter==='有限演示' && (level==='仅行程'||level==='可读')
}

export function classroomLabel(level:ClassroomLevel) {
  return level==='仅行程'||level==='可读'?'有限演示 · '+level:level
}

export const classroomNotes:Record<ClassroomLevel,string>={
  可操作:'在对应网页练习中操作，并核对状态变化。',
  有限演示:'只练本题给出的部分动作或读数。',
  仅行程:'在「认识座舱」可试动机构，课程系统不随试拨改变。',
  可读:'观察固定情景中的显示或指示。',
  仅辨认:'对照铭牌和位置查阅用途。',
  未证实:'可查资料，本项的目标游戏功能待核，课堂不计分。',
  未装:'此网页机型没有安装该设备。'
}
