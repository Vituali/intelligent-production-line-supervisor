import { useFactoryStore } from '../../store/factory-store'
import { STATIONS } from '../../lib/constants'
import { Card } from '../ui/Card'
import type { ReactNode } from 'react'
import {
  FlaskConical, Wrench, Flame, Snowflake, Package, Bot,
  BugPlay, Square, Play,
} from 'lucide-react'

const stationIcons: Record<string, ReactNode> = {
  mixing: <FlaskConical size={18} />,
  molding: <Wrench size={18} />,
  oven: <Flame size={18} />,
  cooling: <Snowflake size={18} />,
  packaging: <Package size={18} />,
  palletizing: <Bot size={18} />,
}

const stationBgColors: Record<string, string> = {
  mixing: 'text-indigo-400',
  molding: 'text-violet-400',
  oven: 'text-red-400',
  cooling: 'text-cyan-400',
  packaging: 'text-amber-400',
  palletizing: 'text-emerald-400',
}

export function FaultInjector() {
  const simulation = useFactoryStore(s => s.simulation)
  const triggerFault = useFactoryStore(s => s.triggerFault)
  const clearFault = useFactoryStore(s => s.clearFault)
  const stopStation = useFactoryStore(s => s.stopStation)
  const resumeStation = useFactoryStore(s => s.resumeStation)

  return (
    <Card title="Simular Falhas" icon={<BugPlay size={14} />}>
      <div className="grid grid-cols-6 gap-2">
        {STATIONS.map((config, i) => {
          const station = simulation.stations[i]
          const isFault = station.status === 'fault'
          const isStopped = station.status === 'stopped'

          return (
            <div key={config.type} className="flex flex-col items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-zinc-800/20 p-2.5 transition-colors hover:border-[var(--color-border-hover)]">
              <div className={`${stationBgColors[config.type] || 'text-zinc-400'}`}>
                {stationIcons[config.type]}
              </div>
              <span className="font-mono text-[10px] text-zinc-500">{config.label}</span>

              <button
                onClick={() => isFault ? clearFault(i) : triggerFault(i)}
                className={`inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-all duration-150 active:scale-[0.97] ${
                  isFault
                    ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                    : 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                }`}
              >
                <BugPlay size={10} />
                {isFault ? 'Corrigir' : 'Falha'}
              </button>

              <button
                onClick={() => isStopped ? resumeStation(i) : stopStation(i)}
                className={`inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-all duration-150 active:scale-[0.97] ${
                  isStopped
                    ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                    : 'bg-zinc-700/30 text-zinc-400 hover:bg-zinc-600/30'
                }`}
              >
                {isStopped ? <Play size={10} className="fill-emerald-400" /> : <Square size={10} />}
                {isStopped ? 'Retomar' : 'Parar'}
              </button>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
