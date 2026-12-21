import { createContext, useContext, useEffect, useState } from 'react'
import type { Dispatch, ReactNode, SetStateAction } from 'react'
import type { AppData } from './types'

const STORAGE_KEY = 'fitness-app-data-v1'

function seedData(): AppData {
  return {
    exercises: [
      // 胸
      { id: 'ex-bench', name: '杠铃卧推', muscle: '胸' },
      { id: 'ex-incline-db-press', name: '上斜哑铃卧推', muscle: '胸' },
      { id: 'ex-db-fly', name: '哑铃飞鸟', muscle: '胸' },
      { id: 'ex-cable-crossover', name: '绳索夹胸', muscle: '胸' },
      { id: 'ex-dip', name: '双杠臂屈伸', muscle: '胸' },
      // 背
      { id: 'ex-deadlift', name: '硬拉', muscle: '背/腿' },
      { id: 'ex-row', name: '杠铃划船', muscle: '背' },
      { id: 'ex-pullup', name: '引体向上', muscle: '背' },
      { id: 'ex-lat-pulldown', name: '高位下拉', muscle: '背' },
      { id: 'ex-seated-row', name: '坐姿划船', muscle: '背' },
      { id: 'ex-straight-pulldown', name: '直臂下压', muscle: '背' },
      { id: 'ex-back-extension', name: '山羊挺身', muscle: '下背' },
      // 肩
      { id: 'ex-ohp', name: '站姿肩推', muscle: '肩' },
      { id: 'ex-db-shoulder-press', name: '坐姿哑铃推举', muscle: '肩' },
      { id: 'ex-lateral-raise', name: '哑铃侧平举', muscle: '肩' },
      { id: 'ex-front-raise', name: '哑铃前平举', muscle: '肩' },
      { id: 'ex-face-pull', name: '面拉', muscle: '肩' },
      { id: 'ex-shrug', name: '哑铃耸肩', muscle: '斜方' },
      // 腿
      { id: 'ex-squat', name: '杠铃深蹲', muscle: '腿' },
      { id: 'ex-front-squat', name: '杠铃前蹲', muscle: '腿' },
      { id: 'ex-leg-press', name: '腿举', muscle: '腿' },
      { id: 'ex-lunge', name: '箭步蹲', muscle: '腿' },
      { id: 'ex-bulgarian-split', name: '保加利亚分腿蹲', muscle: '腿' },
      { id: 'ex-leg-extension', name: '腿屈伸', muscle: '股四头' },
      { id: 'ex-leg-curl', name: '腿弯举', muscle: '腘绳肌' },
      { id: 'ex-rdl', name: '罗马尼亚硬拉', muscle: '腘绳肌' },
      { id: 'ex-calf-raise', name: '提踵', muscle: '小腿' },
      { id: 'ex-hip-thrust', name: '臀推', muscle: '臀' },
      // 手臂
      { id: 'ex-barbell-curl', name: '杠铃弯举', muscle: '二头' },
      { id: 'ex-curl', name: '哑铃弯举', muscle: '手臂' },
      { id: 'ex-hammer-curl', name: '锤式弯举', muscle: '二头' },
      { id: 'ex-tricep-pushdown', name: '绳索下压', muscle: '三头' },
      { id: 'ex-skull-crusher', name: '仰卧臂屈伸', muscle: '三头' },
      { id: 'ex-close-grip-bench', name: '窄距卧推', muscle: '三头' },
      // 核心
      { id: 'ex-crunch', name: '卷腹', muscle: '核心' },
      { id: 'ex-hanging-leg-raise', name: '悬垂举腿', muscle: '核心' },
      { id: 'ex-plank', name: '平板支撑', muscle: '核心' },
      { id: 'ex-russian-twist', name: '俄罗斯转体', muscle: '核心' },
    ],
    plans: [
      {
        id: 'plan-push',
        name: '推日（胸肩三头）',
        exercises: [
          { exerciseId: 'ex-bench', sets: 4, reps: 8, weight: 40 },
          { exerciseId: 'ex-incline-db-press', sets: 3, reps: 10, weight: 20 },
          { exerciseId: 'ex-db-fly', sets: 3, reps: 12, weight: 12 },
          { exerciseId: 'ex-ohp', sets: 3, reps: 10, weight: 25 },
          { exerciseId: 'ex-lateral-raise', sets: 3, reps: 15, weight: 8 },
          { exerciseId: 'ex-tricep-pushdown', sets: 3, reps: 12, weight: 20 },
        ],
      },
      {
        id: 'plan-pull',
        name: '拉日（背二头）',
        exercises: [
          { exerciseId: 'ex-deadlift', sets: 3, reps: 5, weight: 60 },
          { exerciseId: 'ex-pullup', sets: 3, reps: 8, weight: 0 },
          { exerciseId: 'ex-row', sets: 4, reps: 8, weight: 35 },
          { exerciseId: 'ex-lat-pulldown', sets: 3, reps: 10, weight: 35 },
          { exerciseId: 'ex-face-pull', sets: 3, reps: 15, weight: 15 },
          { exerciseId: 'ex-barbell-curl', sets: 3, reps: 12, weight: 15 },
        ],
      },
      {
        id: 'plan-legs',
        name: '腿日',
        exercises: [
          { exerciseId: 'ex-squat', sets: 4, reps: 6, weight: 50 },
          { exerciseId: 'ex-leg-press', sets: 3, reps: 10, weight: 80 },
          { exerciseId: 'ex-rdl', sets: 3, reps: 8, weight: 40 },
          { exerciseId: 'ex-leg-extension', sets: 3, reps: 12, weight: 30 },
          { exerciseId: 'ex-leg-curl', sets: 3, reps: 12, weight: 30 },
          { exerciseId: 'ex-calf-raise', sets: 4, reps: 15, weight: 30 },
        ],
      },
      {
        id: 'plan-core',
        name: '核心日（腹肌）',
        exercises: [
          { exerciseId: 'ex-crunch', sets: 3, reps: 15, weight: 0 },
          { exerciseId: 'ex-hanging-leg-raise', sets: 3, reps: 10, weight: 0 },
          { exerciseId: 'ex-plank', sets: 3, reps: 60, weight: 0 },
          { exerciseId: 'ex-russian-twist', sets: 3, reps: 20, weight: 5 },
        ],
      },
    ],
    sessions: [],
    settings: { restSeconds: 90 },
    draft: null,
  }
}

/** 把种子数据里新增的动作/计划动作合并进已有数据（不覆盖用户已有的内容） */
function mergeSeed(data: AppData): AppData {
  const seed = seedData()
  const exIds = new Set(data.exercises.map((e) => e.id))
  const exercises = [...data.exercises, ...seed.exercises.filter((e) => !exIds.has(e.id))]

  const plans = data.plans.map((p) => {
    const seedPlan = seed.plans.find((sp) => sp.id === p.id)
    if (!seedPlan) return p
    const have = new Set(p.exercises.map((pe) => pe.exerciseId))
    const additions = seedPlan.exercises.filter((pe) => !have.has(pe.exerciseId))
    return additions.length ? { ...p, exercises: [...p.exercises, ...additions] } : p
  })

  return { ...data, exercises, plans }
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedData()
    const parsed = JSON.parse(raw) as Partial<AppData>
    return mergeSeed({
      exercises: parsed.exercises ?? [],
      plans: parsed.plans ?? [],
      sessions: parsed.sessions ?? [],
      settings: parsed.settings ?? { restSeconds: 90 },
      draft: parsed.draft ?? null,
    })
  } catch {
    return seedData()
  }
}

interface StoreValue {
  data: AppData
  setData: Dispatch<SetStateAction<AppData>>
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(load)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data])

  return <StoreContext.Provider value={{ data, setData }}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
