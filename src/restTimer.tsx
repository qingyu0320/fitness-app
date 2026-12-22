import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { formatCountdown } from './utils'

interface RestTimerValue {
  /** 当前剩余秒数，null 表示计时器未运行 */
  remaining: number | null
  /** 本轮总秒数（用于进度环） */
  total: number
  paused: boolean
  startRest: (seconds: number) => void
  pause: () => void
  resume: () => void
  addTime: (seconds: number) => void
  stop: () => void
}

const RestTimerContext = createContext<RestTimerValue | null>(null)

function beep() {
  try {
    const audioCtx = new AudioContext()
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.frequency.value = 880
    gain.gain.value = 0.15
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.start()
    osc.stop(audioCtx.currentTime + 0.25)
    osc.onended = () => audioCtx.close()
  } catch {
    // 无音频环境时忽略
  }
}

export function RestTimerProvider({ children }: { children: ReactNode }) {
  const [remaining, setRemaining] = useState<number | null>(null)
  const [total, setTotal] = useState(90)
  const [paused, setPaused] = useState(false)
  const remainingRef = useRef<number | null>(null)
  remainingRef.current = remaining

  const active = remaining !== null

  useEffect(() => {
    if (!active || paused) return
    const timer = setInterval(() => {
      const r = remainingRef.current
      if (r === null) return
      if (r <= 1) {
        beep()
        setRemaining(null)
        setPaused(false)
      } else {
        setRemaining(r - 1)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [active, paused])

  const startRest = useCallback((seconds: number) => {
    setPaused(false)
    setTotal(seconds)
    setRemaining(seconds)
  }, [])

  const value: RestTimerValue = {
    remaining,
    total,
    paused,
    startRest,
    pause: () => setPaused(true),
    resume: () => setPaused(false),
    addTime: (seconds: number) => {
      setTotal((t) => Math.max(t, (remainingRef.current ?? 0) + seconds))
      setRemaining((r) => (r === null ? null : r + seconds))
    },
    stop: () => {
      setRemaining(null)
      setPaused(false)
    },
  }

  return <RestTimerContext.Provider value={value}>{children}</RestTimerContext.Provider>
}

export function useRestTimer(): RestTimerValue {
  const ctx = useContext(RestTimerContext)
  if (!ctx) throw new Error('useRestTimer must be used within RestTimerProvider')
  return ctx
}

export function RestTimerBar() {
  const { remaining, total, paused, pause, resume, addTime, stop } = useRestTimer()
  if (remaining === null) return null

  // 进度环
  const r = 18
  const circumference = 2 * Math.PI * r
  const progress = total > 0 ? Math.min(1, remaining / total) : 0
  const offset = circumference * (1 - progress)

  return (
    <div className="rest-bar" role="status" aria-live="polite">
      <svg className="rest-ring" width="44" height="44" viewBox="0 0 44 44">
        <circle className="ring-track" cx="22" cy="22" r={r} />
        <circle
          className="ring-progress"
          cx="22"
          cy="22"
          r={r}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div>
        <div className="rest-bar-label">组间休息</div>
        <div className="rest-bar-time">{formatCountdown(remaining)}</div>
      </div>
      <div className="rest-bar-actions">
        <button className="btn-ghost" onClick={() => (paused ? resume() : pause())}>
          {paused ? '继续' : '暂停'}
        </button>
        <button className="btn-ghost" onClick={() => addTime(15)}>
          +15秒
        </button>
        <button className="btn-ghost" onClick={stop}>
          跳过
        </button>
      </div>
    </div>
  )
}
