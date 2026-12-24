import { useState } from 'react'
import { StoreProvider, useStore } from './store'
import { RestTimerBar, RestTimerProvider } from './restTimer'
import TodayPage from './pages/TodayPage'
import HistoryPage from './pages/HistoryPage'
import PlansPage from './pages/PlansPage'
import StatsPage from './pages/StatsPage'

type Tab = 'today' | 'history' | 'plans' | 'stats'

const iconProps = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

function DumbbellIcon() {
  return (
    <svg {...iconProps}>
      <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />
    </svg>
  )
}

function CalendarIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8.5 3v4M15.5 3v4" />
    </svg>
  )
}

function PlanIcon() {
  return (
    <svg {...iconProps}>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
    </svg>
  )
}

function ChartIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 20V13M9.5 20V8M15 20v-9M20.5 20V5M2.5 20h20" />
    </svg>
  )
}

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'today', label: '今日', icon: <DumbbellIcon /> },
  { id: 'history', label: '记录', icon: <CalendarIcon /> },
  { id: 'plans', label: '计划', icon: <PlanIcon /> },
  { id: 'stats', label: '统计', icon: <ChartIcon /> },
]

function Shell() {
  const { data } = useStore()
  const [tab, setTab] = useState<Tab>('today')

  return (
    <div className="app">
      <header className="app-header">
        {/* 与 app 图标完全一致：圆形平蓝底 + 白色扁 H 哑铃 */}
        <div className="header-logo">
          <svg width="30" height="30" viewBox="0 0 512 512">
            <circle cx="256" cy="256" r="236" fill="#257de0" />
            <g fill="#ffffff">
              <rect x="164" y="233" width="184" height="46" />
              <rect x="82" y="169" width="82" height="174" />
              <rect x="348" y="169" width="82" height="174" />
            </g>
          </svg>
        </div>
        <h1>健身记录</h1>
        {data.draft && <span className="badge">训练中</span>}
      </header>

      <main className="app-main">
        {tab === 'today' && <TodayPage />}
        {tab === 'history' && <HistoryPage onNavigate={() => setTab('today')} />}
        {tab === 'plans' && <PlansPage />}
        {tab === 'stats' && <StatsPage />}
      </main>

      <RestTimerBar />

      <nav className="tab-bar">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab-item ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id}
          >
            <span className="tab-icon">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <RestTimerProvider>
        <Shell />
      </RestTimerProvider>
    </StoreProvider>
  )
}
