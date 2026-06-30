import type { ProductionMetrics, StationState } from '../types'

export function calculateMetrics(stations: StationState[]): ProductionMetrics {
  const lastStation = stations[stations.length - 1]
  const totalProduced = lastStation?.goodParts ?? 0

  const totalRejected = stations.reduce((s, st) => s + st.rejectedParts, 0)
  const totalDefects = totalRejected

  const maxElapsed = Math.max(...stations.map(s => s.elapsed), 1)

  const availability = stations.reduce((acc, s) => {
    return acc + Math.max(0, 1 - s.totalDowntime / (s.elapsed || 1))
  }, 0) / (stations.length || 1)

  const performance = stations.reduce((acc, s) => {
    return acc + (s.cycleTime > 0 ? Math.min(1, (s.productsProcessed * s.cycleTime) / (s.elapsed || 1)) : 0)
  }, 0) / (stations.length || 1)

  // Quality (ISO 22400 — First Pass Yield):
  // peças boas na saída / (peças boas + total de peças rejeitadas em qualquer estação)
  const quality = (totalProduced + totalRejected) > 0
    ? totalProduced / (totalProduced + totalRejected)
    : 1
  const oee = availability * performance * quality
  const throughput = totalProduced / (maxElapsed / 1000) * 60

  return {
    oee: Math.round(oee * 10000) / 100,
    availability: Math.round(availability * 10000) / 100,
    performance: Math.round(performance * 10000) / 100,
    quality: Math.round(quality * 10000) / 100,
    throughput: Math.round(throughput * 100) / 100,
    taktTime: throughput > 0 ? Math.round(60 / throughput * 100) / 100 : 0,
    totalProduced,
    totalDefects,
  }
}
