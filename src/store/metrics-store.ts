import { create } from 'zustand'
import type { ProductionMetrics, StationState } from '../types'
import { calculateMetrics } from '../lib/calculations'
import type { SimulationStation } from '../simulation/types'

interface MetricsStore {
  current: ProductionMetrics
  history: { time: number; oee: number; throughput: number }[]
  update: (stations: SimulationStation[]) => void
  reset: () => void
}

function toStationState(sim: SimulationStation): StationState {
  const cycleTime = sim.cycleTimeOverride ?? sim.config.cycleTime
  return {
    type: sim.config.type,
    status: sim.status,
    cycleTime,
    elapsed: sim.elapsed,
    productsProcessed: sim.productsProcessed,
    totalDowntime: sim.totalDowntime,
    temperature: sim.temperature,
    faultMessage: sim.faultMessage,
    bufferLength: sim.buffer.length,
    blocked: sim.blocked,
    blockedReason: sim.blockedReason,
    energyConsumption: sim.energyConsumption,
    goodParts: sim.goodParts,
    rejectedParts: sim.rejectedParts,
    wearLevel: sim.wearLevel,
    lastMaintenanceAt: sim.lastMaintenanceAt,
    maintenanceInterval: sim.maintenanceInterval,
  }
}

export const useMetricsStore = create<MetricsStore>((set, get) => ({
  current: {
    oee: 0, availability: 0, performance: 0, quality: 1,
    throughput: 0, taktTime: 0, totalProduced: 0, totalDefects: 0,
  },
  history: [],

  update: (stations: SimulationStation[]) => {
    const metrics = calculateMetrics(stations.map(toStationState))
    const { history, current } = get()
    const now = Date.now()

    const shouldAdd = current.totalProduced !== metrics.totalProduced
    const newHistory = shouldAdd
      ? [...history.slice(-59), { time: now, oee: metrics.oee, throughput: metrics.throughput }]
      : history

    set({ current: metrics, history: newHistory })
  },

  reset: () => set({
    current: { oee: 0, availability: 0, performance: 0, quality: 1, throughput: 0, taktTime: 0, totalProduced: 0, totalDefects: 0 },
    history: [],
  }),
}))
