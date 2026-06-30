import { useAlertStore } from '../../store/alert-store'
import { Card } from '../ui/Card'
import { AlertTriangle, AlertCircle, CheckCircle2, Bell } from 'lucide-react'

const severityStyles = {
  critical: 'border-l-red-500 bg-red-500/[0.02]',
  warning: 'border-l-amber-500 bg-amber-500/[0.02]',
  info: 'border-l-emerald-500 bg-emerald-500/[0.02]',
}

const severityIcons: Record<string, React.ReactNode> = {
  critical: <AlertTriangle size={12} className="text-red-400" />,
  warning: <AlertCircle size={12} className="text-amber-400" />,
  info: <CheckCircle2 size={12} className="text-emerald-400" />,
}

export function AlertsFeed() {
  const alerts = useAlertStore(s => s.alerts)
  const acknowledge = useAlertStore(s => s.acknowledge)

  return (
    <Card title="Alertas" icon={<Bell size={14} />}>
      <div className="space-y-1 max-h-44 overflow-y-auto">
        {alerts.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-8 text-zinc-600">
            <CheckCircle2 size={20} className="text-zinc-700" />
            <p className="font-mono text-xs">Nenhum alerta ativo</p>
          </div>
        )}
        {alerts.map(alert => (
          <div
            key={alert.id}
            className={`flex cursor-pointer items-start gap-2.5 border-l-2 px-3 py-2.5 transition-colors duration-150 hover:bg-zinc-800/30 ${severityStyles[alert.severity]} ${alert.acknowledged ? 'opacity-40' : ''}`}
            onClick={() => acknowledge(alert.id)}
            role="button"
            tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && acknowledge(alert.id)}
          >
            <span className="mt-0.5 shrink-0">
              {severityIcons[alert.severity]}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-zinc-300">{alert.station}</span>
                <span className="font-mono text-[10px] text-zinc-600">
                  {formatTime(alert.timestamp)}
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-zinc-500">
                {alert.message}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`
}
