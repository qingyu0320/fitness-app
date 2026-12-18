export interface Exercise {
  id: string
  name: string
  muscle: string
}

export interface PlanExercise {
  exerciseId: string
  sets: number
  reps: number
  weight: number
}

export interface Plan {
  id: string
  name: string
  exercises: PlanExercise[]
}

export interface SetEntry {
  weight: number
  reps: number
  done: boolean
}

export interface LoggedExercise {
  exerciseId: string
  name: string
  sets: SetEntry[]
}

export interface WorkoutSession {
  id: string
  /** 开始时间 ISO 字符串 */
  date: string
  planName: string
  exercises: LoggedExercise[]
  durationSec: number
}

export interface Settings {
  /** 组间休息秒数 */
  restSeconds: number
}

export interface AppData {
  exercises: Exercise[]
  plans: Plan[]
  sessions: WorkoutSession[]
  settings: Settings
  /** 进行中的训练（未保存） */
  draft: WorkoutSession | null
}
