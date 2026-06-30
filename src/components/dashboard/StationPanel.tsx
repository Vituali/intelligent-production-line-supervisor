import { useFactoryStore } from '../../store/factory-store'
import { Badge } from '../ui/Badge'
import { ProgressBar } from '../ui/ProgressBar'
import { Card } from '../ui/Card'
import { STATIONS } from '../../lib/constants'
import type { ReactNode } from 'react'
import {
  FlaskConical, Wrench, Flame, Snowflake, Package, Bot,
  Thermometer, Layers, Lock, Gauge,
} from 'lucide-react'

const stationIcons: Record<string, ReactNode> = {
  mixing: <FlaskConical size={16} />,
  molding: <Wrench size={16} />,
  oven: <Flame size={16} />,
  cooling: <Snowflake size={16} />,
  packaging: <Package size={16} />,
  palletizing: <Bot size={16} />,
}

const stationBgColors: Record<string, string> = {
  mixing: 'bg-indigo-500/10 text-indigo-400',
  molding: 'bg-violet-500/10 text-violet-400',
  oven: 'bg-red-500/10 text-red-400',
  cooling: 'bg-cyan-500/10 text-cyan-400',
  packaging: 'bg-amber-500/10 text-amber-400',
  palletizing: 'bg-emerald-500/10 text-emerald-400',
}

function getWip(station: { buffer: unknown[]; currentProduct: unknown | null }): number {
  return station.buffer.length + (station.currentProduct ? 1 : 0)
}

export function StationPanel() {
  const stations = useFactoryStore(s => s.simulation.stations)
  const selectedStation = useFactoryStore(s => s.selectedStation)
  const selectStation = useFactoryStore(s => s.selectStation)

  const wips = stations.map(getWip)
  const maxWip = Math.max(...wips)
  const bottleneckIdx = wips.indexOf(maxWip)

  return (
    <Card title="Estações da Linha" icon={<FactoryIcon size={14} />}>
      <div className="grid grid-cols-3 gap-3">
        {stations.map((station, i) => {
          const config = STATIONS[i]
          const isSelected = selectedStation === i
          const hasOverride = station.cycleTimeOverride !== null
          const wip = wips[i]
          const isBottleneck = i === bottleneckIdx && maxWip > 0 && wip > 0

          const borderColor = isBottleneck
            ? 'border-red-500/40'
            : station.blocked
              ? 'border-amber-500/30'
              : station.status === 'fault'
                ? 'border-red-500/30'
                : isSelected
                  ? 'border-zinc-500'
                  : station.status === 'running'
                    ? 'border-emerald-500/20'
                    : 'border-zinc-700'

          return (
            <div
              key={config.type}
              onClick={() => selectStation(i)}
              className={`cursor-pointer rounded-xl border ${borderColor} bg-[var(--color-elevated)] p-3.5 transition-all duration-150 hover:border-[var(--color-border-hover)] active:scale-[0.99] ${isBottleneck ? 'ring-1 ring-red-500/20' : ''}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${stationBgColors[config.type] || 'bg-zinc-800 text-zinc-400'}`}>
                    {stationIcons[config.type]}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-medium text-white">
                      {config.label}
                      {isBottleneck && (
                        <span className="flex items-center gap-0.5 rounded bg-red-500/10 px-1 font-mono text-[9px] text-red-400">
                          <Gauge size={8} />
                          GARGALO
                        </span>
                      )}
                      {hasOverride && !isBottleneck && (
                        <span className="rounded bg-emerald-500/10 px-1 font-mono text-[9px] text-emerald-400">AJUSTADO</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[10px] text-zinc-600">
                      <span>ciclo {(station.cycleTimeOverride ?? station.config.cycleTime) / 1000}s</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {station.elapsed - station.lastMaintenanceAt > station.maintenanceInterval && (
                    <span className="flex items-center gap-1 rounded border border-orange-500/20 bg-orange-500/10 px-1.5 py-0.5 font-mono text-[8px] text-orange-400">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange-500" />
                      MANU
                    </span>
                  )}
                  <Badge status={station.status} />
                </div>
              </div>

              <ProgressBar
                value={station.cycleProgress}
                max={station.cycleTimeOverride ?? station.config.cycleTime}
                color={station.status === 'fault' ? 'bg-red-500' : station.status === 'maintenance' ? 'bg-blue-500' : station.blocked ? 'bg-amber-500' : station.status === 'running' ? 'bg-emerald-500' : 'bg-zinc-600'}
                className="mb-2.5"
              />

              <div className="flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-zinc-500 tabular-nums">
                    {station.productsProcessed} un
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {wip > 0 && (
                    <span className={`flex items-center gap-1 font-mono tabular-nums ${isBottleneck ? 'font-bold text-red-400' : 'text-zinc-500'}`}>
                      <Layers size={10} />
                      WIP {wip}
                    </span>
                  )}
                  <span className="flex items-center gap-1 font-mono text-zinc-500 tabular-nums">
                    <Thermometer size={10} />
                    {station.temperature}°C
                  </span>
                </div>
              </div>

              {station.blocked && (
                <div className="mt-2 flex animate-slide-up items-start gap-1.5 rounded-lg bg-amber-500/5 px-2.5 py-1.5">
                  <Lock size={11} className="mt-0.5 shrink-0 text-amber-400" />
                  <span className="font-mono text-[10px] leading-relaxed text-amber-300">
                    {station.blockedReason}
                  </span>
                </div>
              )}

              {station.status === 'fault' && station.faultMessage && (
                <div className="mt-2 flex animate-slide-up items-start gap-1.5 rounded-lg bg-red-500/5 px-2.5 py-1.5">
                  <svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-red-400"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                  <span className="font-mono text-[10px] leading-relaxed text-red-300">
                    {station.faultMessage}
                  </span>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function FactoryIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
      <path d="M17 18h1" /><path d="M12 18h1" /><path d="M7 18h1" />
    </svg>
  )
}
