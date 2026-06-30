import { create } from 'zustand'
import type { StationType } from '../types'

export type StationEventType = 'fault_start' | 'fault_end' | 'blocked_start' | 'blocked_end' | 'maintenance' | 'recovery'

export interface StationEvent {
  id: string
  station: StationType
  timestamp: number
  elapsedAt: number
  type: StationEventType
  message: string
}

interface StationHistoryStore {
  events: StationEvent[]
  pushEvent: (event: Omit<StationEvent, 'id'>) => void
  getByStation: (station: StationType) => StationEvent[]
  getAll: () => StationEvent[]
  clearAll: () => void
}

let eventId = 0

export const useStationHistoryStore = create<StationHistoryStore>((set, get) => ({
  events: [],

  pushEvent: (event) => {
    const newEvent: StationEvent = { ...event, id: `evt-${++eventId}` }
    set(state => ({
      events: [newEvent, ...state.events].slice(0, 500),
    }))
  },

  getByStation: (station) => {
    return get().events.filter(e => e.station === station).slice(0, 50)
  },

  getAll: () => get().events,

  clearAll: () => {
    eventId = 0
    set({ events: [] })
  },
}))
