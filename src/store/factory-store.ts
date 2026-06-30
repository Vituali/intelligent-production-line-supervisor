import { create } from 'zustand'
import { createInitialState, tickSimulation, updateStationCycleTime, doMaintenance } from '../simulation/engine'
import type { SimulationState, SimulationConfig } from '../simulation/types'
import type { StationType } from '../types'
import { useStationHistoryStore } from './station-history-store'
import { useAlertStore } from './alert-store'

interface FactoryStore {
  simulation: SimulationState
  selectedStation: number | null
  start: () => void
  stop: () => void
  toggle: () => void
  setSpeed: (speed: number) => void
  reset: () => void
  tick: (deltaMs: number) => void
  triggerFault: (stationIndex: number) => void
  clearFault: (stationIndex: number) => void
  stopStation: (stationIndex: number) => void
  resumeStation: (stationIndex: number) => void
  setStationCycleTime: (index: number, time: number | null) => void
  setStationUseGlobalMaintenance: (index: number, useGlobal: boolean) => void
  setStationMaintenancePolicy: (index: number, policy: 'AUTO' | 'SCHEDULED' | 'MANUAL') => void
  setStationMaintenanceMode: (index: number, mode: 'ANY' | 'ALL') => void
  updateStationMaintenanceRule: (index: number, type: 'wear' | 'temp' | 'time', enabled: boolean, limit: number) => void
  setStationScheduledInterval: (index: number, interval: number) => void
  performMaintenance: (index: number) => void
  performGeneralMaintenance: () => void
  selectStation: (index: number | null) => void
  updateConfig: (config: Partial<SimulationConfig>) => void
  setSimulationMode: (mode: 'normal' | 'stress') => void
}

export const useFactoryStore = create<FactoryStore>((set, get) => ({
  simulation: createInitialState(),
  selectedStation: null,

  start: () => set(state => ({
    simulation: { ...state.simulation, running: true },
  })),

  stop: () => set(state => ({
    simulation: { ...state.simulation, running: false },
  })),

  toggle: () => {
    const { simulation } = get()
    if (simulation.running) {
      get().stop()
    } else {
      get().start()
    }
  },

  setSpeed: (speed: number) => set(state => ({
    simulation: { ...state.simulation, speed },
  })),

  reset: () => {
    useStationHistoryStore.getState().clearAll()
    useAlertStore.getState().clearAll()
    set({ simulation: createInitialState(), selectedStation: null })
  },

  tick: (deltaMs: number) => set(state => ({
    simulation: tickSimulation(state.simulation, deltaMs),
  })),

  triggerFault: (stationIndex: number) => set(state => {
    const stations = [...state.simulation.stations]
    const station = { ...stations[stationIndex] }
    // Captura o estado ANTES de mutar para evitar leitura do valor já alterado
    const wasFault = station.status === 'fault'
    station.status = wasFault ? 'running' : 'fault'
    station.faultMessage = wasFault ? '' : 'Falha induzida pelo operador'
    station.faultTimer = 0
    stations[stationIndex] = station
    return { simulation: { ...state.simulation, stations } }
  }),

  clearFault: (stationIndex: number) => set(state => {
    const stations = [...state.simulation.stations]
    if (stations[stationIndex].status === 'fault') {
      stations[stationIndex] = { ...stations[stationIndex], status: 'running', faultMessage: '' }
    }
    return { simulation: { ...state.simulation, stations } }
  }),

  stopStation: (stationIndex: number) => set(state => {
    const stations = [...state.simulation.stations]
    stations[stationIndex] = { ...stations[stationIndex], status: 'stopped' }
    return { simulation: { ...state.simulation, stations } }
  }),

  resumeStation: (stationIndex: number) => set(state => {
    const stations = [...state.simulation.stations]
    stations[stationIndex] = { ...stations[stationIndex], status: 'running' }
    return { simulation: { ...state.simulation, stations } }
  }),

  setStationCycleTime: (index: number, time: number | null) => set(state => ({
    simulation: {
      ...state.simulation,
      stations: updateStationCycleTime(state.simulation.stations, index, time),
    },
  })),

  setStationUseGlobalMaintenance: (index: number, useGlobal: boolean) => set(state => {
    const stations = [...state.simulation.stations]
    if (stations[index]) {
      stations[index] = { ...stations[index], useGlobalMaintenance: useGlobal }
    }
    return { simulation: { ...state.simulation, stations } }
  }),

  setStationMaintenancePolicy: (index: number, policy: 'AUTO' | 'SCHEDULED' | 'MANUAL') => set(state => {
    const stations = [...state.simulation.stations]
    if (stations[index]) {
      stations[index] = { ...stations[index], maintenancePolicy: policy }
    }
    return { simulation: { ...state.simulation, stations } }
  }),

  setStationMaintenanceMode: (index: number, mode: 'ANY' | 'ALL') => set(state => {
    const stations = [...state.simulation.stations]
    if (stations[index]) {
      stations[index] = { ...stations[index], maintenanceMode: mode }
    }
    return { simulation: { ...state.simulation, stations } }
  }),

  updateStationMaintenanceRule: (index: number, type: 'wear' | 'temp' | 'time', enabled: boolean, limit: number) => set(state => {
    const stations = [...state.simulation.stations]
    if (stations[index]) {
      const rules = stations[index].maintenanceRules.map(r => 
        r.type === type ? { ...r, enabled, limit } : r
      )
      stations[index] = { ...stations[index], maintenanceRules: rules }
    }
    return { simulation: { ...state.simulation, stations } }
  }),

  setStationScheduledInterval: (index: number, interval: number) => set(state => {
    const stations = [...state.simulation.stations]
    if (stations[index]) {
      stations[index] = { ...stations[index], scheduledInterval: interval }
    }
    return { simulation: { ...state.simulation, stations } }
  }),

  performMaintenance: (index: number) => {
    const state = get()
    const station = state.simulation.stations[index]
    if (!station) return
    set({ simulation: { ...state.simulation, stations: doMaintenance(state.simulation.stations, index) } })
    useStationHistoryStore.getState().pushEvent({
      station: station.config.type as StationType,
      timestamp: Date.now(),
      elapsedAt: Math.round(station.elapsed),
      type: 'maintenance',
      message: 'Manutenção preventiva realizada',
    })
  },

  performGeneralMaintenance: () => {
    const state = get()
    let stations = [...state.simulation.stations]
    const pushEvent = useStationHistoryStore.getState().pushEvent
    for (let i = 0; i < stations.length; i++) {
      stations = doMaintenance(stations, i)
      pushEvent({
        station: stations[i].config.type as StationType,
        timestamp: Date.now(),
        elapsedAt: Math.round(stations[i].elapsed),
        type: 'maintenance',
        message: 'Manutenção geral — todas as estações',
      })
    }
    set({ simulation: { ...state.simulation, stations } })
  },

  selectStation: (index: number | null) => set({ selectedStation: index }),

  updateConfig: (config: Partial<SimulationConfig>) => set(state => ({
    simulation: {
      ...state.simulation,
      config: {
        ...state.simulation.config,
        ...config,
      },
    },
  })),

  setSimulationMode: (mode: 'normal' | 'stress') => {
    const PRESETS: Record<'normal' | 'stress', SimulationConfig> = {
      normal: {
        baseFaultChance: 0.0001,
        baseDefectChance: 0.01,
        wearMultiplier: 1.0,
        autoMaintenance: true,
        autoMaintenanceWear: true,
        autoMaintenanceTime: true,
        autoMaintenanceThreshold: 70,
        simulationMode: 'normal',
        workOrderActive: false,
        workOrderTarget: 100
      },
      stress: {
        baseFaultChance: 0.0008,
        baseDefectChance: 0.08,
        wearMultiplier: 3.0,
        autoMaintenance: false,
        autoMaintenanceWear: false,
        autoMaintenanceTime: false,
        autoMaintenanceThreshold: 70,
        simulationMode: 'stress',
        workOrderActive: false,
        workOrderTarget: 100
      },
    }
    useStationHistoryStore.getState().clearAll()
    useAlertStore.getState().clearAll()
    const fresh = createInitialState()
    set({
      simulation: { ...fresh, config: PRESETS[mode] },
      selectedStation: null,
    })
  },
}))
