import { useRef, useEffect } from 'react'
import { useFactoryStore } from '../../store/factory-store'
import { STATIONS, FACTORY_WIDTH, FACTORY_HEIGHT } from '../../lib/constants'
import type { SimulationStation } from '../../simulation/types'

const stationColors: Record<string, string> = {
  mixing: '#6366f1',
  molding: '#8b5cf6',
  oven: '#ef4444',
  cooling: '#06b6d4',
  packaging: '#f59e0b',
  palletizing: '#10b981',
}

const stationLabels: Record<string, string> = {
  mixing: 'MISTURA',
  molding: 'MODELAGEM',
  oven: 'FORNO',
  cooling: 'RESFRIAMENTO',
  packaging: 'EMBALAGEM',
  palletizing: 'PALETIZAÇÃO',
}

export function FactoryView2D() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const simulation = useFactoryStore(s => s.simulation)
  const selectedStation = useFactoryStore(s => s.selectedStation)
  const selectStation = useFactoryStore(s => s.selectStation)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    canvas.width = FACTORY_WIDTH * dpr
    canvas.height = FACTORY_HEIGHT * dpr
    canvas.style.width = `${FACTORY_WIDTH}px`
    canvas.style.height = `${FACTORY_HEIGHT}px`
    ctx.scale(dpr, dpr)

    draw(ctx, simulation.stations, selectedStation)
  }, [simulation.stations, simulation.tick, selectedStation])

  function handleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const scaleX = FACTORY_WIDTH / rect.width
    const scaleY = FACTORY_HEIGHT / rect.height
    const mx = (e.clientX - rect.left) * scaleX
    const my = (e.clientY - rect.top) * scaleY

    for (let i = 0; i < STATIONS.length; i++) {
      const s = STATIONS[i]
      if (Math.abs(mx - s.position.x) < 45 && Math.abs(my - s.position.y) < 45) {
        selectStation(selectedStation === i ? null : i)
        return
      }
    }

    selectStation(null)
  }

  return (
    <canvas
      ref={canvasRef}
      className="block w-full cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-elevated)]"
      onClick={handleClick}
    />
  )
}

function draw(
  ctx: CanvasRenderingContext2D,
  stations: SimulationStation[],
  selectedIndex: number | null,
) {
  ctx.clearRect(0, 0, FACTORY_WIDTH, FACTORY_HEIGHT)

  const wips = stations.map(s => s.buffer.length + (s.currentProduct ? 1 : 0))
  const maxWip = Math.max(...wips)
  const bottleneckIdx = wips.indexOf(maxWip)

  drawGrid(ctx)
  drawConveyorSystem(ctx)
  drawProductCounter(ctx, stations, wips)

  stations.forEach((st, i) => {
    const config = STATIONS[i]
    const isBottleneck = i === bottleneckIdx && maxWip > 0 && wips[i] > 0
    drawStation(ctx, config, st, i === selectedIndex, wips[i], isBottleneck)
    drawStationBuffer(ctx, config, st)
    if (st.currentProduct) {
      drawCurrentProduct(ctx, config, st)
    }
  })

  drawBlockedChains(ctx, stations)
}

function drawGrid(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = 'rgba(255,255,255,0.02)'
  ctx.lineWidth = 1
  for (let x = 0; x < FACTORY_WIDTH; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, FACTORY_HEIGHT); ctx.stroke()
  }
  for (let y = 0; y < FACTORY_HEIGHT; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FACTORY_WIDTH, y); ctx.stroke()
  }
}

function drawConveyorSystem(ctx: CanvasRenderingContext2D) {
  for (let i = 0; i < STATIONS.length - 1; i++) {
    const from = STATIONS[i].position
    const to = STATIONS[i + 1].position

    ctx.strokeStyle = '#1a1a1e'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(from.x + 35, from.y + 30)
    ctx.lineTo(to.x - 35, to.y + 30)
    ctx.stroke()

    ctx.font = '7px Fira Code, monospace'
    ctx.fillStyle = '#202024'
    ctx.textAlign = 'center'
    ctx.fillText('──────────────── ▶ ────────────────', (from.x + to.x) / 2, (from.y + to.y) / 2 + 33)
  }
}

function drawProductCounter(ctx: CanvasRenderingContext2D, stations: SimulationStation[], wips: number[]) {
  const total = stations[stations.length - 1]?.productsProcessed ?? 0
  const totalWip = wips.reduce((s, v) => s + v, 0)
  ctx.font = '9px Fira Code, monospace'
  ctx.fillStyle = '#3f3f46'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'top'
  ctx.fillText(`Produzidos: ${total} un  |  WIP: ${totalWip}`, FACTORY_WIDTH - 12, 12)
}

function drawStation(
  ctx: CanvasRenderingContext2D,
  config: typeof STATIONS[number],
  st: SimulationStation,
  isSelected: boolean,
  wip: number = 0,
  isBottleneck: boolean = false,
) {
  const { x, y } = config.position
  const size = 68
  const color = stationColors[config.type] || '#6366f1'
  const isRunning = !!st.currentProduct || st.status === 'running'
  const isFault = st.status === 'fault'
  const isStopped = st.status === 'stopped'
  const isMaintenance = st.status === 'maintenance'
  const isBlocked = st.blocked

  const borderColor = isFault ? '#ef4444' : isBlocked ? '#f59e0b' : isMaintenance ? '#3b82f6' : isRunning ? color : isSelected ? '#a1a1aa' : '#27272a'
  const borderWidth = isFault ? 2 : isSelected ? 2 : 1.5

  ctx.shadowColor = isFault ? 'rgba(239,68,68,0.2)' : isRunning && !isBlocked ? `${color}22` : 'transparent'
  ctx.shadowBlur = isFault || (isRunning && !isBlocked) ? 20 : 0

  ctx.fillStyle = isStopped ? '#09090b' : '#0a0a0f'
  ctx.strokeStyle = borderColor
  ctx.lineWidth = borderWidth

  const r = 10
  const half = size / 2
  ctx.beginPath()
  ctx.moveTo(x - half + r, y - half)
  ctx.lineTo(x + half - r, y - half)
  ctx.quadraticCurveTo(x + half, y - half, x + half, y - half + r)
  ctx.lineTo(x + half, y + half - r)
  ctx.quadraticCurveTo(x + half, y + half, x + half - r, y + half)
  ctx.lineTo(x - half + r, y + half)
  ctx.quadraticCurveTo(x - half, y + half, x - half, y + half - r)
  ctx.lineTo(x - half, y - half + r)
  ctx.quadraticCurveTo(x - half, y - half, x - half + r, y - half)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.shadowBlur = 0

  const cycleTime = st.cycleTimeOverride ?? st.config.cycleTime

  ctx.fillStyle = color
  ctx.font = 'bold 20px Fira Code, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(getStationLetter(config.type), x, y - 4)

  ctx.fillStyle = isStopped ? '#3f3f46' : '#a1a1aa'
  ctx.font = '8px Fira Code, monospace'
  ctx.fillText(stationLabels[config.type], x, y + 16)

  ctx.fillStyle = '#52525b'
  ctx.font = '7px Fira Code, monospace'
  ctx.fillText(`${(cycleTime / 1000).toFixed(1)}s`, x, y + 27)

  ctx.fillStyle = '#3f3f46'
  ctx.font = '7px Fira Code, monospace'
  ctx.fillText(`${st.productsProcessed} un`, x, y + 36)

  if (wip > 0) {
    ctx.fillStyle = isBottleneck ? '#ef4444' : '#71717a'
    ctx.font = 'bold 8px Fira Code, monospace'
    ctx.fillText(`WIP:${wip}`, x, y + half + 22)
  }

  if (config.type === 'oven' || config.type === 'cooling') {
    ctx.fillStyle = '#3f3f46'
    ctx.font = '7px Fira Code, monospace'
    ctx.fillText(`${Math.round(st.temperature)}°C`, x, y - half - 8)
  }

  if (isFault) {
    ctx.fillStyle = '#ef4444'
    ctx.font = '7px Fira Code, monospace'
    ctx.fillText('⚠ FALHA', x, y + half + 10)
  }

  if (isBlocked) {
    ctx.fillStyle = '#f59e0b'
    ctx.font = '7px Fira Code, monospace'
    ctx.fillText('⊘ BLOQUEADO', x, y + half + 10)
  }

  if (isRunning && !isFault && !isBlocked) {
    ctx.fillStyle = color
    const progress = cycleTime > 0 ? Math.min(1, st.cycleProgress / cycleTime) : 0
    ctx.fillRect(x - half, y + half + 3, size * progress, 2)
  }

  if (isSelected) {
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'
    ctx.lineWidth = 1
    ctx.setLineDash([3, 3])
    ctx.strokeRect(x - half - 4, y - half - 4, size + 8, size + 8)
    ctx.setLineDash([])
  }
}

function getStationLetter(type: string): string {
  const map: Record<string, string> = {
    mixing: 'M', molding: 'D', oven: 'F',
    cooling: 'C', packaging: 'E', palletizing: 'P',
  }
  return map[type] || '?'
}

function drawStationBuffer(
  ctx: CanvasRenderingContext2D,
  config: typeof STATIONS[number],
  st: SimulationStation,
) {
  const { x, y } = config.position
  const bufferCount = st.buffer.length
  if (bufferCount === 0) return

  const startX = x - ((bufferCount - 1) * 10) / 2
  const dotY = y + 50

  for (let i = 0; i < bufferCount && i < 6; i++) {
    const dx = startX + i * 10
    ctx.beginPath()
    ctx.arc(dx, dotY, 3, 0, Math.PI * 2)
    ctx.fillStyle = i < 3 ? '#a1a1aa' : '#f59e0b'
    ctx.fill()
  }

  if (bufferCount > 6) {
    ctx.fillStyle = '#71717a'
    ctx.font = '7px Fira Code, monospace'
    ctx.textAlign = 'center'
    ctx.fillText(`+${bufferCount - 6}`, startX + 6 * 10 + 6, dotY + 2)
  }
}

function drawCurrentProduct(
  ctx: CanvasRenderingContext2D,
  config: typeof STATIONS[number],
  st: SimulationStation,
) {
  const { x, y } = config.position
  const progress = st.cycleTimeOverride ?? st.config.cycleTime > 0
    ? Math.min(1, st.cycleProgress / (st.cycleTimeOverride ?? st.config.cycleTime))
    : 0

  const dotProgress = -8 + progress * 16

  ctx.beginPath()
  ctx.arc(x + dotProgress, y - 24, 4, 0, Math.PI * 2)
  ctx.fillStyle = '#fbbf24'
  ctx.fill()

  ctx.shadowColor = 'rgba(251,191,36,0.3)'
  ctx.shadowBlur = 6

  ctx.strokeStyle = '#f59e0b'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.shadowBlur = 0
}

function drawBlockedChains(ctx: CanvasRenderingContext2D, stations: SimulationStation[]) {
  for (let i = 0; i < stations.length; i++) {
    if (stations[i].blocked) {
      const config = STATIONS[i]
      ctx.fillStyle = 'rgba(245, 158, 11, 0.08)'
      ctx.fillRect(config.position.x - 40, config.position.y - 40, 80, 80)
    }
  }
}
