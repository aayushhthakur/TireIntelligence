import ScoreBar from './ScoreBar'

const AGENT_META = {
  'The Cartographer (Geography)': { label: 'Geographic Factors (G-Scores)', icon: '🗺️' },
  'The Sociologist (Population)': { label: 'Behavioral Factors (P-Scores)', icon: '👤' },
  'The Meteorologist (Climate)':  { label: 'Climate Factors (C-Scores)',    icon: '🌤️' },
  'The Mechanic (Vehicle)':       { label: 'Vehicle Dynamics (V-Scores)',   icon: '⚙️' },
  'The Inspector (Infrastructure)':{ label: 'Infrastructure (I-Scores)',    icon: '🛣️' },
  'The Engineer (Tyre DNA)':      { label: 'Tyre DNA (T-Scores)',           icon: '🔬' },
}

export default function VectorMatrix({ agentOutputs }) {
  return (
    <div className="space-y-5">
      {agentOutputs.map((agent) => {
        const meta = AGENT_META[agent.agent_name] ?? {
          label: agent.agent_name,
          icon: '📊',
        }
        return (
          <div key={agent.agent_name} className="card">
            <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
              <span>{meta.icon}</span>
              {meta.label}
            </h3>
            <p className="text-xs text-slate-400 mb-4 italic">{agent.summary}</p>
            {agent.scores.map((s) => (
              <ScoreBar
                key={s.name}
                name={s.name}
                score={s.score}
                reasoning={s.reasoning}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}
