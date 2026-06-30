import { useAlertStore } from '../../store/alert-store'
import { X, Bell } from 'lucide-react'

export function AlarmBanner() {
  const alerts = useAlertStore(s => s.alerts)
  const acknowledgeAll = useAlertStore(s => s.acknowledgeAll)

  const criticalAlerts = alerts.filter(a => a.severity === 'critical' && !a.acknowledged)

  if (criticalAlerts.length === 0) return null

  return (
    <div className="fixed inset-x-0 top-0 z-[60] animate-slide-down">
      <div className="relative overflow-hidden bg-red-600/90 backdrop-blur-xl">
        <div className="animate-alarm-pulse absolute inset-0 bg-red-500/20" />

        <div className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-2.5">
          <div className="flex items-center gap-3">
            <span className="flex h-6 w-6 items-center justify-center">
              <Bell size={16} className="animate-alarm-ring text-white" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-white">
                  Alerta Crítico
                </span>
                <span className="rounded bg-white/15 px-1.5 font-mono text-[10px] text-white/80">
                  {criticalAlerts.length}
                </span>
              </div>
              <div className="font-mono text-[11px] text-red-100">
                {criticalAlerts[0].station} — {criticalAlerts[0].message}
                {criticalAlerts.length > 1 && (
                  <span className="ml-1 text-red-200">
                    (+{criticalAlerts.length - 1} mais)
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={() => acknowledgeAll('critical')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-white/20 active:scale-[0.97]"
          >
            <X size={12} />
            Ack All
          </button>
        </div>
      </div>
    </div>
  )
}
