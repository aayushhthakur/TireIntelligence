import { NavLink, Routes, Route, Navigate } from 'react-router-dom'
import RecommendationPage from './pages/RecommendationPage'
import HistoryPage from './pages/HistoryPage'

const TAB_CLS =
  'px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap'
const ACTIVE_CLS = 'border-electric text-electric'
const INACTIVE_CLS = 'border-transparent text-slate-400 hover:text-white hover:border-slate-500'

export default function App() {
  return (
    <div className="flex flex-col h-full">
      {/* ── Top bar ── */}
      <header className="bg-navy-950 border-b border-navy-700 flex-shrink-0">
        <div className="max-w-screen-xl mx-auto px-6 flex items-center gap-8 h-14">
          <span className="font-mono font-semibold text-electric tracking-tight text-lg select-none">
            TyreAI
          </span>
          <span className="text-slate-500 text-xs hidden sm:block">
            Multi-Agent Recommendation Engine
          </span>
          <nav className="flex ml-auto">
            <NavLink
              to="/recommend"
              className={({ isActive }) =>
                `${TAB_CLS} ${isActive ? ACTIVE_CLS : INACTIVE_CLS}`
              }
            >
              Recommendation
            </NavLink>
            <NavLink
              to="/history"
              className={({ isActive }) =>
                `${TAB_CLS} ${isActive ? ACTIVE_CLS : INACTIVE_CLS}`
              }
            >
              Case History & Accuracy
            </NavLink>
          </nav>
        </div>
      </header>

      {/* ── Page content ── */}
      <main className="flex-1 overflow-hidden">
        <Routes>
          <Route path="/" element={<Navigate to="/recommend" replace />} />
          <Route path="/recommend" element={<RecommendationPage />} />
          <Route path="/history" element={<HistoryPage />} />
        </Routes>
      </main>
    </div>
  )
}
