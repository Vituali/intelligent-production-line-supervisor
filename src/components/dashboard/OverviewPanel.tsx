import { useFactoryStore } from '../../store/factory-store'
import { useMetricsStore } from '../../store/metrics-store'
import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'
import { STATIONS } from '../../lib/constants'
import { Factory, Activity, Timer, Package as PackageIcon } from 'lucide-react'

function getWip(station: { buffer: unknown[]; currentProduct: unknown | null }): number {
  return station.buffer.length + (station.currentProduct ? 1 : 0)
}

export function OverviewPanel() {
  const simulation = useFactoryStore(s => s.simulation)
  const metrics = useMetricsStore(s => s.current)

  const runningCount = simulation.stations.filter(s => s.status === 'running').length
  const faultCount = simulation.stations.filter(s => s.status === 'fault').length

  const wipByStation = simulation.stations.map(getWip)
  const maxWip = Math.max(...wipByStation)
  const bottleneckIndex = wipByStation.indexOf(maxWip)

  return (
    <Card className="col-span-full" icon={<Factory size={14} />} title="Visão Geral">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10">
              <Factory size={20} className="text-emerald-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Linha de Produção</h2>
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Timer size={10} />
                {formatTime(simulation.elapsed)}
              </p>
            </div>
            <Badge status={simulation.running ? 'running' : 'stopped'} />
            {simulation.config.workOrderActive && (
              <div className="ml-2 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1 text-xs">
                <span className="text-[10px] uppercase tracking-wider text-zinc-500">Meta:</span>
                <span className="font-mono font-bold text-emerald-400">{metrics.totalProduced}</span>
                <span className="text-zinc-600">/</span>
                <span className="font-mono text-zinc-300">{simulation.config.workOrderTarget}</span>
                <span className="text-[10px] text-zinc-500">({Math.min(100, Math.round((metrics.totalProduced / simulation.config.workOrderTarget) * 100))}% concluded)</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-8 text-sm">
            <div className="text-center">
              <div className="font-mono text-2xl font-bold text-white tabular-nums">{metrics.totalProduced}</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500">
                <PackageIcon size={10} />
                Produzidos
              </div>
            </div>
            <div className="text-center">
              <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">{metrics.oee}%</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500">
                <svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33" /><path d="M4.6 15a1.65 1.65 0 0 1-.33 1.82l-.06.06a2 2 0 0 0 2.83 2.83l.06-.06a1.65 1.65 0 0 1 1.82-.33" /><path d="M12 2v2" /><path d="M5 5l1.41 1.41" /><path d="M19 5l-1.41 1.41" /><path d="M12 9v3" /></svg>
                OEE
              </div>
            </div>
            <div className="text-center">
              <div className="font-mono text-2xl font-bold text-zinc-300 tabular-nums">{metrics.throughput}</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500">
                <svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" /></svg>
                un/min
              </div>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1.5 font-mono text-2xl font-bold tabular-nums">
                <span className={faultCount > 0 ? 'text-red-400' : 'text-emerald-400'}>{faultCount}</span>
                <span className="text-zinc-600">/</span>
                <span className="text-white">{runningCount}</span>
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500">
                <Activity size={10} />
                Falhas/Ativas
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--color-border)] pt-3">
          <div className="mb-2 flex items-center gap-2 text-[10px] uppercase tracking-wider text-zinc-600">
            <svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg>
            Unidades em cada etapa (WIP)
          </div>
          <div className="flex gap-2">
            {STATIONS.map((config, i) => {
              const wip = wipByStation[i]
              const isBottleneck = i === bottleneckIndex && maxWip > 0 && wip > 0
              const barPct = maxWip > 0 ? (wip / maxWip) * 100 : 0
              const stationColors: Record<string, string> = {
                mixing: 'bg-indigo-500', molding: 'bg-violet-500', oven: 'bg-red-500',
                cooling: 'bg-cyan-500', packaging: 'bg-amber-500', palletizing: 'bg-emerald-500',
              }
              const color = stationColors[config.type] || 'bg-zinc-500'

              return (
                <div key={config.type} className="flex flex-1 flex-col items-center gap-1">
                  <div className={`font-mono text-xs font-bold tabular-nums ${isBottleneck ? 'text-red-400' : 'text-zinc-300'}`}>
                    {wip}
                    {isBottleneck && <span className="ml-1 text-[9px] text-red-400">⬆</span>}
                  </div>
                  <div className="h-12 w-full rounded-full bg-zinc-900">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${color}`}
                      style={{ width: `${Math.max(barPct, wip > 0 ? 8 : 0)}%` }}
                    />
                  </div>
                  <span className={`font-mono text-[9px] ${isBottleneck ? 'text-red-400' : 'text-zinc-600'}`}>
                    {config.type === 'mixing' ? 'Mist' : config.type === 'molding' ? 'Model' : config.type === 'oven' ? 'Forno' : config.type === 'cooling' ? 'Resf' : config.type === 'packaging' ? 'Emb' : 'Palet'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </Card>
  )
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}
