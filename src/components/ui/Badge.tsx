import type { StationStatus } from '../../types'
import { Circle, CircleDot } from 'lucide-react'

const statusConfig: Record<StationStatus, { label: string; className: string }> = {
  running: { label: 'Operando', className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  stopped: { label: 'Parado', className: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20' },
  fault: { label: 'Falha', className: 'bg-red-500/10 text-red-400 border-red-500/20' },
  warning: { label: 'Alerta', className: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  idle: { label: 'Ocioso', className: 'bg-sky-500/10 text-sky-400 border-sky-500/20' },
  maintenance: { label: 'Manutenção', className: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
}

interface BadgeProps {
  status: StationStatus
}

export function Badge({ status }: BadgeProps) {
  const config = statusConfig[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${config.className}`}>
      {status === 'running' ? (
        <CircleDot size={10} className="text-emerald-400 animate-pulse" />
      ) : status === 'fault' ? (
        <CircleDot size={10} className="text-red-400 animate-pulse" />
      ) : status === 'maintenance' ? (
        <CircleDot size={10} className="text-blue-400 animate-pulse" />
      ) : (
        <Circle size={10} />
      )}
      {config.label}
    </span>
  )
}
