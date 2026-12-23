import type { FlightLesson } from './course'
import { setup } from './setup'
import { taxi } from './taxi'
import { briefing } from './briefing'

export const lessons:FlightLesson[]=[setup,taxi,briefing]
