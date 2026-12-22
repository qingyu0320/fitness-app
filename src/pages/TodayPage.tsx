import { useEffect, useRef, useState } from 'react'
import { MUSCLE_ORDER, useStore } from '../store'
import { useRestTimer } from '../restTimer'
import NumInput from '../components/NumInput'
import type { LoggedExercise, Plan, SetEntry, WorkoutSession } from '../types'
import { exerciseBest, formatDuration, isoDate, lastSetFor, uid } from '../utils'

export default function TodayPage() {
  const { data, setData } = useStore()
  const { startRest } = useRestTimer()
  const [elapsed, setElapsed] = useState(0)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [backfillOpen, setBackfillOpen] = useState(false)
  const [backfillDate, setBackfillDate] = useState(isoDate(new Date()))
  const [pickerQuery, setPickerQuery] = useState('')
  const [pickerMuscle, setPickerMuscle] = useState('全部')
  /** 整体热身计时（区别于动作热身组）：累计秒数 + 是否在计时 */
  const [warmupAcc, setWarmupAcc] = useState(0)
  const [warmupRunning, setWarmupRunning] = useState(false)
  const [warmupDisplay, setWarmupDisplay] = useState(0)
  const warmupStartTsRef = useRef(0)

  const draft = data.draft

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  // 训练计时（补录不计时）
  useEffect(() => {
    if (!draft || draft.backfill) return
    const started = new Date(draft.date).getTime()
    const tick = () => setElapsed(Math.floor((Date.now() - started) / 1000))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [draft])

  // 热身计时
  useEffect(() => {
    if (!warmupRunning) return
    const tick = () => setWarmupDisplay(warmupAcc + Math.floor((Date.now() - warmupStartTsRef.current) / 1000))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [warmupRunning, warmupAcc])

  const startWarmup = () => {
    warmupStartTsRef.current = Date.now()
    setWarmupRunning(true)
  }

  const endWarmup = () => {
    const total = warmupAcc + Math.floor((Date.now() - warmupStartTsRef.current) / 1000)
    setWarmupAcc(total)
    setWarmupDisplay(total)
    setWarmupRunning(false)
    updateDraft((dr) => ({ ...dr, warmupSec: total }))
  }

  /** 生成一组的默认数据：优先上次实际训练的数据 */
  const defaultSet = (
    exerciseId: string,
    setIndex: number,
    planDefault: { weight: number; reps: number; warmup?: boolean },
  ): SetEntry => {
    const last = lastSetFor(data.sessions, exerciseId, setIndex)
    return last ?? { weight: planDefault.weight, reps: planDefault.reps, done: false, warmup: planDefault.warmup }
  }

  const draftDate = (dateStr?: string): { iso: string; backfill: boolean } => {
    if (!dateStr) return { iso: new Date().toISOString(), backfill: false }
    const now = new Date()
    const [y, m, d] = dateStr.split('-').map(Number)
    return { iso: new Date(y, m - 1, d, now.getHours(), now.getMinutes()).toISOString(), backfill: true }
  }

  const startFromPlan = (plan: Plan, dateStr?: string) => {
    const { iso, backfill } = draftDate(dateStr)
    const exercises: LoggedExercise[] = plan.exercises.map((pe) => {
      const ex = data.exercises.find((e) => e.id === pe.exerciseId)
      const warmupSets = Array.from({ length: pe.warmupSets ?? 0 }, (_, i) =>
        defaultSet(pe.exerciseId, i, { weight: pe.weight, reps: pe.reps, warmup: true }),
      )
      const workingSets = Array.from({ length: pe.sets }, (_, i) =>
        defaultSet(pe.exerciseId, (pe.warmupSets ?? 0) + i, { weight: pe.weight, reps: pe.reps }),
      )
      return {
        exerciseId: pe.exerciseId,
        name: ex?.name ?? '未知动作',
        restSec: pe.restSec ?? data.settings.restSeconds,
        sets: [...warmupSets, ...workingSets],
      }
    })
    setData((d) => ({
      ...d,
      draft: { id: uid(), date: iso, planName: plan.name, exercises, durationSec: 0, backfill },
    }))
  }

  const startFree = (dateStr?: string) => {
    const { iso, backfill } = draftDate(dateStr)
    setData((d) => ({
      ...d,
      draft: { id: uid(), date: iso, planName: '自由训练', exercises: [], durationSec: 0, backfill },
    }))
  }

  const updateDraft = (fn: (draft: WorkoutSession) => WorkoutSession) => {
    setData((d) => (d.draft ? { ...d, draft: fn(d.draft) } : d))
  }

  const toggleSet = (exIdx: number, setIdx: number) => {
    const current = data.draft?.exercises[exIdx]?.sets[setIdx]
    const exName = data.draft?.exercises[exIdx]?.name
    if (!current) return
    const nowDone = !current.done
    const isWarmup = !!current.warmup

    // PR 检测：完成一组时，若重量超过历史最佳（含本次训练其他组），提示新纪录
    if (nowDone && !isWarmup && current.weight > 0 && data.draft) {
      const prevBest = Math.max(
        exerciseBest(data.sessions, data.draft.exercises[exIdx].exerciseId),
        exerciseBest([data.draft], data.draft.exercises[exIdx].exerciseId),
      )
      if (current.weight > prevBest) {
        showToast(`🏆 新纪录！${exName} ${current.weight}kg`)
      }
    }

    updateDraft((dr) => ({
      ...dr,
      exercises: dr.exercises.map((e, i) =>
        i !== exIdx
          ? e
          : { ...e, sets: e.sets.map((s, j) => (j === setIdx ? { ...s, done: nowDone } : s)) },
      ),
    }))
    if (nowDone) {
      const restSec = data.draft?.exercises[exIdx]?.restSec ?? data.settings.restSeconds
      startRest(restSec)
    }
  }

  const toggleWarmup = (exIdx: number, setIdx: number) => {
    updateDraft((dr) => ({
      ...dr,
      exercises: dr.exercises.map((e, i) =>
        i !== exIdx
          ? e
          : {
              ...e,
              sets: e.sets.map((s, j) => (j === setIdx ? { ...s, warmup: !s.warmup } : s)),
            },
      ),
    }))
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

  const updateExerciseRest = (exIdx: number, restSec: number) => {
    updateDraft((dr) => ({
      ...dr,
      exercises: dr.exercises.map((e, i) => (i === exIdx ? { ...e, restSec } : e)),
    }))
  }

  const addSet = (exIdx: number) => {
    updateDraft((dr) => ({
      ...dr,
      exercises: dr.exercises.map((e, i) => {
        if (i !== exIdx) return e
        const nextIdx = e.sets.length
        return { ...e, sets: [...e.sets, defaultSet(e.exerciseId, nextIdx, { weight: 20, reps: 10 })] }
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
      exercises: [
        ...dr.exercises,
        {
          exerciseId,
          name: ex.name,
          restSec: data.settings.restSeconds,
          sets: [defaultSet(exerciseId, 0, { weight: 20, reps: 10 })],
        },
      ],
    }))
    setPickerOpen(false)
  }

  const resetWarmup = () => {
    setWarmupRunning(false)
    setWarmupAcc(0)
    setWarmupDisplay(0)
  }

  const finishWorkout = () => {
    if (!draft) return
    resetWarmup()
    const doneSets = draft.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done && !s.warmup).length, 0)
    if (doneSets === 0 && !confirm('还没有完成任何正式组，确定要结束吗？')) return
    const saved: WorkoutSession = {
      ...draft,
      durationSec: draft.backfill ? 0 : Math.floor((Date.now() - new Date(draft.date).getTime()) / 1000),
    }
    setData((d) => ({ ...d, sessions: [...d.sessions, saved], draft: null }))
    showToast('训练已保存，干得漂亮！')
  }

  const discardWorkout = () => {
    if (!confirm('确定放弃这次训练？已记录的内容将丢失。')) return
    resetWarmup()
    setData((d) => ({ ...d, draft: null }))
  }

  // ---------- 进行中的训练 ----------
  if (draft) {
    return (
      <div className="page">
        {toast && <div className="toast">{toast}</div>}
        <div className="card active-header">
          <div className="active-title">{draft.planName}</div>
          <div className="active-volume">
            <div className={`active-volume-value ${draft.backfill ? 'small' : ''}`}>
              {draft.backfill ? isoDate(new Date(draft.date)) : formatDuration(elapsed)}
            </div>
            <div className="muted">{draft.backfill ? '补记' : '已进行'}</div>
          </div>
        </div>

        <div className="card warmup-card">
          <div className="exercise-header">
            <div className="exercise-name">🔥 热身</div>
            <div className={`warmup-timer ${warmupRunning ? 'running' : ''}`}>{formatDuration(warmupDisplay)}</div>
          </div>
          <div className="muted">训练前的整体热身（跑步机、拉伸等），与动作的热身组不是一回事</div>
          {warmupRunning ? (
            <button className="btn-outline warmup-end" onClick={endWarmup}>
              结束
            </button>
          ) : warmupDisplay > 0 ? (
            <button className="btn-soft warmup-continue" onClick={startWarmup}>
              继续
            </button>
          ) : (
            <button className="btn-primary warmup-start" onClick={startWarmup}>
              开始
            </button>
          )}
        </div>

        {draft.exercises.map((ex, exIdx) => (
          <div className="card" key={exIdx}>
            <div className="exercise-header">
              <div className="exercise-name">{ex.name}</div>
              <div className="row-actions">
                <span className="rest-inline">
                  休息
                  <NumInput
                    value={ex.restSec ?? data.settings.restSeconds}
                    inputMode="numeric"
                    ariaLabel={`${ex.name}组间休息秒数`}
                    onChange={(n) => updateExerciseRest(exIdx, Math.max(0, Math.round(n)))}
                  />
                  秒
                </span>
                <button className="btn-ghost danger" onClick={() => removeExercise(exIdx)}>
                  删除
                </button>
              </div>
            </div>
            <div className="set-grid set-grid-head">
              <span>组</span>
              <span>重量(kg)</span>
              <span>次数</span>
              <span>热</span>
              <span>完成</span>
            </div>
            {ex.sets.map((s, setIdx) => (
              <div className={`set-grid ${s.done ? 'set-done' : ''} ${s.warmup ? 'set-warmup' : ''}`} key={setIdx}>
                <span className="set-no">{s.warmup ? '热' : ex.sets.slice(0, setIdx).filter((x) => !x.warmup).length + 1}</span>
                <NumInput
                  value={s.weight}
                  inputMode="decimal"
                  ariaLabel={`第${setIdx + 1}组重量`}
                  onChange={(n) => updateSet(exIdx, setIdx, { weight: n })}
                />
                <NumInput
                  value={s.reps}
                  inputMode="numeric"
                  ariaLabel={`第${setIdx + 1}组次数`}
                  onChange={(n) => updateSet(exIdx, setIdx, { reps: n })}
                />
                <button
                  className={`warmup-btn ${s.warmup ? 'active' : ''}`}
                  aria-pressed={!!s.warmup}
                  title="标记为热身组（不计容量）"
                  onClick={() => toggleWarmup(exIdx, setIdx)}
                >
                  热
                </button>
                <button
                  className={`check-btn ${s.done ? 'checked' : ''}`}
                  aria-pressed={s.done}
                  onClick={() => toggleSet(exIdx, setIdx)}
                >
                  {s.done ? '✓' : ''}
                </button>
              </div>
            ))}
            <button className="btn-soft" onClick={() => addSet(exIdx)}>
              + 加一组
            </button>
          </div>
        ))}

        {pickerOpen ? (
          <div className="card">
            <div className="exercise-header">
              <div className="exercise-name">选择动作</div>
              <button
                className="btn-ghost"
                onClick={() => {
                  setPickerOpen(false)
                  setPickerQuery('')
                  setPickerMuscle('全部')
                }}
              >
                取消
              </button>
            </div>
            <input
              className="picker-search"
              placeholder="搜索动作名称…"
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
            />
            <div className="chip-row">
              {['全部', ...MUSCLE_ORDER].map((m) => (
                <button
                  key={m}
                  className={`chip ${pickerMuscle === m ? 'active' : ''}`}
                  onClick={() => setPickerMuscle(m)}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="picker-list">
              {data.exercises
                .filter((e) => pickerMuscle === '全部' || e.muscle === pickerMuscle)
                .filter((e) => e.name.includes(pickerQuery.trim()))
                .map((e) => (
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
      <p className="muted">选择一个训练计划，或直接开始自由训练。重量会自动填入你上次的数据。</p>
      {data.plans.map((plan) => (
        <div className="card plan-card" key={plan.id}>
          <div>
            <div className="exercise-name">{plan.name}</div>
            <div className="muted">{plan.exercises.length} 个动作</div>
            <div className="plan-muscles">
              {[...new Set(plan.exercises.map((pe) => data.exercises.find((e) => e.id === pe.exerciseId)?.muscle ?? '其他'))].map(
                (m) => (
                  <span className="plan-muscle-tag" key={m}>
                    {m}
                  </span>
                ),
              )}
            </div>
          </div>
          <button className="btn-primary" onClick={() => startFromPlan(plan)}>
            开始
          </button>
        </div>
      ))}
      <button className="btn-outline" onClick={() => startFree()}>
        自由训练
      </button>

      {backfillOpen ? (
        <div className="card">
          <div className="exercise-header">
            <div className="exercise-name">
              补记训练 <span className="muted">· {backfillDate}</span>
            </div>
            <button className="btn-ghost" onClick={() => setBackfillOpen(false)}>
              取消
            </button>
          </div>
          <input
            type="date"
            value={backfillDate}
            max={isoDate(new Date())}
            onChange={(e) => setBackfillDate(e.target.value)}
          />
          <div className="picker-list">
            {data.plans.map((plan) => (
              <button key={plan.id} className="picker-item" onClick={() => startFromPlan(plan, backfillDate)}>
                {plan.name}
              </button>
            ))}
            <button className="picker-item" onClick={() => startFree(backfillDate)}>
              自由训练
            </button>
          </div>
        </div>
      ) : (
        <button className="btn-outline" onClick={() => setBackfillOpen(true)}>
          补记训练
        </button>
      )}
    </div>
  )
}
