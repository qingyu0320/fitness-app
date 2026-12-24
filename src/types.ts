/** 动作的默认设置：在计划中修改后自动记忆，添加到计划时作为默认值（动作库界面不展示） */
export interface ExerciseDefaults {
  sets: number
  reps: number
  weight: number
  restSec?: number
  warmupSets?: number
}

export interface Exercise {
  id: string
  name: string
  muscle: string
  defaults?: ExerciseDefaults
}

export interface PlanExercise {
  exerciseId: string
  sets: number
  reps: number
  weight: number
  /** 组间休息秒数，缺省用全局设置 */
  restSec?: number
  /** 热身组数，正式组之前自动带出 */
  warmupSets?: number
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
  /** 补记的历史训练 */
  backfill?: boolean
  /** 训练前整体热身用时（秒），区别于动作的热身组 */
  warmupSec?: number
}

export interface Settings {
  /** 组间休息秒数 */
  restSeconds: number
}

/** 提前安排的训练（日历中灰色标记，练完前只是一份安排） */
export interface ScheduledWorkout {
  id: string
  /** 目标日期 YYYY-MM-DD */
  date: string
  planName: string
  exercises: LoggedExercise[]
}

export interface AppData {
  exercises: Exercise[]
  plans: Plan[]
  sessions: WorkoutSession[]
  schedules: ScheduledWorkout[]
  settings: Settings
  /** 进行中的训练（未保存） */
  draft: WorkoutSession | null
  /** 种子数据版本，用于一次性合并新增动作 */
  dataVersion?: number
}
