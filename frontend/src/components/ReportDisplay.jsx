import VectorMatrix from './VectorMatrix'
import TireCard from './TireCard'
import { AlertTriangle, CheckCircle, Info } from 'lucide-react'

function SuitabilityGauge({ score }) {
  const pct = Math.round(score * 100)
  const color =
    score >= 0.7 ? '#EF4444' : score >= 0.4 ? '#F59E0B' : '#10B981'
  const label =
    score >= 0.7 ? 'Extreme Demands' : score >= 0.4 ? 'Moderate Demands' : 'Low Demands'

  return (
    <div className="card flex items-center gap-6">
      {/* Circular gauge */}
      <div className="relative flex-shrink-0" style={{ width: 88, height: 88 }}>
        <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#1E2754" strokeWidth="3.5" />
          <circle
            cx="18" cy="18" r="15.9" fill="none"
            stroke={color} strokeWidth="3.5"
            strokeDasharray={`${pct} 100`}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-xl font-bold" style={{ color }}>
            {score.toFixed(2)}
          </span>
        </div>
      </div>
      <div>
        <div className="text-xs text-slate-400 uppercase tracking-wide mb-1">
          Suitability Score
        </div>
        <div className="text-lg font-semibold" style={{ color }}>{label}</div>
        <p className="text-xs text-slate-400 mt-1">
          Combined environmental &amp; vehicle demand index (0 = low, 1 = extreme)
        </p>
      </div>
    </div>
  )
}

export default function ReportDisplay({ report }) {
  if (!report) return null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card bg-gradient-to-r from-navy-800 to-navy-700">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white mb-1">
              Master Tire Recommendation Report
            </h2>
            <p className="text-xs text-slate-400">
              Case ID: <span className="font-mono">{report.id}</span> &nbsp;·&nbsp;
              {new Date(report.timestamp).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Summary pills */}
        <div className="flex flex-wrap gap-2 mt-4">
          {Object.entries(report.request_summary).map(([k, v]) => (
            <span key={k} className="text-xs bg-navy-900 px-3 py-1 rounded-full text-slate-300">
              <span className="text-slate-500">{k}: </span>{v}
            </span>
          ))}
        </div>
      </div>

      {/* Suitability gauge */}
      <SuitabilityGauge score={report.suitability_score} />

      {/* Executive Summary */}
      <div className="card border-l-4 border-electric">
        <div className="flex items-center gap-2 mb-2 text-electric">
          <Info size={16} />
          <span className="text-sm font-semibold uppercase tracking-wide">Executive Summary</span>
        </div>
        <p className="text-sm text-slate-200 leading-relaxed">{report.executive_summary}</p>
      </div>

      {/* Combined Analysis Matrix */}
      <section>
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide mb-3">
          Combined Analysis Matrix
        </h3>
        <VectorMatrix agentOutputs={report.agent_outputs} />
      </section>

      {/* Priority Characteristics */}
      <div className="card">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide mb-3">
          Priority Tyre Characteristics
        </h3>
        <ol className="space-y-2">
          {report.priority_characteristics.map((item, i) => (
            <li key={i} className="flex gap-3 text-sm text-slate-200">
              <span className="font-mono text-electric font-bold min-w-[1.5rem]">{i + 1}.</span>
              {item}
            </li>
          ))}
        </ol>
      </div>

      {/* Product Recommendations */}
      <section>
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide mb-3">
          Specific Product Recommendations
        </h3>
        <div className="space-y-3">
          {report.recommendations.map((rec, i) => (
            <TireCard key={i} rec={rec} rank={i + 1} />
          ))}
        </div>
      </section>

      {/* Technical Specs */}
      <div className="card">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide mb-3">
          Technical Specifications
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Object.entries(report.technical_specs).map(([k, v]) => (
            <div key={k} className="bg-navy-900 rounded-lg p-3">
              <div className="text-xs text-slate-500 capitalize mb-1">
                {k.replace(/_/g, ' ')}
              </div>
              <div className="font-mono text-sm font-semibold text-white">{v}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Risk Assessment */}
      <div className="card border-l-4 border-bear">
        <div className="flex items-center gap-2 mb-2 text-bear">
          <AlertTriangle size={16} />
          <span className="text-sm font-semibold uppercase tracking-wide">
            Risk Assessment &amp; Validation
          </span>
        </div>
        <p className="text-sm text-slate-200 leading-relaxed">{report.risk_assessment}</p>
      </div>
    </div>
  )
}
