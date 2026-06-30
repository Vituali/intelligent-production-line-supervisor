import { useMetricsStore } from '../../store/metrics-store'
import { Card } from '../ui/Card'
import { BarChart3, Gauge, TrendingUp, CheckCircle2, Clock, Bug } from 'lucide-react'

const metrics = [
  { key: 'availability', label: 'Disponibilidade', suffix: '%', color: 'text-cyan-400', icon: <Gauge size={14} /> },
  { key: 'performance', label: 'Performance', suffix: '%', color: 'text-violet-400', icon: <TrendingUp size={14} /> },
  { key: 'quality', label: 'Qualidade', suffix: '%', color: 'text-emerald-400', icon: <CheckCircle2 size={14} /> },
  { key: 'throughput', label: 'Throughput', suffix: ' un/min', color: 'text-amber-400', icon: <BarChart3 size={14} /> },
  { key: 'taktTime', label: 'Takt Time', suffix: ' s', color: 'text-rose-400', icon: <Clock size={14} /> },
  { key: 'totalDefects', label: 'Defeitos', suffix: '', color: 'text-red-400', icon: <Bug size={14} /> },
] as const

export function MetricsGrid() {
  const current = useMetricsStore(s => s.current)

  return (
    <Card title="Métricas" icon={<BarChart3 size={14} />}>
      <div className="grid grid-cols-3 gap-2">
        {metrics.map(m => (
          <div key={m.key} className="group rounded-lg bg-zinc-800/30 p-2.5 transition-colors hover:bg-zinc-800/50">
            <div className={`font-mono text-lg font-bold tabular-nums ${m.color}`}>
              {current[m.key as keyof typeof current]}
              {m.suffix}
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500 transition-colors group-hover:text-zinc-400">
              {m.icon}
              {m.label}
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
