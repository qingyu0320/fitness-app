import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useStore } from '../store'
import { compact, exerciseBest, recentWeeks, sessionVolume, streakDays, weekKey } from '../utils'

const tooltipStyle = {
  background: 'var(--surface-1)',
  border: '1px solid var(--border)',
  borderRadius: '8px',
  color: 'var(--text-primary)',
  boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
}

const axisTick = { fill: 'var(--text-secondary)', fontSize: 12 }

function DataTable({ headers, rows }: { headers: string[]; rows: (string | number)[][] }) {
  return (
    <details className="data-table">
      <summary>查看数据表格</summary>
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

export default function StatsPage() {
  const { data } = useStore()
  const sessions = data.sessions

  const exerciseOptions = useMemo(() => {
    const used = new Set<string>()
    for (const s of sessions) for (const e of s.exercises) used.add(e.exerciseId)
    return data.exercises.filter((e) => used.has(e.id))
  }, [data.exercises, sessions])

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('')
  const activeExerciseId = selectedExerciseId || exerciseOptions[0]?.id || ''

  const weekly = useMemo(() => {
    return recentWeeks(12).map((wk) => ({
      week: wk,
      volume: sessions
        .filter((s) => weekKey(s.date) === wk)
        .reduce((sum, s) => sum + sessionVolume(s), 0),
    }))
  }, [sessions])

  const thisWeek = weekly[weekly.length - 1]?.volume ?? 0
  const lastWeek = weekly[weekly.length - 2]?.volume ?? 0
  const weekDelta = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : null

  const totalVolume = sessions.reduce((sum, s) => sum + sessionVolume(s), 0)
  const streak = streakDays(sessions)

  const progressData = useMemo(() => {
    if (!activeExerciseId) return []
    return sessions
      .map((s) => {
        const ex = s.exercises.find((e) => e.exerciseId === activeExerciseId)
        const doneSets = ex ? ex.sets.filter((x) => x.done) : []
        if (doneSets.length === 0) return null
        return {
          date: s.date.slice(5, 10).replace('-', '/'),
          weight: Math.max(...doneSets.map((x) => x.weight)),
        }
      })
      .filter((x): x is { date: string; weight: number } => x !== null)
      .slice(-20)
  }, [sessions, activeExerciseId])

  if (sessions.length === 0) {
    return (
      <div className="page">
        <h2>统计</h2>
        <p className="muted">完成几次训练后，这里会展示你的进步趋势。</p>
      </div>
    )
  }

  return (
    <div className="page">
      <h2>统计</h2>

      <div className="kpi-row">
        <div className="card stat-tile">
          <div className="stat-label">本周训练容量</div>
          <div className="stat-value">
            {compact(thisWeek)}
            <span className="stat-unit">kg</span>
          </div>
          {weekDelta !== null && (
            <div className={`stat-delta ${weekDelta >= 0 ? 'up' : 'down'}`}>
              {weekDelta >= 0 ? '+' : ''}
              {weekDelta}% vs 上周
            </div>
          )}
        </div>
        <div className="card stat-tile">
          <div className="stat-label">累计训练</div>
          <div className="stat-value">
            {sessions.length}
            <span className="stat-unit">次</span>
          </div>
          <div className="stat-delta muted">总容量 {compact(totalVolume)} kg</div>
        </div>
        <div className="card stat-tile">
          <div className="stat-label">连续打卡</div>
          <div className="stat-value">
            {streak}
            <span className="stat-unit">天</span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="chart-title">个人记录（PR）</div>
        <div className="chart-sub">每个动作的历史最大重量（正式组）</div>
        {(() => {
          const prs = data.exercises
            .map((e) => ({ name: e.name, muscle: e.muscle, best: exerciseBest(sessions, e.id) }))
            .filter((x) => x.best > 0)
            .sort((a, b) => b.best - a.best)
          if (prs.length === 0) return <p className="muted">还没有正式组记录。</p>
          return (
            <div className="pr-list">
              {prs.map((p) => (
                <div className="pr-row" key={p.name}>
                  <span>
                    {p.name} <span className="muted">{p.muscle}</span>
                  </span>
                  <span className="pr-weight">🏆 {p.best} kg</span>
                </div>
              ))}
            </div>
          )
        })()}
      </div>

      <div className="card chart-card">
        <div className="chart-title">每周训练容量</div>
        <div className="chart-sub">近 12 周 · kg</div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={weekly} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
              <CartesianGrid stroke="var(--grid)" strokeWidth={1} vertical={false} />
              <XAxis
                dataKey="week"
                tick={axisTick}
                tickLine={false}
                axisLine={{ stroke: 'var(--baseline)', strokeWidth: 1 }}
                tickFormatter={(v: string) => v.slice(5).replace('-', '/')}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={axisTick}
                tickLine={false}
                axisLine={false}
                width={52}
                tickFormatter={(v: number) => compact(v)}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={{ color: 'var(--text-secondary)' }}
                cursor={{ stroke: 'var(--baseline)', strokeWidth: 1 }}
                labelFormatter={(label) => `${String(label)} 起那一周`}
                formatter={(value) => [`${value} kg`, '训练容量']}
              />
              <Area
                type="monotone"
                dataKey="volume"
                stroke="var(--series-1)"
                strokeWidth={2}
                fill="var(--series-1)"
                fillOpacity={0.1}
                dot={{ r: 4, fill: 'var(--series-1)', stroke: 'var(--surface-1)', strokeWidth: 2 }}
                activeDot={{ r: 5, fill: 'var(--series-1)', stroke: 'var(--surface-1)', strokeWidth: 2 }}
                name="训练容量"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <DataTable
          headers={['周（周一）', '训练容量 (kg)']}
          rows={weekly.map((w) => [w.week, Math.round(w.volume)])}
        />
      </div>

      {exerciseOptions.length > 0 && (
        <div className="card chart-card">
          <div className="chart-title">
            动作重量进展
            <select
              className="chart-select"
              value={activeExerciseId}
              onChange={(e) => setSelectedExerciseId(e.target.value)}
            >
              {exerciseOptions.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
          <div className="chart-sub">每次训练的最大重量 · kg</div>
          {progressData.length >= 2 ? (
            <>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={progressData} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                    <CartesianGrid stroke="var(--grid)" strokeWidth={1} vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={axisTick}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--baseline)', strokeWidth: 1 }}
                      interval="preserveStartEnd"
                    />
                    <YAxis tick={axisTick} tickLine={false} axisLine={false} width={52} domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelStyle={{ color: 'var(--text-secondary)' }}
                      cursor={{ stroke: 'var(--baseline)', strokeWidth: 1 }}
                      formatter={(value) => [`${value} kg`, '最大重量']}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="var(--series-1)"
                      strokeWidth={2}
                      dot={{ r: 4, fill: 'var(--series-1)', stroke: 'var(--surface-1)', strokeWidth: 2 }}
                      activeDot={{ r: 5, fill: 'var(--series-1)', stroke: 'var(--surface-1)', strokeWidth: 2 }}
                      name="最大重量"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <DataTable
                headers={['日期', '最大重量 (kg)']}
                rows={progressData.map((p) => [p.date, p.weight])}
              />
            </>
          ) : (
            <p className="muted">这个动作的训练记录还不足两次，再多练几次就能看到趋势。</p>
          )}
        </div>
      )}
    </div>
  )
}
