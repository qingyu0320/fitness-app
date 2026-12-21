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
  /** 组间休息秒数，缺省用全局设置 */
  restSec?: number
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
  /** 热身组：不计入训练容量 */
  warmup?: boolean
}

export interface LoggedExercise {
  exerciseId: string
  name: string
  sets: SetEntry[]
  /** 组间休息秒数，缺省用全局设置 */
  restSec?: number
}

export interface WorkoutSession {
  id: string
  /** 开始时间 ISO 字符串 */
  date: string
  planName: string
  exercises: LoggedExercise[]
  durationSec: number
  /** 补录的历史训练 */
  backfill?: boolean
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
  /** 种子数据版本，用于一次性合并新增动作 */
  dataVersion?: number
}
