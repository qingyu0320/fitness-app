import { createContext, useContext, useEffect, useState } from 'react'
import type { Dispatch, ReactNode, SetStateAction } from 'react'
import type { AppData } from './types'

const STORAGE_KEY = 'fitness-app-data-v1'

function seedData(): AppData {
  return {
    exercises: [
      { id: 'ex-bench', name: '杠铃卧推', muscle: '胸' },
      { id: 'ex-squat', name: '杠铃深蹲', muscle: '腿' },
      { id: 'ex-deadlift', name: '硬拉', muscle: '背/腿' },
      { id: 'ex-ohp', name: '站姿肩推', muscle: '肩' },
      { id: 'ex-row', name: '杠铃划船', muscle: '背' },
      { id: 'ex-pullup', name: '引体向上', muscle: '背' },
      { id: 'ex-curl', name: '哑铃弯举', muscle: '手臂' },
      { id: 'ex-lunge', name: '箭步蹲', muscle: '腿' },
    ],
    plans: [
      {
        id: 'plan-push',
        name: '推日（胸肩三头）',
        exercises: [
          { exerciseId: 'ex-bench', sets: 4, reps: 8, weight: 40 },
          { exerciseId: 'ex-ohp', sets: 3, reps: 10, weight: 25 },
        ],
      },
      {
        id: 'plan-pull',
        name: '拉日（背二头）',
        exercises: [
          { exerciseId: 'ex-deadlift', sets: 3, reps: 5, weight: 60 },
          { exerciseId: 'ex-row', sets: 4, reps: 8, weight: 35 },
          { exerciseId: 'ex-curl', sets: 3, reps: 12, weight: 10 },
        ],
      },
      {
        id: 'plan-legs',
        name: '腿日',
        exercises: [
          { exerciseId: 'ex-squat', sets: 4, reps: 6, weight: 50 },
          { exerciseId: 'ex-lunge', sets: 3, reps: 10, weight: 20 },
        ],
      },
    ],
    sessions: [],
    settings: { restSeconds: 90 },
    draft: null,
  }
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedData()
    const parsed = JSON.parse(raw) as Partial<AppData>
    return {
      exercises: parsed.exercises ?? [],
      plans: parsed.plans ?? [],
      sessions: parsed.sessions ?? [],
      settings: parsed.settings ?? { restSeconds: 90 },
      draft: parsed.draft ?? null,
    }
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
