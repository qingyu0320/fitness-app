import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { useRestTimer } from '../restTimer'
import type { LoggedExercise, ScheduledWorkout, WorkoutSession } from '../types'
import { formatDate, formatDuration, isoDate, sessionDoneSets, sessionVolume, uid } from '../utils'

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

function musclesOf(exercises: { exerciseId: string }[], muscleOf: Map<string, string>): string[] {
  const set = new Set<string>()
  for (const e of exercises) {
    set.add(muscleOf.get(e.exerciseId) ?? '其他')
  }
  return [...set]
}

export default function HistoryPage({ onNavigate }: { onNavigate: () => void }) {
  const { data, setData } = useStore()
  const { stop: stopRest } = useRestTimer()
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth()) // 0-based
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  /** 正在安排到日期的训练记录 id */
  const [schedulingFor, setSchedulingFor] = useState<string | null>(null)
  const [scheduleDate, setScheduleDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return isoDate(d)
  })

  const muscleOf = useMemo(() => {
    const map = new Map<string, string>()
    for (const e of data.exercises) map.set(e.id, e.muscle)
    return map
  }, [data.exercises])

  /** 按本地日期分组 */
  const byDate = useMemo(() => {
    const map = new Map<string, WorkoutSession[]>()
    for (const s of data.sessions) {
      const key = isoDate(new Date(s.date))
      const list = map.get(key)
      if (list) list.push(s)
      else map.set(key, [s])
    }
    return map
  }, [data.sessions])

  const schedulesByDate = useMemo(() => {
    const map = new Map<string, ScheduledWorkout[]>()
    for (const s of data.schedules) {
      const list = map.get(s.date)
      if (list) list.push(s)
      else map.set(s.date, [s])
    }
    return map
  }, [data.schedules])

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7 // 周一开头
  const cells: (number | null)[] = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  const monthKeyPrefix = `${year}-${String(month + 1).padStart(2, '0')}`
  const monthSessionCount = data.sessions.filter((s) => isoDate(new Date(s.date)).startsWith(monthKeyPrefix)).length

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1)
    setYear(d.getFullYear())
    setMonth(d.getMonth())
    setSelectedDate(null)
    setSchedulingFor(null)
  }

  const removeSession = (s: WorkoutSession) => {
    if (!confirm(`删除 ${formatDate(s.date)} 的训练记录？`)) return
    setData((d) => ({ ...d, sessions: d.sessions.filter((x) => x.id !== s.id) }))
    setSelectedDate(null)
  }

  /** 把这次实际训练复制为今天的训练，不影响原计划 */
  const copySessionToToday = (s: WorkoutSession) => {
    if (data.draft && !confirm('还有一场未结束的训练，复制将放弃它，确定继续吗？')) return
    const exercises: LoggedExercise[] = s.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      name: e.name,
      restSec: e.restSec,
      sets: e.sets.map((x) => ({ ...x, done: false })),
    }))
    stopRest()
    setData((d) => ({
      ...d,
      draft: {
        id: uid(),
        date: new Date().toISOString(),
        planName: s.planName,
        exercises,
        durationSec: 0,
      },
    }))
    onNavigate()
  }

  /** 把这次训练安排到某一天（日历中灰色标记，不影响原计划） */
  const scheduleSession = (s: WorkoutSession) => {
    const exercises: LoggedExercise[] = s.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      name: e.name,
      restSec: e.restSec,
      sets: e.sets.map((x) => ({ ...x, done: false })),
    }))
    setData((d) => ({
      ...d,
      schedules: [...d.schedules, { id: uid(), date: scheduleDate, planName: s.planName, exercises }],
    }))
    setSchedulingFor(null)
  }

  /** 立即开始一个安排 */
  const startSchedule = (sc: ScheduledWorkout) => {
    if (data.draft && !confirm('还有一场未结束的训练，开始将放弃它，确定继续吗？')) return
    const exercises: LoggedExercise[] = sc.exercises.map((e) => ({
      ...e,
      sets: e.sets.map((x) => ({ ...x, done: false })),
    }))
    stopRest()
    setData((d) => ({
      ...d,
      draft: { id: uid(), date: new Date().toISOString(), planName: sc.planName, exercises, durationSec: 0 },
      schedules: d.schedules.filter((x) => x.id !== sc.id),
    }))
    onNavigate()
  }

  const removeSchedule = (id: string) => {
    if (!confirm('删除这个训练安排？')) return
    setData((d) => ({ ...d, schedules: d.schedules.filter((x) => x.id !== id) }))
  }

  const selectedSessions = selectedDate ? (byDate.get(selectedDate) ?? []) : []
  const selectedSchedules = selectedDate ? (schedulesByDate.get(selectedDate) ?? []) : []

  return (
    <div className="page">
      <h2>训练日历</h2>

      <div className="card">
        <div className="calendar-nav">
          <button className="btn-ghost" onClick={() => shiftMonth(-1)} aria-label="上一月">
            ‹
          </button>
          <div className="calendar-title">
            {year}年{month + 1}月
            <span className="muted"> · 本月训练 {monthSessionCount} 次</span>
          </div>
          <button className="btn-ghost" onClick={() => shiftMonth(1)} aria-label="下一月">
            ›
          </button>
        </div>

        <div className="calendar-grid calendar-weekdays">
          {WEEKDAYS.map((w) => (
            <span key={w} className="weekday-label">
              {w}
            </span>
          ))}
        </div>

        <div className="calendar-grid">
          {cells.map((day, i) => {
            if (day === null) return <span key={`e${i}`} className="day-cell empty" />
            const key = isoDate(new Date(year, month, day))
            const sessions = byDate.get(key) ?? []
            const daySchedules = schedulesByDate.get(key) ?? []
            const sessionMuscles = musclesOf(
              sessions.flatMap((s) => s.exercises),
              muscleOf,
            )
            const scheduleMuscles = musclesOf(
              daySchedules.flatMap((s) => s.exercises),
              muscleOf,
            )
            const isToday = key === isoDate(new Date())
            return (
              <button
                key={key}
                className={[
                  'day-cell',
                  sessions.length || daySchedules.length ? 'has-session' : '',
                  isToday ? 'is-today' : '',
                  selectedDate === key ? 'is-selected' : '',
                ].join(' ')}
                onClick={() => setSelectedDate(selectedDate === key ? null : key)}
              >
                <span className="day-num">{day}</span>
                {sessionMuscles.length > 0 && (
                  <span className="day-tags">
                    {sessionMuscles.slice(0, 2).map((m) => (
                      <span className="day-tag" key={m}>
                        {m}
                      </span>
                    ))}
                    {sessionMuscles.length > 2 && <span className="day-tag">+{sessionMuscles.length - 2}</span>}
                  </span>
                )}
                {scheduleMuscles.length > 0 && (
                  <span className="day-tags">
                    {scheduleMuscles.slice(0, 2).map((m) => (
                      <span className="day-tag scheduled" key={m}>
                        {m}
                      </span>
                    ))}
                    {scheduleMuscles.length > 2 && (
                      <span className="day-tag scheduled">+{scheduleMuscles.length - 2}</span>
                    )}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {selectedDate && (
        <div className="card">
          <div className="exercise-header">
            <div className="exercise-name">训练详情 · {selectedDate.slice(5).replace('-', '月')}日</div>
            <button
              className="btn-ghost"
              onClick={() => {
                setSelectedDate(null)
                setSchedulingFor(null)
              }}
            >
              收起
            </button>
          </div>

          {selectedSessions.length === 0 && selectedSchedules.length === 0 && (
            <p className="muted">这一天没有训练记录或安排。</p>
          )}

          {selectedSchedules.map((sc) => (
            <div className="history-detail" key={sc.id}>
              <div className="exercise-header">
                <div>
                  <div className="exercise-name">📅 {sc.planName}</div>
                  <div className="muted">已安排 · {sc.exercises.map((e) => e.name).join('、')}</div>
                </div>
                <div className="row-actions">
                  <button className="btn-ghost" onClick={() => startSchedule(sc)}>
                    开始训练
                  </button>
                  <button className="btn-ghost danger" onClick={() => removeSchedule(sc.id)}>
                    删除安排
                  </button>
                </div>
              </div>
            </div>
          ))}

          {selectedSessions.map((s) => (
            <div className="history-detail" key={s.id}>
              <div className="exercise-header">
                <div>
                  <div className="exercise-name">{s.planName}</div>
                  <div className="muted">
                    {formatDate(s.date)}
                    {s.durationSec > 0 && ` · ${formatDuration(s.durationSec)}`} · {sessionDoneSets(s)} 组 ·{' '}
                    {Math.round(sessionVolume(s))} kg
                    {s.backfill && ' · 补记'}
                  </div>
                  {s.warmupSec ? <div className="muted">🔥 整体热身 {formatDuration(s.warmupSec)}</div> : null}
                </div>
                <div className="row-actions">
                  <button className="btn-ghost" onClick={() => copySessionToToday(s)}>
                    复制到今天
                  </button>
                  <button
                    className="btn-ghost"
                    onClick={() => {
                      setSchedulingFor(schedulingFor === s.id ? null : s.id)
                      const d = new Date()
                      d.setDate(d.getDate() + 1)
                      setScheduleDate(isoDate(d))
                    }}
                  >
                    安排到日期
                  </button>
                  <button className="btn-ghost danger" onClick={() => removeSession(s)}>
                    删除
                  </button>
                </div>
              </div>

              {schedulingFor === s.id && (
                <div className="schedule-row">
                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                  />
                  <button className="btn-primary btn-schedule-ok" onClick={() => scheduleSession(s)}>
                    确认安排
                  </button>
                </div>
              )}

              {s.exercises.map((e, i) => (
                <div key={i} className="history-exercise">
                  <div className="muted">
                    <strong>{e.name}</strong>：
                    {e.sets
                      .filter((x) => x.done)
                      .map((x) => `${x.warmup ? '热身 ' : ''}${x.weight}kg×${x.reps}`)
                      .join('，') || '未完成组'}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
