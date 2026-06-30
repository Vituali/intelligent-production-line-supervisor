import { useFactoryStore } from '../../store/factory-store'
import { Card } from '../ui/Card'
import { BarChart3 } from 'lucide-react'

export function ProductionLossCard() {
  const stations = useFactoryStore(s => s.simulation.stations)

  const totalElapsedSum = stations.reduce((s, st) => s + Math.max(st.elapsed, 1), 0)
  const runningSum = stations.reduce((s, st) => s + Math.max(st.elapsed - st.totalDowntime, 0), 0)
  const faultSum = stations.reduce((s, st) => s + st.totalDowntime, 0)

  const runningPct = (runningSum / totalElapsedSum) * 100
  const faultPct = (faultSum / totalElapsedSum) * 100
  const otherPct = Math.max(0, 100 - runningPct - faultPct)

  const sections = [
    { label: 'Operando', pct: runningPct, color: 'bg-emerald-500' },
    { label: 'Falha', pct: faultPct, color: 'bg-red-500' },
    { label: 'Parado/Ocioso', pct: otherPct, color: 'bg-zinc-600' },
  ]

  return (
    <Card title="Distribuição de Tempo" icon={<BarChart3 size={14} />}>
      <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
        {sections.map(s => (
          s.pct >= 1 ? (
            <div
              key={s.label}
              className={`inline-block h-full first:rounded-l-full last:rounded-r-full transition-all duration-500 ${s.color}`}
              style={{ width: `${s.pct}%` }}
            />
          ) : null
        ))}
      </div>

      <div className="space-y-1.5">
        {sections.map(s => (
          <div key={s.label} className="flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${s.color}`} />
              <span className="text-zinc-500">{s.label}</span>
            </div>
            <span className="font-mono text-zinc-400 tabular-nums">
              {s.pct >= 0.1 ? `${s.pct.toFixed(1)}%` : '0%'}
            </span>
          </div>
        ))}
      </div>
    </Card>
  )
}
