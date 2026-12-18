import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { formatCountdown } from './utils'

interface RestTimerValue {
  /** 当前剩余秒数，null 表示计时器未运行 */
  remaining: number | null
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
    setRemaining(seconds)
  }, [])

  const value: RestTimerValue = {
    remaining,
    paused,
    startRest,
    pause: () => setPaused(true),
    resume: () => setPaused(false),
    addTime: (seconds: number) => setRemaining((r) => (r === null ? null : r + seconds)),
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
  const { remaining, paused, pause, resume, addTime, stop } = useRestTimer()
  if (remaining === null) return null

  return (
    <div className="rest-bar" role="status" aria-live="polite">
      <div className="rest-bar-label">组间休息</div>
      <div className="rest-bar-time">{formatCountdown(remaining)}</div>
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
