import { useRef, useState } from 'react'
import { MUSCLE_ORDER, useStore } from '../store'
import NumInput from '../components/NumInput'
import type { AppData, Plan, PlanExercise } from '../types'
import { isoDate, uid } from '../utils'

const FALLBACK: PlanExercise = { exerciseId: '', sets: 3, reps: 10, weight: 20 }

export default function PlansPage() {
  const { data, setData } = useStore()
  /** 展开查看的计划 id（点卡片切换） */
  const [viewPlanId, setViewPlanId] = useState<string | null>(null)
  /** 正在编辑的计划 id（点"编辑"进入，名字和内容才可修改） */
  const [editPlanId, setEditPlanId] = useState<string | null>(null)
  const [openMuscle, setOpenMuscle] = useState<string | null>(null)
  /** 打开"添加动作到此计划"搜索选择器的计划 id */
  const [pickerPlanId, setPickerPlanId] = useState<string | null>(null)
  const [pickerQuery, setPickerQuery] = useState('')
  const [pickerMuscle, setPickerMuscle] = useState('全部')
  const [newExerciseName, setNewExerciseName] = useState('')
  const [newExerciseMuscle, setNewExerciseMuscle] = useState('')
  const [dataMsg, setDataMsg] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const updatePlan = (planId: string, fn: (p: Plan) => Plan) => {
    setData((d) => ({ ...d, plans: d.plans.map((p) => (p.id === planId ? fn(p) : p)) }))
  }

  /** 修改计划中某动作的设置，并自动记忆为该动作的默认值（动作库不展示） */
  const updatePlanExercise = (planId: string, idx: number, patch: Partial<PlanExercise>) => {
    let target: PlanExercise | undefined
    updatePlan(planId, (p) => ({
      ...p,
      exercises: p.exercises.map((x, i) => {
        if (i !== idx) return x
        target = { ...x, ...patch }
        return target
      }),
    }))
    if (target) {
      const t = target
      setData((d) => ({
        ...d,
        exercises: d.exercises.map((e) =>
          e.id === t.exerciseId
            ? {
                ...e,
                defaults: {
                  sets: t.sets,
                  reps: t.reps,
                  weight: t.weight,
                  restSec: t.restSec,
                  warmupSets: t.warmupSets,
                },
              }
            : e,
        ),
      }))
    }
  }

  const addPlan = () => {
    const plan: Plan = { id: uid(), name: '新计划', exercises: [] }
    setData((d) => ({ ...d, plans: [...d.plans, plan] }))
    setEditPlanId(plan.id)
    setViewPlanId(plan.id)
  }

  const removePlan = (planId: string) => {
    if (!confirm('删除这个训练计划？')) return
    setData((d) => ({ ...d, plans: d.plans.filter((p) => p.id !== planId) }))
    if (viewPlanId === planId) setViewPlanId(null)
    if (editPlanId === planId) setEditPlanId(null)
  }

  /** 添加动作到计划：优先用记忆的默认设置 */
  const addExerciseToPlan = (planId: string, exerciseId: string) => {
    const ex = data.exercises.find((e) => e.id === exerciseId)
    const d = ex?.defaults
    updatePlan(planId, (p) => ({
      ...p,
      exercises: [
        ...p.exercises,
        {
          exerciseId,
          sets: d?.sets ?? FALLBACK.sets,
          reps: d?.reps ?? FALLBACK.reps,
          weight: d?.weight ?? FALLBACK.weight,
          restSec: d?.restSec,
          warmupSets: d?.warmupSets,
        },
      ],
    }))
  }

  const addExerciseToLibrary = () => {
    const name = newExerciseName.trim()
    if (!name) return
    setData((d) => ({
      ...d,
      exercises: [...d.exercises, { id: uid(), name, muscle: newExerciseMuscle.trim() || '其他' }],
    }))
    setNewExerciseName('')
    setNewExerciseMuscle('')
  }

  const removeExerciseFromLibrary = (exerciseId: string) => {
    const used = data.plans.some((p) => p.exercises.some((pe) => pe.exerciseId === exerciseId))
    if (used && !confirm('这个动作已在计划中使用，删除后计划里的对应条目将失效，确定删除？')) return
    setData((d) => ({ ...d, exercises: d.exercises.filter((e) => e.id !== exerciseId) }))
  }

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `健身记录备份-${isoDate(new Date())}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const importData = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<AppData>
      if (!Array.isArray(parsed.exercises) || !Array.isArray(parsed.plans) || !Array.isArray(parsed.sessions)) {
        setDataMsg('❌ 文件格式不正确：不是有效的健身记录备份文件')
        return
      }
      if (!confirm('导入将覆盖当前所有数据（训练记录、计划、动作），确定继续吗？')) return
      setData({
        exercises: parsed.exercises,
        plans: parsed.plans,
        sessions: parsed.sessions,
        schedules: parsed.schedules ?? [],
        settings: parsed.settings ?? { restSeconds: 90 },
        draft: null,
        dataVersion: parsed.dataVersion,
      })
      setDataMsg('✅ 导入成功！数据已恢复。')
    } catch {
      setDataMsg('❌ 导入失败：文件无法解析')
    }
  }

  return (
    <div className="page">
      <h2>训练计划</h2>
      {data.plans.map((plan) => {
        const editing = editPlanId === plan.id
        const viewing = viewPlanId === plan.id && !editing
        return (
          <div
            className="card plan-card-clickable"
            key={plan.id}
            onClick={() => {
              if (!editing) setViewPlanId(viewPlanId === plan.id ? null : plan.id)
            }}
          >
            <div className="exercise-header">
              {editing ? (
                <input
                  className="plan-name-input"
                  value={plan.name}
                  onChange={(e) => updatePlan(plan.id, (p) => ({ ...p, name: e.target.value }))}
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <div className="exercise-name">{plan.name}</div>
              )}
              <div className="row-actions">
                {editing ? (
                  <button
                    className="btn-ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      setEditPlanId(null)
                    }}
                  >
                    完成
                  </button>
                ) : (
                  <button
                    className="btn-ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      setEditPlanId(plan.id)
                      setViewPlanId(plan.id)
                    }}
                  >
                    编辑
                  </button>
                )}
                <button
                  className="btn-ghost danger"
                  onClick={(e) => {
                    e.stopPropagation()
                    removePlan(plan.id)
                  }}
                >
                  删除
                </button>
              </div>
            </div>

            {viewing && (
              <div className="plan-view">
                {plan.exercises.length === 0 && <span className="muted">还没有添加动作</span>}
                {plan.exercises.map((pe, idx) => {
                  const ex = data.exercises.find((e) => e.id === pe.exerciseId)
                  return (
                    <div className="plan-view-row" key={idx}>
                      <span className="exercise-name">{ex?.name ?? '（已删除的动作）'}</span>
                      <span className="muted">
                        {pe.warmupSets ? `热身${pe.warmupSets}组 + ` : ''}
                        {pe.sets}组×{pe.reps}次 · {pe.weight}kg · 休息{pe.restSec ?? data.settings.restSeconds}s
                      </span>
                    </div>
                  )
                })}
              </div>
            )}

            {editing && (
              <div className="plan-editor" onClick={(e) => e.stopPropagation()}>
                {plan.exercises.map((pe, idx) => {
                  const ex = data.exercises.find((e) => e.id === pe.exerciseId)
                  return (
                    <div className="plan-exercise-row" key={idx}>
                      <select
                        value={pe.exerciseId}
                        onChange={(e) => updatePlanExercise(plan.id, idx, { exerciseId: e.target.value })}
                      >
                        {!ex && <option value={pe.exerciseId}>（已删除的动作）</option>}
                        {data.exercises.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name}
                          </option>
                        ))}
                      </select>
                      <label>
                        组
                        <NumInput
                          value={pe.sets}
                          inputMode="numeric"
                          ariaLabel="组数"
                          onChange={(n) => updatePlanExercise(plan.id, idx, { sets: Math.max(1, Math.round(n)) })}
                        />
                      </label>
                      <label>
                        次
                        <NumInput
                          value={pe.reps}
                          inputMode="numeric"
                          ariaLabel="次数"
                          onChange={(n) => updatePlanExercise(plan.id, idx, { reps: Math.max(1, Math.round(n)) })}
                        />
                      </label>
                      <label>
                        kg
                        <NumInput
                          value={pe.weight}
                          inputMode="decimal"
                          ariaLabel="重量"
                          onChange={(n) => updatePlanExercise(plan.id, idx, { weight: Math.max(0, n) })}
                        />
                      </label>
                      <label>
                        休息(s)
                        <NumInput
                          value={pe.restSec ?? data.settings.restSeconds}
                          inputMode="numeric"
                          ariaLabel="组间休息秒数"
                          onChange={(n) => updatePlanExercise(plan.id, idx, { restSec: Math.max(0, Math.round(n)) })}
                        />
                      </label>
                      <label>
                        热身(组)
                        <NumInput
                          value={pe.warmupSets ?? 0}
                          inputMode="numeric"
                          ariaLabel="热身组数"
                          onChange={(n) => updatePlanExercise(plan.id, idx, { warmupSets: Math.max(0, Math.round(n)) })}
                        />
                      </label>
                      <button
                        className="btn-ghost danger"
                        onClick={() =>
                          updatePlan(plan.id, (p) => ({ ...p, exercises: p.exercises.filter((_, i) => i !== idx) }))
                        }
                      >
                        移除
                      </button>
                    </div>
                  )
                })}
                {pickerPlanId === plan.id ? (
                  <>
                    <div className="exercise-header">
                      <div className="exercise-name">添加动作到此计划</div>
                      <button
                        className="btn-ghost"
                        onClick={() => {
                          setPickerPlanId(null)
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
                          <button
                            key={e.id}
                            className="picker-item"
                            onClick={() => {
                              addExerciseToPlan(plan.id, e.id)
                              setPickerPlanId(null)
                              setPickerQuery('')
                              setPickerMuscle('全部')
                            }}
                          >
                            {e.name} <span className="muted">{e.muscle}</span>
                          </button>
                        ))}
                    </div>
                  </>
                ) : (
                  <button className="btn-soft" onClick={() => setPickerPlanId(plan.id)}>
                    + 添加动作到此计划…
                  </button>
                )}
              </div>
            )}
          </div>
        )
      })}

      <button className="btn-outline" onClick={addPlan}>
        + 新建计划
      </button>

      <h2>动作库（{data.exercises.length} 个）</h2>
      {openMuscle === null ? (
        <div className="card">
          {[...MUSCLE_ORDER, '其他'].map((muscle) => {
            const count = data.exercises.filter((e) =>
              muscle === '其他' ? !MUSCLE_ORDER.includes(e.muscle) : e.muscle === muscle,
            ).length
            if (count === 0) return null
            return (
              <button
                className="library-row library-group-row"
                key={muscle}
                onClick={() => {
                  setOpenMuscle(muscle)
                  setNewExerciseMuscle(muscle === '其他' ? '' : muscle)
                }}
              >
                <span className="exercise-name">
                  {muscle} <span className="muted">· {count} 个动作</span>
                </span>
                <span className="muted">›</span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="card">
          <div className="exercise-header">
            <button className="btn-ghost" onClick={() => setOpenMuscle(null)}>
              ‹ 返回
            </button>
            <div className="exercise-name">
              {openMuscle}
              <span className="muted">
                {' '}
                ·{' '}
                {
                  data.exercises.filter((e) =>
                    openMuscle === '其他' ? !MUSCLE_ORDER.includes(e.muscle) : e.muscle === openMuscle,
                  ).length
                }{' '}
                个动作
              </span>
            </div>
            <span />
          </div>
          {data.exercises
            .filter((e) => (openMuscle === '其他' ? !MUSCLE_ORDER.includes(e.muscle) : e.muscle === openMuscle))
            .map((e) => (
              <div className="library-row" key={e.id}>
                <span>{e.name}</span>
                <button className="btn-ghost danger" onClick={() => removeExerciseFromLibrary(e.id)}>
                  删除
                </button>
              </div>
            ))}
        </div>
      )}
      <div className="card">
        <div className="library-group-title">添加自定义动作</div>
        <div className="library-add">
          <input
            placeholder="动作名称"
            value={newExerciseName}
            onChange={(e) => setNewExerciseName(e.target.value)}
          />
          <select value={newExerciseMuscle} onChange={(e) => setNewExerciseMuscle(e.target.value)}>
            <option value="">部位…</option>
            {MUSCLE_ORDER.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <button className="btn-primary" onClick={addExerciseToLibrary}>
            添加
          </button>
        </div>
      </div>

      <h2>数据管理</h2>
      <div className="card">
        <div className="muted">把训练数据备份为 JSON 文件，换手机或清理浏览器数据时可导入恢复。</div>
        <div className="library-add">
          <button className="btn-outline" onClick={exportData}>
            导出数据
          </button>
          <button className="btn-outline" onClick={() => fileInputRef.current?.click()}>
            导入数据
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void importData(f)
              e.target.value = ''
            }}
          />
        </div>
        {dataMsg && <div className="muted">{dataMsg}</div>}
      </div>
    </div>
  )
}
