import { create } from 'zustand'
import type { Alert, StationType } from '../types'

interface AlertStore {
  alerts: Alert[]
  addAlert: (station: StationType, message: string, severity: Alert['severity']) => void
  acknowledge: (id: string) => void
  acknowledgeAll: (severity?: Alert['severity']) => void
  clearAll: () => void
}

let alertId = 0

export const useAlertStore = create<AlertStore>((set) => ({
  alerts: [],

  addAlert: (station: StationType, message: string, severity: Alert['severity']) => {
    const alert: Alert = {
      id: `alert-${++alertId}`,
      station,
      message,
      severity,
      timestamp: Date.now(),
      acknowledged: false,
    }
    set(state => ({ alerts: [alert, ...state.alerts].slice(0, 100) }))
  },

  acknowledge: (id: string) => set(state => ({
    alerts: state.alerts.map(a => a.id === id ? { ...a, acknowledged: true } : a),
  })),

  acknowledgeAll: (severity?: Alert['severity']) => set(state => ({
    alerts: state.alerts.map(a =>
      (severity ? a.severity === severity : true) ? { ...a, acknowledged: true } : a
    ),
  })),

  clearAll: () => {
    alertId = 0
    set({ alerts: [] })
  },
}))
