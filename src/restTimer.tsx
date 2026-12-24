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

/**
 * 组间休息计时器。
 * 剩余时间由"结束时间戳 - 当前时间"实时计算（而非每秒减一），
 * 因此锁屏/切后台导致定时器停摆后，恢复时立即显示正确剩余时间。
 */
export function RestTimerProvider({ children }: { children: ReactNode }) {
  const [total, setTotal] = useState(90)
  /** 计时中：结束时刻的时间戳；null 表示未在计时 */
  const [endTs, setEndTs] = useState<number | null>(null)
  /** 暂停时剩余秒数；null 表示未暂停 */
  const [pausedLeft, setPausedLeft] = useState<number | null>(null)
  const [display, setDisplay] = useState(0)
  const endTsRef = useRef<number | null>(null)
  endTsRef.current = endTs

  const tick = useCallback(() => {
    const end = endTsRef.current
    if (end === null) return
    const r = Math.max(0, Math.ceil((end - Date.now()) / 1000))
    setDisplay(r)
    if (r <= 0) {
      endTsRef.current = null
      setEndTs(null)
      setDisplay(0)
      beep()
    }
  }, [])

  const active = endTs !== null

  useEffect(() => {
    if (!active) return
    const timer = setInterval(tick, 500)
    // 锁屏/切后台恢复可见时立即校正（定时器在后台可能被冻结）
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [active, tick])

  const startRest = useCallback((seconds: number) => {
    const end = Date.now() + seconds * 1000
    endTsRef.current = end
    setTotal(seconds)
    setPausedLeft(null)
    setEndTs(end)
    setDisplay(seconds)
  }, [])

  const pause = useCallback(() => {
    const end = endTsRef.current
    if (end === null) return
    const r = Math.max(0, Math.ceil((end - Date.now()) / 1000))
    endTsRef.current = null
    setEndTs(null)
    setPausedLeft(r)
    setDisplay(r)
  }, [])

  const resume = useCallback(() => {
    setPausedLeft((left) => {
      if (left === null) return null
      const end = Date.now() + left * 1000
      endTsRef.current = end
      setEndTs(end)
      return null
    })
  }, [])

  const addTime = useCallback((seconds: number) => {
    if (endTsRef.current !== null) {
      const end = endTsRef.current + seconds * 1000
      endTsRef.current = end
      setEndTs(end)
      setDisplay((d) => d + seconds)
      setTotal((t) => Math.max(t, t + seconds))
    } else {
      setPausedLeft((l) => (l === null ? null : l + seconds))
      setDisplay((d) => d + seconds)
      setTotal((t) => Math.max(t, t + seconds))
    }
  }, [])

  const stop = useCallback(() => {
    endTsRef.current = null
    setEndTs(null)
    setPausedLeft(null)
    setDisplay(0)
  }, [])

  const remaining = endTs !== null ? display : pausedLeft

  const value: RestTimerValue = {
    remaining,
    total,
    paused: pausedLeft !== null,
    startRest,
    pause,
    resume,
    addTime,
    stop,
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
