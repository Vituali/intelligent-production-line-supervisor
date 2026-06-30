import { useEffect, useRef } from 'react'
import { useFactoryStore } from '../store/factory-store'
import { useMetricsStore } from '../store/metrics-store'

export function useFirebaseSync() {
  const simulation = useFactoryStore(s => s.simulation)
  const metrics = useMetricsStore(s => s.current)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!simulation.running) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY
    const shouldSync = envApiKey && envApiKey !== ''

    if (!shouldSync) return

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [simulation.running, simulation.stations, metrics])
}
