import { createContext, useContext, useEffect, useState } from 'react'
import type { Dispatch, ReactNode, SetStateAction } from 'react'
import type { AppData, Exercise } from './types'

const STORAGE_KEY = 'fitness-app-data-v1'
/** 种子数据版本：新增动作时 +1，启动时一次性合并到旧数据 */
const SEED_VERSION = 3
/** v3 起换用流行的分化训练计划，旧种子计划 id 退役（用户自建计划不受影响） */
const RETIRED_PLAN_IDS = new Set(['plan-push', 'plan-pull', 'plan-legs', 'plan-core'])

/** 动作库：81 个主流力量训练动作，按 6 大肌群分类（参考训记等健身 app 的动作库体系） */
const SEED_EXERCISES: Exercise[] = [
  // ---- 胸 ----
  { id: 'ex-bench', name: '杠铃卧推', muscle: '胸' },
  { id: 'ex-incline-bench', name: '上斜杠铃卧推', muscle: '胸' },
  { id: 'ex-decline-bench', name: '下斜杠铃卧推', muscle: '胸' },
  { id: 'ex-db-bench-press', name: '哑铃平板卧推', muscle: '胸' },
  { id: 'ex-incline-db-press', name: '上斜哑铃卧推', muscle: '胸' },
  { id: 'ex-db-fly', name: '哑铃飞鸟', muscle: '胸' },
  { id: 'ex-incline-db-fly', name: '上斜哑铃飞鸟', muscle: '胸' },
  { id: 'ex-cable-crossover', name: '绳索夹胸', muscle: '胸' },
  { id: 'ex-machine-chest-press', name: '器械推胸', muscle: '胸' },
  { id: 'ex-butterfly', name: '蝴蝶机夹胸', muscle: '胸' },
  { id: 'ex-dip', name: '双杠臂屈伸', muscle: '胸' },
  { id: 'ex-pushup', name: '俯卧撑', muscle: '胸' },
  // ---- 背 ----
  { id: 'ex-deadlift', name: '硬拉', muscle: '背' },
  { id: 'ex-sumo-deadlift', name: '相扑硬拉', muscle: '背' },
  { id: 'ex-row', name: '杠铃划船', muscle: '背' },
  { id: 'ex-db-row', name: '单臂哑铃划船', muscle: '背' },
  { id: 'ex-tbar-row', name: 'T杠划船', muscle: '背' },
  { id: 'ex-seated-row', name: '坐姿划船', muscle: '背' },
  { id: 'ex-smith-row', name: '史密斯划船', muscle: '背' },
  { id: 'ex-pullup', name: '引体向上', muscle: '背' },
  { id: 'ex-chinup', name: '反握引体向上', muscle: '背' },
  { id: 'ex-lat-pulldown', name: '高位下拉', muscle: '背' },
  { id: 'ex-straight-pulldown', name: '直臂下压', muscle: '背' },
  { id: 'ex-back-extension', name: '山羊挺身', muscle: '背' },
  // ---- 肩 ----
  { id: 'ex-ohp', name: '站姿肩推', muscle: '肩' },
  { id: 'ex-seated-barbell-press', name: '坐姿杠铃推举', muscle: '肩' },
  { id: 'ex-db-shoulder-press', name: '坐姿哑铃推举', muscle: '肩' },
  { id: 'ex-arnold-press', name: '阿诺德推举', muscle: '肩' },
  { id: 'ex-machine-shoulder-press', name: '器械推举', muscle: '肩' },
  { id: 'ex-lateral-raise', name: '哑铃侧平举', muscle: '肩' },
  { id: 'ex-cable-lateral-raise', name: '绳索侧平举', muscle: '肩' },
  { id: 'ex-front-raise', name: '哑铃前平举', muscle: '肩' },
  { id: 'ex-face-pull', name: '面拉', muscle: '肩' },
  { id: 'ex-reverse-fly', name: '俯身反向飞鸟', muscle: '肩' },
  { id: 'ex-upright-row', name: '直立划船', muscle: '肩' },
  { id: 'ex-shrug', name: '哑铃耸肩', muscle: '肩' },
  { id: 'ex-barbell-shrug', name: '杠铃耸肩', muscle: '肩' },
  // ---- 腿 ----
  { id: 'ex-squat', name: '杠铃深蹲', muscle: '腿' },
  { id: 'ex-front-squat', name: '杠铃前蹲', muscle: '腿' },
  { id: 'ex-smith-squat', name: '史密斯深蹲', muscle: '腿' },
  { id: 'ex-hack-squat', name: '哈克深蹲', muscle: '腿' },
  { id: 'ex-leg-press', name: '腿举', muscle: '腿' },
  { id: 'ex-lunge', name: '箭步蹲', muscle: '腿' },
  { id: 'ex-walking-lunge', name: '行走箭步蹲', muscle: '腿' },
  { id: 'ex-bulgarian-split', name: '保加利亚分腿蹲', muscle: '腿' },
  { id: 'ex-wall-sit', name: '靠墙静蹲', muscle: '腿' },
  { id: 'ex-leg-extension', name: '腿屈伸', muscle: '腿' },
  { id: 'ex-leg-curl', name: '腿弯举', muscle: '腿' },
  { id: 'ex-seated-leg-curl', name: '坐姿腿弯举', muscle: '腿' },
  { id: 'ex-rdl', name: '罗马尼亚硬拉', muscle: '腿' },
  { id: 'ex-leg-abduction', name: '腿外展', muscle: '腿' },
  { id: 'ex-leg-adduction', name: '腿内收', muscle: '腿' },
  { id: 'ex-hip-thrust', name: '臀推', muscle: '腿' },
  { id: 'ex-glute-bridge', name: '臀桥', muscle: '腿' },
  { id: 'ex-calf-raise', name: '站姿提踵', muscle: '腿' },
  { id: 'ex-seated-calf-raise', name: '坐姿提踵', muscle: '腿' },
  // ---- 手臂 ----
  { id: 'ex-barbell-curl', name: '杠铃弯举', muscle: '手臂' },
  { id: 'ex-curl', name: '哑铃弯举', muscle: '手臂' },
  { id: 'ex-hammer-curl', name: '锤式弯举', muscle: '手臂' },
  { id: 'ex-concentration-curl', name: '集中弯举', muscle: '手臂' },
  { id: 'ex-preacher-curl', name: '牧师凳弯举', muscle: '手臂' },
  { id: 'ex-incline-db-curl', name: '上斜哑铃弯举', muscle: '手臂' },
  { id: 'ex-cable-curl', name: '绳索弯举', muscle: '手臂' },
  { id: 'ex-tricep-pushdown', name: '绳索下压', muscle: '手臂' },
  { id: 'ex-single-arm-pushdown', name: '单臂绳索下压', muscle: '手臂' },
  { id: 'ex-skull-crusher', name: '仰卧臂屈伸', muscle: '手臂' },
  { id: 'ex-overhead-db-ext', name: '过顶哑铃臂屈伸', muscle: '手臂' },
  { id: 'ex-close-grip-bench', name: '窄距卧推', muscle: '手臂' },
  { id: 'ex-bench-dip', name: '凳上臂屈伸', muscle: '手臂' },
  { id: 'ex-wrist-curl', name: '腕弯举', muscle: '手臂' },
  { id: 'ex-reverse-wrist-curl', name: '反向腕弯举', muscle: '手臂' },
  { id: 'ex-farmer-walk', name: '农夫行走', muscle: '手臂' },
  // ---- 核心 ----
  { id: 'ex-crunch', name: '卷腹', muscle: '核心' },
  { id: 'ex-reverse-crunch', name: '反向卷腹', muscle: '核心' },
  { id: 'ex-hanging-leg-raise', name: '悬垂举腿', muscle: '核心' },
  { id: 'ex-plank', name: '平板支撑', muscle: '核心' },
  { id: 'ex-side-plank', name: '侧平板支撑', muscle: '核心' },
  { id: 'ex-russian-twist', name: '俄罗斯转体', muscle: '核心' },
  { id: 'ex-cable-crunch', name: '绳索卷腹', muscle: '核心' },
  { id: 'ex-ab-wheel', name: '健腹轮', muscle: '核心' },
  { id: 'ex-bird-dog', name: '鸟狗式', muscle: '核心' },
]

/** 肌群固定展示顺序 */
export const MUSCLE_ORDER = ['胸', '背', '肩', '腿', '手臂', '核心']

function seedData(): AppData {
  return {
    exercises: SEED_EXERCISES,
    plans: [
      {
        id: 'plan-chest-triceps',
        name: '胸 + 三头',
        exercises: [
          { exerciseId: 'ex-bench', sets: 4, reps: 8, weight: 40, restSec: 120, warmupSets: 1 },
          { exerciseId: 'ex-incline-db-press', sets: 3, reps: 10, weight: 20, restSec: 90 },
          { exerciseId: 'ex-butterfly', sets: 3, reps: 12, weight: 30, restSec: 60 },
          { exerciseId: 'ex-db-fly', sets: 3, reps: 12, weight: 12, restSec: 60 },
          { exerciseId: 'ex-tricep-pushdown', sets: 3, reps: 12, weight: 20, restSec: 60 },
          { exerciseId: 'ex-skull-crusher', sets: 3, reps: 10, weight: 15, restSec: 60 },
        ],
      },
      {
        id: 'plan-back-biceps',
        name: '背 + 二头',
        exercises: [
          { exerciseId: 'ex-deadlift', sets: 3, reps: 5, weight: 60, restSec: 150, warmupSets: 1 },
          { exerciseId: 'ex-pullup', sets: 3, reps: 8, weight: 0, restSec: 120 },
          { exerciseId: 'ex-row', sets: 4, reps: 8, weight: 35, restSec: 120 },
          { exerciseId: 'ex-lat-pulldown', sets: 3, reps: 10, weight: 35, restSec: 90 },
          { exerciseId: 'ex-barbell-curl', sets: 3, reps: 12, weight: 15, restSec: 60 },
          { exerciseId: 'ex-hammer-curl', sets: 3, reps: 12, weight: 10, restSec: 60 },
        ],
      },
      {
        id: 'plan-shoulder',
        name: '肩',
        exercises: [
          { exerciseId: 'ex-ohp', sets: 4, reps: 8, weight: 25, restSec: 120, warmupSets: 1 },
          { exerciseId: 'ex-db-shoulder-press', sets: 3, reps: 10, weight: 16, restSec: 90 },
          { exerciseId: 'ex-lateral-raise', sets: 4, reps: 12, weight: 8, restSec: 60 },
          { exerciseId: 'ex-front-raise', sets: 3, reps: 12, weight: 8, restSec: 60 },
          { exerciseId: 'ex-face-pull', sets: 3, reps: 15, weight: 15, restSec: 60 },
          { exerciseId: 'ex-shrug', sets: 3, reps: 12, weight: 15, restSec: 60 },
        ],
      },
      {
        id: 'plan-leg-day',
        name: '腿',
        exercises: [
          { exerciseId: 'ex-squat', sets: 4, reps: 6, weight: 50, restSec: 150, warmupSets: 1 },
          { exerciseId: 'ex-leg-press', sets: 3, reps: 10, weight: 80, restSec: 120 },
          { exerciseId: 'ex-rdl', sets: 3, reps: 8, weight: 40, restSec: 120 },
          { exerciseId: 'ex-leg-extension', sets: 3, reps: 12, weight: 30, restSec: 60 },
          { exerciseId: 'ex-leg-curl', sets: 3, reps: 12, weight: 30, restSec: 60 },
          { exerciseId: 'ex-calf-raise', sets: 4, reps: 15, weight: 30, restSec: 60 },
        ],
      },
      {
        id: 'plan-core-day',
        name: '核心',
        exercises: [
          { exerciseId: 'ex-crunch', sets: 3, reps: 15, weight: 0, restSec: 60 },
          { exerciseId: 'ex-hanging-leg-raise', sets: 3, reps: 10, weight: 0, restSec: 60 },
          { exerciseId: 'ex-plank', sets: 3, reps: 60, weight: 0, restSec: 60 },
          { exerciseId: 'ex-russian-twist', sets: 3, reps: 20, weight: 5, restSec: 60 },
          { exerciseId: 'ex-ab-wheel', sets: 3, reps: 8, weight: 0, restSec: 60 },
        ],
      },
    ],
    sessions: [],
    settings: { restSeconds: 90 },
    draft: null,
    dataVersion: SEED_VERSION,
  }
}

/** 把种子数据里新增的动作/计划动作合并进已有数据，并统一名称/分类（不碰用户记录） */
function mergeSeed(data: AppData): AppData {
  const seed = seedData()
  const byId = new Map(seed.exercises.map((e) => [e.id, e]))

  const exercises = data.exercises.map((e) => {
    const s = byId.get(e.id)
    return s ? { ...e, name: s.name, muscle: s.muscle } : e
  })
  const exIds = new Set(exercises.map((e) => e.id))
  for (const s of seed.exercises) {
    if (!exIds.has(s.id)) exercises.push(s)
  }

  // 计划：用户自建计划保留；退役的旧种子计划移除；同 id 计划补入新增动作；缺的种子计划补上
  const plans = data.plans
    .filter((p) => !RETIRED_PLAN_IDS.has(p.id))
    .map((p) => {
      const seedPlan = seed.plans.find((sp) => sp.id === p.id)
      if (!seedPlan) return p
      const have = new Set(p.exercises.map((pe) => pe.exerciseId))
      const additions = seedPlan.exercises.filter((pe) => !have.has(pe.exerciseId))
      return additions.length ? { ...p, exercises: [...p.exercises, ...additions] } : p
    })
  const planIds = new Set(plans.map((p) => p.id))
  for (const sp of seed.plans) {
    if (!planIds.has(sp.id)) plans.push(sp)
  }

  return { ...data, exercises, plans, dataVersion: SEED_VERSION }
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedData()
    const parsed = JSON.parse(raw) as Partial<AppData>
    const base: AppData = {
      exercises: parsed.exercises ?? [],
      plans: parsed.plans ?? [],
      sessions: parsed.sessions ?? [],
      settings: parsed.settings ?? { restSeconds: 90 },
      draft: parsed.draft ?? null,
      dataVersion: parsed.dataVersion,
    }
    return base.dataVersion === SEED_VERSION ? base : mergeSeed(base)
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
