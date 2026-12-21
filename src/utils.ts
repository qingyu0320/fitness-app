import type { LoggedExercise, SetEntry, WorkoutSession } from './types'

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

/** 单组训练容量 = 重量 × 次数（只计已完成组） */
export function setVolume(s: SetEntry): number {
  return s.done ? s.weight * s.reps : 0
}

export function exerciseVolume(e: LoggedExercise): number {
  return e.sets.reduce((sum, s) => sum + setVolume(s), 0)
}

export function sessionVolume(session: WorkoutSession): number {
  return session.exercises.reduce((sum, e) => sum + exerciseVolume(e), 0)
}

export function sessionDoneSets(session: WorkoutSession): number {
  return session.exercises.reduce((sum, e) => sum + e.sets.filter((s) => s.done).length, 0)
}

/** 所在周的周一日期，格式 YYYY-MM-DD */
export function weekKey(dateStr: string): string {
  const d = new Date(dateStr)
  const day = (d.getDay() + 6) % 7 // 周一=0
  d.setDate(d.getDate() - day)
  d.setHours(0, 0, 0, 0)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 近 n 周（含本周）的周一日期，旧→新 */
export function recentWeeks(n: number, from = new Date()): string[] {
  const keys: string[] = []
  const d = new Date(from)
  d.setHours(0, 0, 0, 0)
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day)
  for (let i = n - 1; i >= 0; i--) {
    const w = new Date(d)
    w.setDate(w.getDate() - i * 7)
    keys.push(`${w.getFullYear()}-${String(w.getMonth() + 1).padStart(2, '0')}-${String(w.getDate()).padStart(2, '0')}`)
  }
  return keys
}

/** 连续打卡天数：从今天或昨天往前数有训练的天数 */
export function streakDays(sessions: WorkoutSession[]): number {
  const days = new Set(sessions.map((s) => isoDate(new Date(s.date))))
  if (days.size === 0) return 0
  const cursor = new Date()
  cursor.setHours(0, 0, 0, 0)
  const today = isoDate(cursor)
  if (!days.has(today)) {
    cursor.setDate(cursor.getDate() - 1)
    if (!days.has(isoDate(cursor))) return 0
  }
  let streak = 0
  while (days.has(isoDate(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function formatDate(iso: string): string {
  const d = new Date(iso)
  return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  if (m >= 60) return `${Math.floor(m / 60)}小时${m % 60}分`
  return `${m}分${String(s).padStart(2, '0')}秒`
}

export function formatCountdown(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** 数字紧凑显示：1284 / 12.9K */
export function compact(n: number): string {
  if (n >= 10000) {
    const k = n / 1000
    return `${k >= 100 ? Math.round(k) : Math.round(k * 10) / 10}K`
  }
  return String(Math.round(n))
}
