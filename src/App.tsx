import { useState } from 'react'
import { StoreProvider, useStore } from './store'
import { RestTimerBar, RestTimerProvider } from './restTimer'
import TodayPage from './pages/TodayPage'
import HistoryPage from './pages/HistoryPage'
import PlansPage from './pages/PlansPage'
import StatsPage from './pages/StatsPage'

type Tab = 'today' | 'history' | 'plans' | 'stats'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: '今日', icon: '🏋️' },
  { id: 'history', label: '记录', icon: '📋' },
  { id: 'plans', label: '计划', icon: '🗂️' },
  { id: 'stats', label: '统计', icon: '📈' },
]

function Shell() {
  const { data } = useStore()
  const [tab, setTab] = useState<Tab>('today')

  return (
    <div className="app">
      <header className="app-header">
        <h1>健身记录</h1>
        {data.draft && <span className="badge">训练中</span>}
      </header>

      <main className="app-main">
        {tab === 'today' && <TodayPage />}
        {tab === 'history' && <HistoryPage />}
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
