export type StationType = 'mixing' | 'molding' | 'oven' | 'cooling' | 'packaging' | 'palletizing'
export type StationStatus = 'running' | 'stopped' | 'fault' | 'warning' | 'idle' | 'maintenance'

export interface StationConfig {
  type: StationType
  label: string
  cycleTime: number
  position: { x: number; y: number }
}

export interface StationState {
  type: StationType
  status: StationStatus
  cycleTime: number
  elapsed: number
  productsProcessed: number
  totalDowntime: number
  temperature?: number
  faultMessage?: string
  bufferLength: number
  blocked: boolean
  blockedReason: string
  energyConsumption: number
  goodParts: number
  rejectedParts: number
  wearLevel: number
  lastMaintenanceAt: number
  maintenanceInterval: number
}

export interface ProductionMetrics {
  oee: number
  availability: number
  performance: number
  quality: number
  throughput: number
  taktTime: number
  totalProduced: number
  totalDefects: number
}

export interface Alert {
  id: string
  station: StationType
  message: string
  severity: 'info' | 'warning' | 'critical'
  timestamp: number
  acknowledged: boolean
}
