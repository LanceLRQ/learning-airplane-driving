import { createExamLog } from '../examLog'
import { examCases, replayExam } from './exam'

export { examCases, replayExam }
export { kinds } from '../examLog'
export const {examPrefix,loadExams,saveExam,clearExams}=createExamLog('a320',examCases(),replayExam)
export type ExamEntry=Parameters<typeof saveExam>[0]
export type ExamRecord=ReturnType<typeof loadExams>['records'][number]
