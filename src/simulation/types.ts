import type { StationStatus, StationConfig, StationType } from '../types'

export interface ProductHistoryEntry {
  station: StationType
  timestamp: number
  qualityPassed: boolean
  tempAtProcess: number
}

export interface SimProduct {
  id: string
  state: 'waiting' | 'processing'
  createdAt: number
  history: ProductHistoryEntry[]
}

export interface MaintenanceRule {
  type: 'wear' | 'temp' | 'time'
  enabled: boolean
  limit: number
}

export interface SimulationStation {
  config: StationConfig
  status: StationStatus
  elapsed: number
  productsProcessed: number
  totalDowntime: number
  cycleProgress: number
  temperature: number
  ovenWarmingUp: boolean
  faultTimer: number
  faultMessage: string
  currentProduct: SimProduct | null
  buffer: SimProduct[]
  maxBufferSize: number
  cycleTimeOverride: number | null
  blocked: boolean
  blockedReason: string

  energyConsumption: number
  currentPowerKw: number
  goodParts: number
  rejectedParts: number
  wearLevel: number
  lastMaintenanceAt: number
  maintenanceInterval: number
  useGlobalMaintenance: boolean
  maintenancePolicy: 'AUTO' | 'SCHEDULED' | 'MANUAL'
  maintenanceMode: 'ANY' | 'ALL'
  maintenanceRules: MaintenanceRule[]
  scheduledInterval: number
  maintenanceTimer: number
  activeMaintenanceType: 'light' | 'heavy' | null;
  lastMaintenanceType: 'light' | 'heavy' | null;

  // Métricas de Confiabilidade (TCC)
  failureCount: number
  totalRepairTime: number
  mtbf: number
  mttr: number

  // Métricas de Custo Real
  preventiveMaintCount: number
  correctiveMaintCount: number
  energyCost: number
  maintenanceCost: number
  scrapCost: number
  downtimeCost: number
  totalCost: number
}

export interface SimulationConfig {
  baseFaultChance: number
  baseDefectChance: number
  wearMultiplier: number
  autoMaintenance: boolean
  autoMaintenanceWear: boolean
  autoMaintenanceTime: boolean
  autoMaintenanceThreshold: number
  simulationMode: 'normal' | 'stress'
  
  // Ordem de Produção
  workOrderActive: boolean
  workOrderTarget: number
}

export interface SimulationState {
  stations: SimulationStation[]
  running: boolean
  speed: number
  tick: number
  elapsed: number
  productGenTimer: number
  nextProductId: number
  config: SimulationConfig
  
  // Rastreabilidade Geral / Scrap
  totalScrapCount: number
  completedProductsHistory: SimProduct[]
}
