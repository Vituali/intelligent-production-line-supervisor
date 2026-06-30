import type { ProductionMetrics, StationState } from '../types'
import { calculateMetrics } from '../lib/calculations'

export function computeMetrics(stations: StationState[]): ProductionMetrics {
  return calculateMetrics(stations)
}
