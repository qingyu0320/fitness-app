import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { useRestTimer } from '../restTimer'
import type { LoggedExercise, Plan, SetEntry, WorkoutSession } from '../types'
import { exerciseVolume, formatDuration, sessionVolume, uid } from '../utils'

export default function TodayPage() {
  const { data, setData } = useStore()
  const { startRest } = useRestTimer()
  const [elapsed, setElapsed] = useState(0)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [toast, setToast] = useState('')

  const draft = data.draft

  // 训练计时
  useEffect(() => {
    if (!draft) return
    const started = new Date(draft.date).getTime()
    const tick = () => setElapsed(Math.floor((Date.now() - started) / 1000))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [draft])

  const startFromPlan = (plan: Plan) => {
    const exercises: LoggedExercise[] = plan.exercises.map((pe) => {
      const ex = data.exercises.find((e) => e.id === pe.exerciseId)
      return {
        exerciseId: pe.exerciseId,
        name: ex?.name ?? '未知动作',
        sets: Array.from({ length: pe.sets }, () => ({ weight: pe.weight, reps: pe.reps, done: false })),
      }
    })
    setData((d) => ({
      ...d,
      draft: {
        id: uid(),
        date: new Date().toISOString(),
        planName: plan.name,
        exercises,
        durationSec: 0,
      },
    }))
  }

  const startFree = () => {
    setData((d) => ({
      ...d,
      draft: {
        id: uid(),
        date: new Date().toISOString(),
        planName: '自由训练',
        exercises: [],
        durationSec: 0,
      },
    }))
  }

  const updateDraft = (fn: (draft: WorkoutSession) => WorkoutSession) => {
    setData((d) => (d.draft ? { ...d, draft: fn(d.draft) } : d))
  }

  const toggleSet = (exIdx: number, setIdx: number) => {
    const current = data.draft?.exercises[exIdx]?.sets[setIdx]
    if (!current) return
    const nowDone = !current.done
    updateDraft((dr) => ({
      ...dr,
      exercises: dr.exercises.map((e, i) =>
        i !== exIdx
          ? e
          : { ...e, sets: e.sets.map((s, j) => (j === setIdx ? { ...s, done: nowDone } : s)) },
      ),
    }))
    if (nowDone) startRest(data.settings.restSeconds)
  }

  const updateSet = (exIdx: number, setIdx: number, patch: Partial<SetEntry>) => {
    updateDraft((dr) => ({
      ...dr,
      exercises: dr.exercises.map((e, i) =>
        i !== exIdx
          ? e
          : { ...e, sets: e.sets.map((s, j) => (j === setIdx ? { ...s, ...patch } : s)) },
      ),
    }))
  }

  const addSet = (exIdx: number) => {
    updateDraft((dr) => ({
      ...dr,
      exercises: dr.exercises.map((e, i) => {
        if (i !== exIdx) return e
        const last = e.sets[e.sets.length - 1]
        return { ...e, sets: [...e.sets, { weight: last?.weight ?? 20, reps: last?.reps ?? 10, done: false }] }
      }),
    }))
  }

  const removeExercise = (exIdx: number) => {
    updateDraft((dr) => ({ ...dr, exercises: dr.exercises.filter((_, i) => i !== exIdx) }))
  }

  const addExercise = (exerciseId: string) => {
    const ex = data.exercises.find((e) => e.id === exerciseId)
    if (!ex) return
    updateDraft((dr) => ({
      ...dr,
      exercises: [...dr.exercises, { exerciseId, name: ex.name, sets: [{ weight: 20, reps: 10, done: false }] }],
    }))
    setPickerOpen(false)
  }

  const finishWorkout = () => {
    if (!draft) return
    const doneSets = draft.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)
    if (doneSets === 0 && !confirm('还没有完成任何一组，确定要结束吗？')) return
    const saved: WorkoutSession = {
      ...draft,
      durationSec: Math.floor((Date.now() - new Date(draft.date).getTime()) / 1000),
    }
    setData((d) => ({ ...d, sessions: [...d.sessions, saved], draft: null }))
    setToast('训练已保存，干得漂亮！')
    setTimeout(() => setToast(''), 3000)
  }

  const discardWorkout = () => {
    if (!confirm('确定放弃这次训练？已记录的内容将丢失。')) return
    setData((d) => ({ ...d, draft: null }))
  }

  // ---------- 进行中的训练 ----------
  if (draft) {
    return (
      <div className="page">
        <div className="card active-header">
          <div>
            <div className="active-title">{draft.planName}</div>
            <div className="muted">已进行 {formatDuration(elapsed)}</div>
          </div>
          <div className="active-volume">
            <div className="active-volume-value">{Math.round(sessionVolume(draft))}</div>
            <div className="muted">容量 (kg)</div>
          </div>
        </div>

        {draft.exercises.map((ex, exIdx) => (
          <div className="card" key={exIdx}>
            <div className="exercise-header">
              <div className="exercise-name">
                {ex.name}
                <span className="muted"> · {Math.round(exerciseVolume(ex))} kg</span>
              </div>
              <button className="btn-ghost danger" onClick={() => removeExercise(exIdx)}>
                删除
              </button>
            </div>
            <div className="set-grid set-grid-head">
              <span>组</span>
              <span>重量(kg)</span>
              <span>次数</span>
              <span>完成</span>
            </div>
            {ex.sets.map((s, setIdx) => (
              <div className={`set-grid ${s.done ? 'set-done' : ''}`} key={setIdx}>
                <span className="set-no">{setIdx + 1}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.5"
                  value={s.weight}
                  onChange={(e) => updateSet(exIdx, setIdx, { weight: Number(e.target.value) || 0 })}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={s.reps}
                  onChange={(e) => updateSet(exIdx, setIdx, { reps: Number(e.target.value) || 0 })}
                />
                <button
                  className={`check-btn ${s.done ? 'checked' : ''}`}
                  aria-pressed={s.done}
                  onClick={() => toggleSet(exIdx, setIdx)}
                >
                  {s.done ? '✓' : ''}
                </button>
              </div>
            ))}
            <button className="btn-ghost" onClick={() => addSet(exIdx)}>
              + 加一组
            </button>
          </div>
        ))}

        {pickerOpen ? (
          <div className="card">
            <div className="exercise-header">
              <div className="exercise-name">选择动作</div>
              <button className="btn-ghost" onClick={() => setPickerOpen(false)}>
                取消
              </button>
            </div>
            <div className="picker-list">
              {data.exercises.map((e) => (
                <button key={e.id} className="picker-item" onClick={() => addExercise(e.id)}>
                  {e.name} <span className="muted">{e.muscle}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <button className="btn-outline" onClick={() => setPickerOpen(true)}>
            + 添加动作
          </button>
        )}

        <div className="finish-actions">
          <button className="btn-primary" onClick={finishWorkout}>
            结束并保存训练
          </button>
          <button className="btn-ghost danger" onClick={discardWorkout}>
            放弃训练
          </button>
        </div>
      </div>
    )
  }

  // ---------- 开始训练 ----------
  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <h2>开始训练</h2>
      <p className="muted">选择一个训练计划，或直接开始自由训练。</p>
      {data.plans.map((plan) => (
        <div className="card plan-card" key={plan.id}>
          <div>
            <div className="exercise-name">{plan.name}</div>
            <div className="muted">{plan.exercises.length} 个动作</div>
          </div>
          <button className="btn-primary" onClick={() => startFromPlan(plan)}>
            开始
          </button>
        </div>
      ))}
      <button className="btn-outline" onClick={startFree}>
        自由训练
      </button>
    </div>
  )
}
