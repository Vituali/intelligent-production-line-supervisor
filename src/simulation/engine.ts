import type { SimulationState, SimulationStation, SimProduct } from './types'
import { STATIONS } from '../lib/constants'

const STATION_POWER_RATING: Record<string, number> = {
  mixing: 5.5, molding: 3.2, oven: 18.0, cooling: 12.0, packaging: 2.8, palletizing: 4.0,
}

const STATION_BASE_DEFECT: Record<string, number> = {
  mixing: 0.005,
  molding: 0.008,
  oven: 0.02,
  cooling: 0.01,
  packaging: 0.008,
  palletizing: 0.005,
}

const STATION_TARIFF_KWH = 0.75 // Tarifa realista de energia em R$/kWh
const COST_PREVENTIVE_HEAVY = 350.00 // Custo fixo de uma manutenção preventiva pesada (troca de componentes)
const COST_PREVENTIVE_LIGHT = 50.00  // Custo fixo de uma manutenção preventiva leve (lubrificação/inspeção/limpeza)
const COST_CORRECTIVE = 1500.00  // Custo fixo de um conserto corretivo (falha) em R$
const COST_SCRAP = 5.00          // Custo unitário de uma peça descartada (scrap) em R$
const COST_DOWNTIME_PER_SECOND = 0.20 // Custo de tempo parado (downtime) em R$/s (R$ 720,00/hora)

function createProduct(id: number, currentElapsed: number): SimProduct {
  return {
    id: `prod-${id}`,
    state: 'waiting',
    createdAt: currentElapsed,
    history: []
  }
}

export function createInitialState(): SimulationState {
  return {
    stations: STATIONS.map((config): SimulationStation => ({
      config,
      status: 'idle',
      elapsed: 0,
      productsProcessed: 0,
      totalDowntime: 0,
      cycleProgress: 0,
      // Temperatura inicial realista por tipo de equipamento
      temperature: config.type === 'oven' ? 25
        : config.type === 'cooling' ? 20
        : config.type === 'mixing' ? 22
        : config.type === 'molding' ? 22
        : config.type === 'packaging' ? 22
        : config.type === 'palletizing' ? 22
        : 22,
      ovenWarmingUp: false,
      faultTimer: 0,
      faultMessage: '',
      currentProduct: null,
      buffer: [],
      maxBufferSize: 3,
      cycleTimeOverride: null,
      blocked: false,
      blockedReason: '',
      energyConsumption: 0,
      currentPowerKw: 0,
      goodParts: 0,
      rejectedParts: 0,
      wearLevel: 0,
      lastMaintenanceAt: 0,
      maintenanceInterval: 120_000 + Math.random() * 60_000,
      useGlobalMaintenance: true,
      maintenancePolicy: 'AUTO',
      maintenanceMode: 'ANY',
      maintenanceRules: [
        { type: 'wear', enabled: true, limit: 70 },
        { type: 'temp', enabled: true, limit:
          config.type === 'oven' ? 200
          : config.type === 'cooling' ? 30
          : config.type === 'mixing' ? 68
          : config.type === 'molding' ? 75
          : config.type === 'packaging' ? 55
          : config.type === 'palletizing' ? 55
          : 60
        },
        { type: 'time', enabled: false, limit: 90 },
      ],
      scheduledInterval: 90,
      maintenanceTimer: 0,
      activeMaintenanceType: null,
      lastMaintenanceType: null,

      // Confiabilidade (MTBF/MTTR)
      failureCount: 0,
      totalRepairTime: 0,
      mtbf: 0,
      mttr: 0,

      // Custo Real
      preventiveMaintCount: 0,
      correctiveMaintCount: 0,
      energyCost: 0,
      maintenanceCost: 0,
      scrapCost: 0,
      downtimeCost: 0,
      totalCost: 0
    })),
    running: false,
    speed: 1,
    tick: 0,
    elapsed: 0,
    productGenTimer: 0,
    nextProductId: 0,
    config: {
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
    totalScrapCount: 0,
    completedProductsHistory: []
  }
}

const PRODUCT_GEN_INTERVAL = 2700

function maybeInjectFault(station: SimulationStation, baseFaultChance: number): string | null {
  // Estações paradas (stopped), bloqueadas (blocked), em falha ativa ou ociosas (idle) nunca quebram
  if (
    station.status === 'fault' || 
    station.status === 'stopped' || 
    station.status === 'idle' || 
    station.status === 'maintenance' ||
    station.blocked
  ) return null

  const isOverdue = station.elapsed - station.lastMaintenanceAt >= station.maintenanceInterval
  const wearPenalty = station.wearLevel / 50000
  const maintPenalty = isOverdue ? 0.002 : 0
  const faultChance = baseFaultChance + wearPenalty + maintPenalty

  if (Math.random() < faultChance) {
    const faults: Record<string, string[]> = {
      mixing: ['Motor do agitador superaquecido', 'Sensor de nível com falha'],
      molding: ['Molde desalinhado', 'Atuador hidráulico com vazamento'],
      oven: ['Resistência queimada', 'Termopar com leitura incorreta'],
      cooling: ['Compressor parou', 'Ventilador com ruído anormal'],
      packaging: ['Sensor óptico sujo', 'Filme de embalagem rompido'],
      palletizing: ['Garra do robô sem pressão', 'Fim de curso desregulado'],
    }
    const type = station.config.type
    const possible = faults[type] || ['Falha genérica detectada']
    const message = possible[Math.floor(Math.random() * possible.length)]
    return message
  }

  return null
}

function fixRandomFault(station: SimulationStation): void {
  if (station.status !== 'fault') return
  const fixChance = 0.005 + (station.wearLevel > 70 ? 0.01 : 0)
  if (Math.random() < fixChance) {
    station.status = 'running'
    station.faultMessage = ''
    station.faultTimer = 0
    station.wearLevel = Math.max(0, Math.round((station.wearLevel - 3) * 10) / 10)
  }
}

function getEffectiveCycleTime(station: SimulationStation): number {
  const base = station.cycleTimeOverride ?? station.config.cycleTime
  const wearPenalty = station.wearLevel > 80 ? base * 0.3 : station.wearLevel > 50 ? base * 0.1 : 0
  return base + wearPenalty
}

function simulateTemperature(
  type: string,
  elapsed: number,
  hasProduct: boolean,
  currentTemp: number,
  wearLevel: number,
  isRunning: boolean,
  ovenWarmingUp: boolean,
  deltaMs: number,
): number {
  const ambientTemp = 22

  if (type === 'oven') {
    if (ovenWarmingUp) {
      // Aquecimento gradual após falha: sobe ~3°C por segundo de simulação
      const target = 180 + Math.sin(elapsed / 3000) * 5 + wearLevel * 0.15
      const rate = 3 * (deltaMs / 1000) // °C por deltaMs
      return Math.min(target, currentTemp + rate)
    }
    if (hasProduct && isRunning) {
      // Forno em operação: temperatura controlada entre 175–185°C
      // Desgaste alto empurra para fora da faixa ideal
      return Math.min(210, 180 + Math.sin(elapsed / 3000) * 5 + wearLevel * 0.15)
    }
    // Sem produto ou parado: resfria naturalmente até ambiente
    const coolingRate = 0.8 * (deltaMs / 1000)
    return Math.max(ambientTemp, currentTemp - coolingRate)
  }

  if (type === 'cooling') {
    if (hasProduct && isRunning) {
      // Com produto: resfria ativamente; desgaste reduz eficiência (temp sobe)
      const targetMin = 18 + wearLevel * 0.05
      const targetMax = 25 + wearLevel * 0.08
      const midTarget = (targetMin + targetMax) / 2
      const waveOffset = Math.sin(elapsed / 2500) * 3
      // Converge suavemente para o alvo
      const target = midTarget + waveOffset
      const rate = 1.5 * (deltaMs / 1000)
      return currentTemp < target ? Math.min(target, currentTemp + rate) : Math.max(target, currentTemp - rate)
    }
    // Sem produto: temperatura ambiente do sistema de resfriamento
    // (mantém-se próxima da temperatura ambiente, não sobe sozinha)
    const rate = 0.3 * (deltaMs / 1000)
    return currentTemp < ambientTemp ? Math.min(ambientTemp, currentTemp + rate) : Math.max(ambientTemp, currentTemp - rate)
  }

  if (type === 'mixing') {
    // Mistura: aquece durante operação até 65°C por atrito e reação química
    // A temperatura cresce proporcionalmente ao número de peças processadas,
    // simulando acúmulo de calor gradual ao longo do turno
    if (isRunning) {
      const target = Math.min(65, 22 + (elapsed / 60000) * 8 + wearLevel * 0.06)
      const rate = 0.5 * (deltaMs / 1000)
      return currentTemp < target ? Math.min(target, currentTemp + rate) : Math.max(target, currentTemp - rate)
    }
    // Parado/idle: resfria lentamente
    const rate = 0.15 * (deltaMs / 1000)
    return Math.max(ambientTemp, currentTemp - rate)
  }

  if (type === 'molding') {
    // Molde aquece por fricção e pressão hidráulica; target ~55-70°C em operação
    if (isRunning) {
      const target = Math.min(80, 40 + (elapsed / 90000) * 20 + wearLevel * 0.1)
      const rate = 0.4 * (deltaMs / 1000)
      return currentTemp < target ? Math.min(target, currentTemp + rate) : Math.max(target, currentTemp - rate)
    }
    const rate = 0.2 * (deltaMs / 1000)
    return Math.max(ambientTemp, currentTemp - rate)
  }

  if (type === 'packaging') {
    // Embalagem: calor moderado dos servomotores e selagem a quente
    if (isRunning) {
      const target = Math.min(55, 30 + (elapsed / 120000) * 15 + wearLevel * 0.07)
      const rate = 0.3 * (deltaMs / 1000)
      return currentTemp < target ? Math.min(target, currentTemp + rate) : Math.max(target, currentTemp - rate)
    }
    const rate = 0.2 * (deltaMs / 1000)
    return Math.max(ambientTemp, currentTemp - rate)
  }

  if (type === 'palletizing') {
    // Paletização: robô com motores elétricos, aquece moderadamente
    if (isRunning) {
      const target = Math.min(55, 28 + (elapsed / 120000) * 18 + wearLevel * 0.07)
      const rate = 0.3 * (deltaMs / 1000)
      return currentTemp < target ? Math.min(target, currentTemp + rate) : Math.max(target, currentTemp - rate)
    }
    const rate = 0.15 * (deltaMs / 1000)
    return Math.max(ambientTemp, currentTemp - rate)
  }

  return currentTemp
}

function rollQuality(station: SimulationStation, baseDefectChance: number): boolean {
  // Ajusta a chance de defeito padrão da estação proporcionalmente ao baseDefectChance global
  const stationDefault = STATION_BASE_DEFECT[station.config.type] ?? 0.01
  const baseRate = stationDefault * (baseDefectChance / 0.01)
  const wearInfluence = (station.wearLevel / 100) * 0.03
  let tempInfluence = 0

  if (station.config.type === 'oven') {
    // Forno ainda aquecendo: alta chance de defeito pois temp está fora do ponto ideal
    if (station.ovenWarmingUp || station.temperature < 170 || station.temperature > 200) {
      tempInfluence = 0.20
    } else if (station.temperature < 175 || station.temperature > 190) {
      tempInfluence = 0.08
    }
  } else if (station.config.type === 'cooling') {
    // Resfriamento fora da faixa reduz qualidade da peça
    if (station.temperature > 28) {
      tempInfluence = 0.12
    } else if (station.temperature < 15) {
      tempInfluence = 0.05
    }
  } else if (station.config.type === 'mixing') {
    if (station.temperature > 65) {
      tempInfluence = 0.08
    }
  } else if (station.config.type === 'molding') {
    if (station.temperature > 75) {
      tempInfluence = 0.10
    }
  } else if (station.config.type === 'packaging') {
    if (station.temperature > 55) {
      tempInfluence = 0.07
    }
  } else if (station.config.type === 'palletizing') {
    if (station.temperature > 55) {
      tempInfluence = 0.05
    }
  }

  const defectChance = baseRate + wearInfluence + tempInfluence
  return Math.random() >= defectChance
}

function tryPullFromBlockedPrev(stations: SimulationStation[], i: number) {
  if (i === 0) return
  const station = stations[i]
  const prev = stations[i - 1]
  if (
    prev.blocked && prev.currentProduct &&
    !station.currentProduct &&
    station.buffer.length < station.maxBufferSize &&
    station.status !== 'stopped' && station.status !== 'fault'
  ) {
    const product = prev.currentProduct
    product.state = 'waiting'
    station.buffer.push(product)
    prev.currentProduct = null
    prev.blocked = false
    prev.blockedReason = ''
  }
}

export function tickSimulation(state: SimulationState, deltaMs: number): SimulationState {
  if (!state.running) return state

  const adjustedDelta = deltaMs * state.speed
  const stations = state.stations.map(s => ({
    ...s,
    buffer: [...s.buffer],
    currentProduct: s.currentProduct ? { ...s.currentProduct } : null,
  }))

  for (let i = 1; i < stations.length; i++) {
    tryPullFromBlockedPrev(stations, i)
  }

  for (let i = stations.length - 1; i >= 0; i--) {
    const station = stations[i]
    station.elapsed += adjustedDelta

    if (station.status === 'stopped') {
      station.totalDowntime += adjustedDelta
      station.currentPowerKw = 0  // estação parada não consome energia
      continue
    }

    if (station.status === 'maintenance') {
      station.totalDowntime += adjustedDelta
      station.currentPowerKw = 1.0 // Consumo standby em manutenção
      station.maintenanceTimer = Math.max(0, station.maintenanceTimer - adjustedDelta)
      if (station.maintenanceTimer <= 0) {
        if (station.activeMaintenanceType === 'heavy') {
          station.wearLevel = Math.max(0, station.wearLevel - 60)
          station.maintenanceCost += COST_PREVENTIVE_HEAVY
          station.lastMaintenanceType = 'heavy'
        } else {
          station.wearLevel = Math.max(0, station.wearLevel - 15)
          station.maintenanceCost += COST_PREVENTIVE_LIGHT
          station.lastMaintenanceType = 'light'
        }
        station.lastMaintenanceAt = station.elapsed
        station.maintenanceInterval = 120_000 + Math.random() * 60_000
        station.status = 'running'
        station.faultMessage = ''
        station.faultTimer = 0
        station.preventiveMaintCount++
        station.activeMaintenanceType = null
      }
      continue
    }

    // Bloqueio NÃO deve contar como tempo de inatividade mecânica (downtime), mas sim como perda de performance.
    // Desta forma, a disponibilidade mede puramente a confiabilidade física do equipamento.
    if (station.blocked) {
      // Bloqueio apenas interrompe a produção ativa da máquina.
    }

    // Automação de manutenção específica por máquina (preventiva/preditiva)
    let maintenanceTypeToTrigger: 'light' | 'heavy' | null = null
    if (state.config.autoMaintenance || state.config.autoMaintenanceWear || state.config.autoMaintenanceTime) {
      if (station.useGlobalMaintenance) {
        // Segue o limite de desgaste global (heavy)
        if (state.config.autoMaintenanceWear && station.wearLevel >= state.config.autoMaintenanceThreshold) {
          maintenanceTypeToTrigger = 'heavy'
        } else if (state.config.autoMaintenanceTime && station.elapsed - station.lastMaintenanceAt >= station.maintenanceInterval) {
          // Excedeu o intervalo padrão (light)
          maintenanceTypeToTrigger = 'light'
        }
      } else {
        // Lógica local/customizada
        if (station.maintenancePolicy === 'SCHEDULED') {
          const timeSinceLast = station.elapsed - station.lastMaintenanceAt
          if (timeSinceLast >= station.scheduledInterval * 1000) {
            maintenanceTypeToTrigger = 'light'
          }
        } else if (station.maintenancePolicy === 'AUTO') {
          const activeRules = station.maintenanceRules.filter(r => r.enabled)
          if (activeRules.length > 0) {
            let wearOrTempTriggered = false
            let timeTriggered = false

            activeRules.forEach(rule => {
              if (rule.type === 'wear' && station.wearLevel >= rule.limit) {
                wearOrTempTriggered = true
              }
              if (rule.type === 'temp' && station.temperature >= rule.limit) {
                wearOrTempTriggered = true
              }
              if (rule.type === 'time') {
                const ratio = (station.elapsed - station.lastMaintenanceAt) / station.maintenanceInterval
                if (ratio >= (rule.limit / 100)) {
                  timeTriggered = true
                }
              }
            })

            if (station.maintenanceMode === 'ANY') {
              if (wearOrTempTriggered) {
                maintenanceTypeToTrigger = 'heavy'
              } else if (timeTriggered) {
                maintenanceTypeToTrigger = 'light'
              }
            } else {
              // ALL mode: todas ativas devem ser atendidas
              const allTriggered = activeRules.every(rule => {
                if (rule.type === 'wear') return station.wearLevel >= rule.limit
                if (rule.type === 'temp') return station.temperature >= rule.limit
                if (rule.type === 'time') {
                  const ratio = (station.elapsed - station.lastMaintenanceAt) / station.maintenanceInterval
                  return ratio >= (rule.limit / 100)
                }
                return false
              })
              if (allTriggered) {
                const hasWearOrTemp = activeRules.some(r => r.type === 'wear' || r.type === 'temp')
                maintenanceTypeToTrigger = hasWearOrTemp ? 'heavy' : 'light'
              }
            }
          }
        }
      }
    }

    // Verifica limite da Ordem de Produção (para a linha se atingir o target de peças boas)
    if (state.config.workOrderActive) {
      const palletizingGood = stations[stations.length - 1]?.goodParts ?? 0
      if (palletizingGood >= state.config.workOrderTarget) {
        // Para a simulação retornando o estado com as estações pausadas
        return {
          ...state,
          running: false
        }
      }
    }

    if (maintenanceTypeToTrigger) {
      station.status = 'maintenance'
      station.activeMaintenanceType = maintenanceTypeToTrigger
      station.maintenanceTimer = maintenanceTypeToTrigger === 'heavy' ? 6000 : 2000 // 6s para troca de componente, 2s para lubrificação
      continue
    }

    if (station.status === 'fault') {
      station.totalDowntime += adjustedDelta
      station.faultTimer += adjustedDelta
      station.totalRepairTime += adjustedDelta

      // Durante falha: forno perde temperatura gradualmente
      if (station.config.type === 'oven') {
        const coolingRate = 1.2 * (adjustedDelta / 1000)
        station.temperature = Math.max(22, station.temperature - coolingRate)
      }

      fixRandomFault(station)
      if (station.status !== 'fault') {
        // Falha corrigida: marca aquecimento para forno (precisa voltar à temperatura)
        if (station.config.type === 'oven') {
          station.ovenWarmingUp = station.temperature < 170
        }

        // Incrementa manutenção corretiva realizada
        station.correctiveMaintCount++
        station.maintenanceCost += COST_CORRECTIVE

        tryPullFromBlockedPrev(stations, i)
      }
      continue
    }

    const faultMessage = maybeInjectFault(station, state.config.baseFaultChance)
    if (faultMessage) {
      station.status = 'fault'
      station.faultMessage = faultMessage
      station.faultTimer = 0
      station.failureCount++
      continue
    }

    // Verifica se o forno terminou de aquecer
    if (station.config.type === 'oven' && station.ovenWarmingUp && station.temperature >= 175) {
      station.ovenWarmingUp = false
    }

    station.temperature = Math.round(
      simulateTemperature(
        station.config.type,
        station.elapsed,
        !!station.currentProduct,
        station.temperature,
        station.wearLevel,
        station.status === 'running',
        station.ovenWarmingUp ?? false,
        adjustedDelta,
      ) * 10,
    ) / 10

    const powerKw = STATION_POWER_RATING[station.config.type] || 1
    const wearMultiplier = 1 + station.wearLevel / 100
    // currentPowerKw: potência instantânea em kW — diminui após manutenção (wearLevel cai)
    station.currentPowerKw = Math.round(powerKw * wearMultiplier * 10) / 10
    // energyConsumption: total acumulado em kWh — sempre cresce, como em qualquer fábrica
    station.energyConsumption = station.energyConsumption + powerKw * wearMultiplier * (adjustedDelta / 3600000)

    if (station.currentProduct) {
      if (station.blocked) {
        if (i < stations.length - 1) {
          const nextStation = stations[i + 1]
          if (nextStation.status !== 'stopped' && nextStation.status !== 'fault' && nextStation.buffer.length < nextStation.maxBufferSize && !nextStation.blocked) {
            const product = station.currentProduct
            product.state = 'waiting'
            nextStation.buffer.push(product)
            station.currentProduct = null
            station.blocked = false
            station.blockedReason = ''
            
            if (station.buffer.length > 0) {
              const nextProd = station.buffer.shift()!
              nextProd.state = 'processing'
              station.currentProduct = nextProd
              station.status = 'running'
              station.cycleProgress = 0
            } else {
              station.status = 'idle'
            }
          }
        } else {
          station.blocked = false
          station.blockedReason = ''
        }
      }

      if (!station.blocked && station.currentProduct) {
        station.cycleProgress += adjustedDelta
        station.status = 'running'
        const cycleTime = getEffectiveCycleTime(station)

        if (station.cycleProgress >= cycleTime) {
          station.cycleProgress = 0
          station.productsProcessed++

          const passed = rollQuality(station, state.config.baseDefectChance)
          const product = station.currentProduct

          // Adiciona registro na rastreabilidade do produto
          product.history.push({
            station: station.config.type,
            timestamp: Date.now(),
            qualityPassed: passed,
            tempAtProcess: station.temperature
          })

          if (passed) {
            station.goodParts++

            if (i < stations.length - 1) {
              const nextStation = stations[i + 1]
              if (nextStation.status !== 'stopped' && nextStation.status !== 'fault' && nextStation.buffer.length < nextStation.maxBufferSize && !nextStation.blocked) {
                product.state = 'waiting'
                nextStation.buffer.push(product)
                station.currentProduct = null
                station.blocked = false
                station.blockedReason = ''
              } else {
                station.blocked = true
                station.blockedReason = nextStation.buffer.length >= nextStation.maxBufferSize
                  ? 'Buffer da próxima estação cheio'
                  : `Estação ${nextStation.config.label} ${nextStation.status === 'stopped' ? 'parada' : 'em falha'}`
                station.currentProduct = product
              }
            } else {
              // Chegou ao fim da linha (Paletização)
              station.currentProduct = null
              station.blocked = false
              station.blockedReason = ''
            }
          } else {
            station.rejectedParts++
            station.currentProduct = null
          }

          station.wearLevel = Math.round(Math.min(100, station.wearLevel + (0.5 + Math.random() * 0.5) * state.config.wearMultiplier) * 10) / 10
        }
      }
    }

    if (!station.currentProduct && station.buffer.length > 0) {
      const product = station.buffer.shift()!
      product.state = 'processing'
      station.currentProduct = product
      station.status = 'running'
      station.cycleProgress = 0
    }

    if (!station.currentProduct && station.buffer.length === 0) {
      station.status = 'idle'
    }
  }

  // Segunda passagem: propaga desbloqueios em cascata gerados durante o loop principal
  // (ex: fault resolvida na estação N libera a N-1 que por sua vez pode liberar a N-2)
  for (let i = 1; i < stations.length; i++) {
    tryPullFromBlockedPrev(stations, i)
  }

  let currentNextProductId = state.nextProductId
  let currentProductGenTimer = state.productGenTimer

  const firstStation = stations[0]
  if (firstStation.status !== 'stopped' && firstStation.status !== 'fault') {
    currentProductGenTimer += adjustedDelta

    if (currentProductGenTimer >= PRODUCT_GEN_INTERVAL) {
      if (!firstStation.currentProduct && firstStation.buffer.length < firstStation.maxBufferSize && !firstStation.blocked) {
        firstStation.buffer.push(createProduct(currentNextProductId, state.elapsed))
        currentNextProductId++
      }
      currentProductGenTimer = 0
    }
  }

  // Rastreia descarte de peças ruins (scrap) e finalização de peças boas
  let newScrapCount = state.totalScrapCount
  const completedHistory = [...state.completedProductsHistory]

  // Para cada estação, calcula os custos reais acumulados e atualiza MTBF / MTTR
  for (let i = 0; i < stations.length; i++) {
    const st = stations[i]

    // Custos reais
    st.energyCost = Math.round((st.energyConsumption * STATION_TARIFF_KWH) * 100) / 100
    st.maintenanceCost = Math.round(st.maintenanceCost * 100) / 100
    st.scrapCost = Math.round((st.rejectedParts * COST_SCRAP) * 100) / 100
    st.downtimeCost = Math.round(((st.totalDowntime / 1000) * COST_DOWNTIME_PER_SECOND) * 100) / 100
    st.totalCost = Math.round((st.energyCost + st.maintenanceCost + st.scrapCost + st.downtimeCost) * 100) / 100

    // Confiabilidade (MTBF/MTTR)
    // MTTR = tempo de reparo / numero de falhas
    st.mttr = st.failureCount > 0 ? Math.round((st.totalRepairTime / st.failureCount) / 10) / 100 : 0 // em segundos
    // MTBF = (tempo total - tempo parado) / numero de falhas
    const uptime = Math.max(0, st.elapsed - st.totalDowntime)
    st.mtbf = st.failureCount > 0 ? Math.round((uptime / st.failureCount) / 10) / 100 : Math.round(st.elapsed / 10) / 100 // em segundos
  }

  // Contabiliza scraps totais e produtos terminados na última estação (palletizing)
  const lastStation = stations[stations.length - 1]
  
  // Vamos rastrear scraps somando os descartados das estações nesta iteração
  const currentTotalRejects = stations.reduce((acc, s) => acc + s.rejectedParts, 0)
  newScrapCount = currentTotalRejects

  // Também coletamos o histórico final dos produtos que concluíram com sucesso na paletizadora
  // Se o buffer ou currentProduct mudou de estado, podemos rastrear.
  // Como as peças boas saem da paletizadora (i === stations.length - 1) no momento do ciclo final,
  // vamos capturar as que saíram. No ciclo completo da última estação:
  // Se o ciclo acabou e a peça era boa, ela foi removida (`station.currentProduct = null` na linha 543)
  // Vamos interceptar esse momento para guardar o produto no histórico de concluídos.

  // Faremos isso analisando a transição do estado anterior da paletizadora para o atual.
  // Se a paletizadora terminou seu ciclo nesta iteração, adicionamos o produto finalizado no histórico.
  const oldPalletizer = state.stations[stations.length - 1]
  if (oldPalletizer && oldPalletizer.currentProduct && !lastStation.currentProduct && lastStation.goodParts > oldPalletizer.goodParts) {
    const finishedProduct = { ...oldPalletizer.currentProduct }
    finishedProduct.history.push({
      station: lastStation.config.type,
      timestamp: Date.now(),
      qualityPassed: true,
      tempAtProcess: lastStation.temperature
    })
    completedHistory.push(finishedProduct)
  }

  return {
    ...state,
    stations,
    elapsed: state.elapsed + adjustedDelta,
    tick: state.tick + 1,
    productGenTimer: currentProductGenTimer,
    nextProductId: currentNextProductId,
    totalScrapCount: newScrapCount,
    completedProductsHistory: completedHistory.slice(-100) // mantemos as últimas 100 peças para rastreabilidade
  }
}

export function doMaintenance(stations: SimulationStation[], index: number): SimulationStation[] {
  const updated = [...stations]
  const station = { ...updated[index] }
  station.status = 'maintenance'
  station.activeMaintenanceType = 'heavy'
  station.maintenanceTimer = 6000 // 6 segundos de parada
  updated[index] = station
  return updated
}

export function updateStationCycleTime(stations: SimulationStation[], index: number, newTime: number | null): SimulationStation[] {
  const updated = [...stations]
  updated[index] = { ...updated[index], cycleTimeOverride: newTime }
  return updated
}
