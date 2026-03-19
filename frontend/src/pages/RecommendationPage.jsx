import { useState } from 'react'
import axios from 'axios'
import InputForm from '../components/InputForm'
import ReportDisplay from '../components/ReportDisplay'
import { AlertCircle } from 'lucide-react'

const AGENT_STEPS = [
  { label: 'The Cartographer', sub: 'Analysing geography & terrain…' },
  { label: 'The Sociologist',  sub: 'Decoding driver intent & budget…' },
  { label: 'The Meteorologist', sub: 'Evaluating climate & thermal range…' },
  { label: 'The Mechanic',     sub: 'Calculating vehicle load & torque…' },
  { label: 'The Inspector',    sub: 'Assessing road quality & geometry…' },
  { label: 'The Engineer',     sub: 'Synthesising tyre DNA recommendations…' },
]

export default function RecommendationPage() {
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(-1)
  const [report, setReport] = useState(null)
  const [error, setError] = useState(null)

  const handleSubmit = async (formData) => {
    setError(null)
    setReport(null)
    setLoading(true)
    setStep(0)

    // Simulate visual step progress while API runs
    let s = 0
    const ticker = setInterval(() => {
      s = Math.min(s + 1, AGENT_STEPS.length - 1)
      setStep(s)
    }, 4000)

    try {
      const res = await axios.post('/api/recommend', formData, { timeout: 180_000 })
      setReport(res.data)
    } catch (err) {
      setError(err.response?.data?.detail ?? err.message ?? 'Unknown error')
    } finally {
      clearInterval(ticker)
      setLoading(false)
      setStep(-1)
    }
  }

  return (
    <div className="h-full flex overflow-hidden">
      {/* ── Left panel: Input ── */}
      <div className="w-[420px] flex-shrink-0 border-r border-navy-700 flex flex-col">
        <div className="px-5 py-4 border-b border-navy-700 flex-shrink-0">
          <h1 className="font-semibold text-white">New Recommendation</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Fill in the customer &amp; vehicle details to run the 6-agent analysis.
          </p>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <InputForm onSubmit={handleSubmit} loading={loading} />
        </div>
      </div>

      {/* ── Right panel: Output ── */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Loading state */}
        {loading && (
          <div className="flex flex-col items-center justify-center h-full gap-6">
            <div className="text-center mb-2">
              <h2 className="text-lg font-semibold text-white mb-1">
                Council of Specialists in Session
              </h2>
              <p className="text-sm text-slate-400">
                6 expert agents are analysing your request…
              </p>
            </div>
            <div className="w-full max-w-sm space-y-2">
              {AGENT_STEPS.map((s, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                    i === step
                      ? 'border-electric bg-electric/10'
                      : i < step
                      ? 'border-bull/40 bg-bull/5 opacity-60'
                      : 'border-navy-700 opacity-30'
                  }`}
                >
                  <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                    i < step ? 'bg-bull' : i === step ? 'bg-electric animate-pulse' : 'bg-navy-600'
                  }`} />
                  <div>
                    <div className="text-sm font-medium text-white">{s.label}</div>
                    {i === step && (
                      <div className="text-xs text-slate-400">{s.sub}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="card border-bear max-w-lg mx-auto mt-12">
            <div className="flex items-center gap-2 text-bear mb-2">
              <AlertCircle size={18} />
              <span className="font-semibold">Analysis Failed</span>
            </div>
            <p className="text-sm text-slate-300 font-mono">{error}</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && !report && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-4 opacity-50">
            <div className="text-6xl">🔬</div>
            <div>
              <p className="text-white font-medium">No report yet</p>
              <p className="text-slate-400 text-sm mt-1">
                Fill in the form and click "Generate Recommendation"
              </p>
            </div>
          </div>
        )}

        {/* Report */}
        {!loading && !error && report && (
          <ReportDisplay report={report} />
        )}
      </div>
    </div>
  )
}
