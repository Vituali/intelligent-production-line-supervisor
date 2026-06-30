import type { StationConfig } from '../types'

export const FACTORY_WIDTH = 800
export const FACTORY_HEIGHT = 340
export const TICK_INTERVAL = 1000 / 60

export const STATIONS: StationConfig[] = [
  { type: 'mixing', label: 'Mistura', cycleTime: 2500, position: { x: 60, y: 250 } },
  { type: 'molding', label: 'Modelagem', cycleTime: 2500, position: { x: 180, y: 250 } },
  { type: 'oven', label: 'Forno', cycleTime: 2500, position: { x: 300, y: 250 } },
  { type: 'cooling', label: 'Resfriamento', cycleTime: 2500, position: { x: 420, y: 250 } },
  { type: 'packaging', label: 'Embalagem', cycleTime: 2500, position: { x: 540, y: 250 } },
  { type: 'palletizing', label: 'Paletização', cycleTime: 2500, position: { x: 660, y: 250 } },
]
