import type { FlightLesson } from './course'
import { setup } from './setup'
import { taxi } from './taxi'
import { briefing } from './briefing'
import { takeoff } from './takeoff'
import { climb } from './climb'
import { turns } from './turns'
import { mission } from './mission'

export const lessons:FlightLesson[]=[setup,taxi,briefing,takeoff,climb,mission,turns]
