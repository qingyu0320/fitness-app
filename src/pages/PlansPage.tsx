import { useRef, useState } from 'react'
import { MUSCLE_ORDER, useStore } from '../store'
import NumInput from '../components/NumInput'
import type { AppData, Plan } from '../types'
import { isoDate, uid } from '../utils'

export default function PlansPage() {
  const { data, setData } = useStore()
  const [openPlanId, setOpenPlanId] = useState<string | null>(null)
  const [openMuscle, setOpenMuscle] = useState<string | null>(null)
  const [newExerciseName, setNewExerciseName] = useState('')
  const [newExerciseMuscle, setNewExerciseMuscle] = useState('')
  const [dataMsg, setDataMsg] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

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
        settings: parsed.settings ?? { restSeconds: 90 },
        draft: null,
        dataVersion: parsed.dataVersion,
      })
      setDataMsg('✅ 导入成功！数据已恢复。')
    } catch {
      setDataMsg('❌ 导入失败：文件无法解析')
    }
  }

  const updatePlan = (planId: string, fn: (p: Plan) => Plan) => {
    setData((d) => ({ ...d, plans: d.plans.map((p) => (p.id === planId ? fn(p) : p)) }))
  }

  const addPlan = () => {
    const plan: Plan = { id: uid(), name: '新计划', exercises: [] }
    setData((d) => ({ ...d, plans: [...d.plans, plan] }))
    setOpenPlanId(plan.id)
  }

  const removePlan = (planId: string) => {
    if (!confirm('删除这个训练计划？')) return
    setData((d) => ({ ...d, plans: d.plans.filter((p) => p.id !== planId) }))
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

  return (
    <div className="page">
      <h2>训练计划</h2>
      {data.plans.map((plan) => (
        <div className="card" key={plan.id}>
          <div className="exercise-header">
            <input
              className="plan-name-input"
              value={plan.name}
              onChange={(e) => updatePlan(plan.id, (p) => ({ ...p, name: e.target.value }))}
            />
            <div className="row-actions">
              <button className="btn-ghost" onClick={() => setOpenPlanId(openPlanId === plan.id ? null : plan.id)}>
                {openPlanId === plan.id ? '收起' : '编辑'}
              </button>
              <button className="btn-ghost danger" onClick={() => removePlan(plan.id)}>
                删除
              </button>
            </div>
          </div>

          {openPlanId === plan.id && (
            <div className="plan-editor">
              {plan.exercises.map((pe, idx) => {
                const ex = data.exercises.find((e) => e.id === pe.exerciseId)
                return (
                  <div className="plan-exercise-row" key={idx}>
                    <select
                      value={pe.exerciseId}
                      onChange={(e) =>
                        updatePlan(plan.id, (p) => ({
                          ...p,
                          exercises: p.exercises.map((x, i) =>
                            i === idx ? { ...x, exerciseId: e.target.value } : x,
                          ),
                        }))
                      }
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
                        onChange={(n) =>
                          updatePlan(plan.id, (p) => ({
                            ...p,
                            exercises: p.exercises.map((x, i) =>
                              i === idx ? { ...x, sets: Math.max(1, Math.round(n)) } : x,
                            ),
                          }))
                        }
                      />
                    </label>
                    <label>
                      次
                      <NumInput
                        value={pe.reps}
                        inputMode="numeric"
                        ariaLabel="次数"
                        onChange={(n) =>
                          updatePlan(plan.id, (p) => ({
                            ...p,
                            exercises: p.exercises.map((x, i) =>
                              i === idx ? { ...x, reps: Math.max(1, Math.round(n)) } : x,
                            ),
                          }))
                        }
                      />
                    </label>
                    <label>
                      kg
                      <NumInput
                        value={pe.weight}
                        inputMode="decimal"
                        ariaLabel="重量"
                        onChange={(n) =>
                          updatePlan(plan.id, (p) => ({
                            ...p,
                            exercises: p.exercises.map((x, i) =>
                              i === idx ? { ...x, weight: Math.max(0, n) } : x,
                            ),
                          }))
                        }
                      />
                    </label>
                    <label>
                      休息(s)
                      <NumInput
                        value={pe.restSec ?? data.settings.restSeconds}
                        inputMode="numeric"
                        ariaLabel="组间休息秒数"
                        onChange={(n) =>
                          updatePlan(plan.id, (p) => ({
                            ...p,
                            exercises: p.exercises.map((x, i) =>
                              i === idx ? { ...x, restSec: Math.max(0, Math.round(n)) } : x,
                            ),
                          }))
                        }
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
              <select
                className="add-to-plan"
                value=""
                onChange={(e) => {
                  const exerciseId = e.target.value
                  if (!exerciseId) return
                  updatePlan(plan.id, (p) => ({
                    ...p,
                    exercises: [...p.exercises, { exerciseId, sets: 3, reps: 10, weight: 20 }],
                  }))
                }}
              >
                <option value="">+ 添加动作到此计划…</option>
                {data.exercises.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      ))}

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
