const TIER_STYLE = {
  optimal:     { border: 'border-electric',   badge: 'bg-electric/20 text-electric',   label: 'Tier 1 — Optimal Match' },
  alternative: { border: 'border-amber',      badge: 'bg-amber/20 text-amber',         label: 'Tier 2 — Alternative' },
  budget:      { border: 'border-slate-500',  badge: 'bg-slate-700 text-slate-300',    label: 'Tier 3 — Budget' },
}

export default function TireCard({ rec, rank }) {
  const style = TIER_STYLE[rec.price_tier] ?? TIER_STYLE.budget

  return (
    <div className={`card border ${style.border} relative`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <span className={`badge ${style.badge} mb-1`}>{style.label}</span>
          <h3 className="text-base font-semibold text-white">{rec.brand_model}</h3>
        </div>
        <span className="font-mono text-3xl font-bold text-navy-700 select-none">
          {rank}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-3">
        <Spec label="Load Index" value={rec.load_index} />
        <Spec label="Speed Rating" value={rec.speed_rating} />
        <Spec label="UTQG" value={rec.utqg} />
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">{rec.performance_summary}</p>
    </div>
  )
}

function Spec({ label, value }) {
  return (
    <div className="bg-navy-900 rounded-lg p-2 text-center">
      <div className="text-xs text-slate-500 mb-0.5">{label}</div>
      <div className="font-mono text-sm font-semibold text-white">{value}</div>
    </div>
  )
}
