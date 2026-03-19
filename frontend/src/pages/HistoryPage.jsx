import { useEffect, useState } from 'react'
import axios from 'axios'
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts'
import { CheckCircle, XCircle, MinusCircle, RefreshCw, ChevronDown, ChevronUp, BarChart2 } from 'lucide-react'

const FEEDBACK_STYLE = {
  correct:   { icon: CheckCircle,  color: 'text-bull',  badge: 'bg-bull/20 text-bull',    label: 'Correct' },
  incorrect: { icon: XCircle,      color: 'text-bear',  badge: 'bg-bear/20 text-bear',    label: 'Incorrect' },
  partial:   { icon: MinusCircle,  color: 'text-amber', badge: 'bg-amber/20 text-amber',  label: 'Partial' },
}

function StatCard({ label, value, sub, color = 'text-white' }) {
  return (
    <div className="card text-center">
      <div className={`text-3xl font-mono font-bold ${color}`}>{value}</div>
      <div className="text-sm text-white mt-1">{label}</div>
      {sub && <div className="text-xs text-slate-500 mt-0.5">{sub}</div>}
    </div>
  )
}

function AccuracyDonut({ correct, incorrect, partial }) {
  const total = correct + incorrect + partial || 1
  const pct = Math.round((correct / total) * 100)
  const color = pct >= 70 ? '#10B981' : pct >= 40 ? '#F59E0B' : '#EF4444'

  return (
    <div className="card flex flex-col items-center justify-center">
      <div className="relative" style={{ width: 100, height: 100 }}>
        <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#1E2754" strokeWidth="4" />
          <circle cx="18" cy="18" r="15.9" fill="none"
            stroke={color} strokeWidth="4"
            strokeDasharray={`${pct} 100`} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-mono text-xl font-bold" style={{ color }}>{pct}%</span>
        </div>
      </div>
      <div className="text-sm text-slate-300 mt-2">Accuracy Rate</div>
      <div className="text-xs text-slate-500">based on feedback</div>
    </div>
  )
}

function FeedbackModal({ caseItem, onClose, onSaved }) {
  const [feedback, setFeedback] = useState(caseItem.user_feedback ?? '')
  const [notes, setNotes] = useState(caseItem.accuracy_notes ?? '')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!feedback) return
    setSaving(true)
    try {
      await axios.patch(`/api/history/${caseItem.id}/feedback`, {
        user_feedback: feedback,
        accuracy_notes: notes || null,
      })
      onSaved()
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-navy-800 border border-navy-600 rounded-xl w-full max-w-md p-6 space-y-4">
        <h3 className="font-semibold text-white">
          Rate Recommendation Accuracy
        </h3>
        <p className="text-xs text-slate-400">
          Case: <span className="font-mono">{caseItem.id.slice(0, 8)}…</span> —{' '}
          {caseItem.top_recommendation}
        </p>

        <div className="grid grid-cols-3 gap-3">
          {['correct', 'incorrect', 'partial'].map((v) => {
            const s = FEEDBACK_STYLE[v]
            return (
              <button key={v} type="button"
                onClick={() => setFeedback(v)}
                className={`py-3 rounded-lg border text-sm font-medium transition-colors flex flex-col items-center gap-1
                  ${feedback === v ? `border-current ${s.badge}` : 'border-navy-600 text-slate-400 hover:border-slate-500'}`}
              >
                <s.icon size={20} className={s.color} />
                {s.label}
              </button>
            )
          })}
        </div>

        <div>
          <label className="label">Notes (optional)</label>
          <textarea className="input h-20 resize-none" value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What was correct/incorrect about the recommendation?" />
        </div>

        <div className="flex gap-3 justify-end">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="button" onClick={save} disabled={!feedback || saving} className="btn-primary">
            {saving ? 'Saving…' : 'Save Feedback'}
          </button>
        </div>
      </div>
    </div>
  )
}

function CaseRow({ c, onRate }) {
  const [expanded, setExpanded] = useState(false)
  const [detail, setDetail] = useState(null)
  const fb = c.user_feedback ? FEEDBACK_STYLE[c.user_feedback] : null

  const loadDetail = async () => {
    if (detail) { setExpanded((e) => !e); return }
    try {
      const res = await axios.get(`/api/history/${c.id}`)
      setDetail(res.data)
      setExpanded(true)
    } catch {
      setExpanded((e) => !e)
    }
  }

  const scoreColor = (s) =>
    s >= 0.7 ? '#EF4444' : s >= 0.4 ? '#F59E0B' : '#3B82F6'

  // Build radar data from full report if available
  const radarData = detail?.full_report?.agent_outputs?.flatMap((ao) =>
    ao.scores.map((s) => ({ subject: s.name.replace(/_/g, ' '), A: s.score }))
  ) ?? []

  return (
    <>
      <tr className="border-b border-navy-700 hover:bg-navy-800/50 transition-colors">
        <td className="px-4 py-3 font-mono text-xs text-slate-400">
          {c.id.slice(0, 8)}…
        </td>
        <td className="px-4 py-3 text-xs text-slate-300">
          {new Date(c.timestamp).toLocaleDateString()}
        </td>
        <td className="px-4 py-3 text-sm text-white">{c.customer_name}</td>
        <td className="px-4 py-3 text-xs text-slate-400">{c.location}</td>
        <td className="px-4 py-3 text-xs text-slate-300">{c.vehicle}</td>
        <td className="px-4 py-3 text-xs text-white font-medium">{c.top_recommendation}</td>
        <td className="px-4 py-3">
          <span className="font-mono text-sm font-semibold" style={{ color: scoreColor(c.suitability_score) }}>
            {c.suitability_score.toFixed(3)}
          </span>
        </td>
        <td className="px-4 py-3">
          {fb ? (
            <span className={`badge ${fb.badge}`}>
              <fb.icon size={12} className="mr-1" />
              {fb.label}
            </span>
          ) : (
            <span className="text-xs text-slate-600">—</span>
          )}
        </td>
        <td className="px-4 py-3 flex items-center gap-2">
          <button type="button" onClick={() => onRate(c)}
            className="btn-ghost py-1 px-2 text-xs">Rate</button>
          <button type="button" onClick={loadDetail}
            className="btn-ghost py-1 px-2 text-xs flex items-center gap-1">
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            Detail
          </button>
        </td>
      </tr>

      {/* Expandable detail row */}
      {expanded && detail && (
        <tr className="border-b border-navy-700 bg-navy-900/60">
          <td colSpan={9} className="px-6 py-4">
            <div className="grid grid-cols-2 gap-6">
              {/* Executive summary */}
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase mb-2">Executive Summary</p>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {detail.full_report?.executive_summary}
                </p>
                {c.accuracy_notes && (
                  <div className="mt-3 p-3 bg-navy-800 rounded-lg">
                    <p className="text-xs font-semibold text-amber mb-1">Accuracy Notes</p>
                    <p className="text-xs text-slate-300">{c.accuracy_notes}</p>
                  </div>
                )}
              </div>

              {/* Radar chart */}
              {radarData.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase mb-2">Vector Profile</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <RadarChart data={radarData.slice(0, 8)}>
                      <PolarGrid stroke="#1E2754" />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 9, fill: '#64748b' }} />
                      <Radar dataKey="A" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.25} />
                      <Tooltip
                        contentStyle={{ background: '#0F1535', border: '1px solid #1E2754', borderRadius: 8, fontSize: 11 }}
                        formatter={(v) => v.toFixed(2)}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

export default function HistoryPage() {
  const [cases, setCases] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [rateCase, setRateCase] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const [cRes, sRes] = await Promise.all([
        axios.get('/api/history'),
        axios.get('/api/stats'),
      ])
      setCases(cRes.data)
      setStats(sRes.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center gap-2">
            <BarChart2 size={20} className="text-electric" />
            Case History &amp; Accuracy
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track past recommendations and validate their real-world accuracy.
          </p>
        </div>
        <button onClick={load} className="btn-ghost flex items-center gap-2">
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Stats bar */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <AccuracyDonut
            correct={stats.correct}
            incorrect={stats.incorrect}
            partial={stats.partial}
          />
          <StatCard label="Total Cases" value={stats.total_cases} />
          <StatCard label="Correct" value={stats.correct} color="text-bull" />
          <StatCard label="Partial" value={stats.partial} color="text-amber" />
          <StatCard label="Incorrect" value={stats.incorrect} color="text-bear" />
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-2 gap-4">
          <div className="card">
            <div className="text-xs text-slate-400 mb-1">Average Suitability Score</div>
            <div className="font-mono text-2xl font-bold text-electric">
              {stats.avg_suitability_score.toFixed(3)}
            </div>
            <div className="text-xs text-slate-500">across all cases</div>
          </div>
          <div className="card">
            <div className="text-xs text-slate-400 mb-1">Cases with Feedback</div>
            <div className="font-mono text-2xl font-bold text-white">
              {stats.cases_with_feedback}
              <span className="text-sm text-slate-500 font-normal ml-1">
                / {stats.total_cases}
              </span>
            </div>
            <div className="text-xs text-slate-500">
              {stats.total_cases - stats.cases_with_feedback} pending review
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="px-5 py-3 border-b border-navy-700 flex items-center justify-between">
          <span className="text-sm font-semibold text-white">All Cases</span>
          <span className="text-xs text-slate-500">{cases.length} record{cases.length !== 1 ? 's' : ''}</span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-500 text-sm">Loading cases…</div>
        ) : cases.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            No recommendations generated yet. Go to the Recommendation tab to create your first case.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-navy-700 text-xs text-slate-500 uppercase tracking-wide">
                  {['ID', 'Date', 'Customer', 'Location', 'Vehicle', 'Top Recommendation', 'Suit. Score', 'Feedback', 'Actions'].map(
                    (h) => (
                      <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {cases.map((c) => (
                  <CaseRow key={c.id} c={c} onRate={setRateCase} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Feedback modal */}
      {rateCase && (
        <FeedbackModal
          caseItem={rateCase}
          onClose={() => setRateCase(null)}
          onSaved={load}
        />
      )}
    </div>
  )
}
