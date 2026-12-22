import { useMemo, useState } from 'react'
import { useStore } from '../store'
import type { WorkoutSession } from '../types'
import { formatDate, formatDuration, isoDate, sessionDoneSets, sessionVolume } from '../utils'

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

function musclesOfSession(session: WorkoutSession, muscleOf: Map<string, string>): string[] {
  const set = new Set<string>()
  for (const e of session.exercises) {
    set.add(muscleOf.get(e.exerciseId) ?? '其他')
  }
  return [...set]
}

export default function HistoryPage() {
  const { data, setData } = useStore()
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth()) // 0-based
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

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
  }

  const removeSession = (s: WorkoutSession) => {
    if (!confirm(`删除 ${formatDate(s.date)} 的训练记录？`)) return
    setData((d) => ({ ...d, sessions: d.sessions.filter((x) => x.id !== s.id) }))
    setSelectedDate(null)
  }

  const selectedSessions = selectedDate ? (byDate.get(selectedDate) ?? []) : []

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
            const sessions = byDate.get(key)
            const muscles = sessions
              ? [...new Set(sessions.flatMap((s) => musclesOfSession(s, muscleOf)))]
              : []
            const isToday = key === isoDate(new Date())
            return (
              <button
                key={key}
                className={[
                  'day-cell',
                  sessions ? 'has-session' : '',
                  isToday ? 'is-today' : '',
                  selectedDate === key ? 'is-selected' : '',
                ].join(' ')}
                onClick={() => setSelectedDate(selectedDate === key ? null : key)}
              >
                <span className="day-num">{day}</span>
                {muscles.length > 0 && (
                  <span className="day-tags">
                    {muscles.slice(0, 2).map((m) => (
                      <span className="day-tag" key={m}>
                        {m}
                      </span>
                    ))}
                    {muscles.length > 2 && <span className="day-tag">+{muscles.length - 2}</span>}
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
            <button className="btn-ghost" onClick={() => setSelectedDate(null)}>
              收起
            </button>
          </div>

          {selectedSessions.length === 0 && <p className="muted">这一天没有训练记录。</p>}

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
                <button className="btn-ghost danger" onClick={() => removeSession(s)}>
                  删除
                </button>
              </div>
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

      {data.sessions.length === 0 && <p className="muted">还没有训练记录，去「今日」开始第一次训练吧。</p>}
    </div>
  )
}
