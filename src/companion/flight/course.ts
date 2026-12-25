import type { ComponentType } from 'react'
import type { DetailSpot } from '../figures'
import type { TaskId } from './progress'

export type FlightLesson = {
  id:TaskId
  title:string
  goal:string
  before:string
  cues:[string,string,string]
  question:string
  steps:{title:string;action:string;where:string;why:string;check:string;spot?:DetailSpot}[]
  issues:{id:string;symptom:string;explain:string;next:string;revisit?:TaskId}[]
  Practice:ComponentType
}
