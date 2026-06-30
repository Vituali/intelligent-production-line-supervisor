import { useFactoryStore } from '../../store/factory-store'
import { STATIONS } from '../../lib/constants'
import { AlertTriangle, Gauge } from 'lucide-react'
import type { ReactNode } from 'react'

const stationIcons: Record<string, ReactNode> = {
  mixing: <span className="text-[10px] font-bold text-indigo-400">M</span>,
  molding: <span className="text-[10px] font-bold text-violet-400">D</span>,
  oven: <span className="text-[10px] font-bold text-red-400">F</span>,
  cooling: <span className="text-[10px] font-bold text-cyan-400">C</span>,
  packaging: <span className="text-[10px] font-bold text-amber-400">E</span>,
  palletizing: <span className="text-[10px] font-bold text-emerald-400">P</span>,
}

export function WearOverview() {
  const stations = useFactoryStore(s => s.simulation.stations)

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-elevated)] p-3">
      <div className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-zinc-600">
        <Gauge size={12} /> Desgaste e Manutenção
      </div>
      <div className="flex gap-2">
        {stations.map((st, i) => {
          const config = STATIONS[i]
          const wear = st.wearLevel
          const isOverdue = st.elapsed - st.lastMaintenanceAt > st.maintenanceInterval
          const barColor = wear >= 80 ? 'bg-red-500' : wear >= 60 ? 'bg-amber-500' : wear >= 30 ? 'bg-emerald-400' : 'bg-emerald-600'

          return (
            <div key={config.type} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-5 w-5 items-center justify-center rounded bg-zinc-800/50">
                {stationIcons[config.type]}
              </div>
              <div className="h-12 w-2 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className={`w-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ height: `${wear}%`, marginTop: `${100 - wear}%` }}
                />
              </div>
              <span className={`font-mono text-[9px] tabular-nums ${wear >= 60 ? 'text-red-400' : 'text-zinc-500'}`}>
                {Math.round(wear)}%
              </span>
              {isOverdue ? (
                <span className="flex items-center gap-0.5 rounded border border-orange-500/30 bg-orange-500/10 px-1 font-mono text-[7px] font-bold uppercase tracking-wider text-orange-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange-500" />
                  MANU
                </span>
              ) : wear >= 80 ? (
                <AlertTriangle size={10} className="text-red-400" />
              ) : (
                <span className="h-[14px]" />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
