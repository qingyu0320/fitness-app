import { useState } from 'react'
import { useStore } from '../store'
import type { WorkoutSession } from '../types'
import { formatDate, formatDuration, sessionDoneSets, sessionVolume } from '../utils'

export default function HistoryPage() {
  const { data, setData } = useStore()
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const sessions = [...data.sessions].sort((a, b) => b.date.localeCompare(a.date))

  const removeSession = (s: WorkoutSession) => {
    if (!confirm(`删除 ${formatDate(s.date)} 的训练记录？`)) return
    setData((d) => ({ ...d, sessions: d.sessions.filter((x) => x.id !== s.id) }))
  }

  if (sessions.length === 0) {
    return (
      <div className="page">
        <h2>训练记录</h2>
        <p className="muted">还没有训练记录，去「今日」开始第一次训练吧。</p>
      </div>
    )
  }

  return (
    <div className="page">
      <h2>训练记录</h2>
      {sessions.map((s) => (
        <div className="card" key={s.id}>
          <button
            className="history-head"
            onClick={() => setExpandedId(expandedId === s.id ? null : s.id)}
            aria-expanded={expandedId === s.id}
          >
            <div>
              <div className="exercise-name">{s.planName}</div>
              <div className="muted">
                {formatDate(s.date)} · {formatDuration(s.durationSec)} · {sessionDoneSets(s)} 组
              </div>
            </div>
            <div className="history-volume">{Math.round(sessionVolume(s))} kg</div>
          </button>

          {expandedId === s.id && (
            <div className="history-detail">
              {s.exercises.map((e, i) => (
                <div key={i} className="history-exercise">
                  <div className="exercise-name">{e.name}</div>
                  <div className="muted">
                    {e.sets
                      .filter((x) => x.done)
                      .map((x) => `${x.weight}kg×${x.reps}`)
                      .join('，') || '未完成组'}
                  </div>
                </div>
              ))}
              <button className="btn-ghost danger" onClick={() => removeSession(s)}>
                删除这条记录
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
