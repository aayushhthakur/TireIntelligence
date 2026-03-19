/**
 * Renders a labeled horizontal score bar (0–1) with colour gradient.
 * score 0.0–0.4 = blue (low demand)
 * score 0.4–0.7 = amber (moderate)
 * score 0.7–1.0 = red (high demand / extreme)
 */
export default function ScoreBar({ name, score, reasoning }) {
  const pct = Math.round(score * 100)

  const color =
    score >= 0.7
      ? '#EF4444'   // bear/red — extreme
      : score >= 0.4
      ? '#F59E0B'   // amber — moderate
      : '#3B82F6'   // electric blue — low

  return (
    <div className="mb-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-slate-300 capitalize">
          {name.replace(/_/g, ' ')}
        </span>
        <span
          className="font-mono text-xs font-semibold"
          style={{ color }}
        >
          {score.toFixed(2)}
        </span>
      </div>
      <div className="score-bar-track">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      {reasoning && (
        <p className="text-xs text-slate-500 mt-1 leading-relaxed">{reasoning}</p>
      )}
    </div>
  )
}
