import { useEffect, useRef } from 'react'
import { useFactoryStore } from '../store/factory-store'
import { useMetricsStore } from '../store/metrics-store'
import { useAlertStore } from '../store/alert-store'
import { useStationHistoryStore } from '../store/station-history-store'
import type { StationType } from '../types'

const WEAR_WARNING_THRESHOLD = 60
const WEAR_CRITICAL_THRESHOLD = 80

export function useSimulation() {
  const lastTimeRef = useRef<number>(0)
  const tick = useFactoryStore(s => s.tick)
  const simulation = useFactoryStore(s => s.simulation)
  const updateMetrics = useMetricsStore(s => s.update)
  const addAlert = useAlertStore(s => s.addAlert)
  const pushEvent = useStationHistoryStore(s => s.pushEvent)
  const prevStatesRef = useRef<Map<number, string>>(new Map())
  const prevMaintenanceAtRef = useRef<Map<number, number>>(new Map())
  const firedAlertsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    if (!simulation.running) {
      lastTimeRef.current = 0
      return
    }

    let frameId: number

    const loop = (time: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = time
      const delta = Math.min(time - lastTimeRef.current, 100)
      lastTimeRef.current = time

      tick(delta)
      frameId = requestAnimationFrame(loop)
    }

    frameId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frameId)
  }, [simulation.running, tick])

  useEffect(() => {
    if (simulation.tick === 0) {
      prevStatesRef.current.clear()
      prevMaintenanceAtRef.current.clear()
      firedAlertsRef.current.clear()
    }

    if (!simulation.running) return

    updateMetrics(simulation.stations)

    for (let i = 0; i < simulation.stations.length; i++) {
      const st = simulation.stations[i]
      const prev = prevStatesRef.current.get(i)
      const current = `${st.status}|${st.blocked}`
      const elapsedAt = Math.round(st.elapsed)

      // Detecta se houve manutenção automática ou manual
      const prevMaintAt = prevMaintenanceAtRef.current.get(i)
      if (prevMaintAt !== undefined && st.lastMaintenanceAt > prevMaintAt) {
        const typeLabel = st.lastMaintenanceType === 'light' ? 'Lubrificação/Limpeza' : 'Troca de Componentes'
        let strategyLabel = `Manutenção manual realizada (${typeLabel})`
        if (st.useGlobalMaintenance) {
          strategyLabel = `Manutenção automática global (${typeLabel})`
        } else if (st.maintenancePolicy === 'SCHEDULED') {
          strategyLabel = `Manutenção automática programada (${typeLabel}) (Intervalo: ${st.scheduledInterval}s)`
        } else if (st.maintenancePolicy === 'AUTO') {
          const activeRulesDesc = st.maintenanceRules
            .filter(r => r.enabled)
            .map(r => `${r.type === 'wear' ? 'Desgaste' : r.type === 'temp' ? 'Temp' : 'Tempo'} >= ${r.limit}${r.type === 'wear' ? '%' : r.type === 'temp' ? '°C' : '%'}`)
            .join(st.maintenanceMode === 'ANY' ? ' OU ' : ' E ')
          strategyLabel = `Manutenção automática preditiva (${typeLabel}) (${activeRulesDesc || 'Sem regras ativas'})`
        }
        
        pushEvent({
          station: st.config.type as StationType,
          timestamp: Date.now(),
          elapsedAt,
          type: 'maintenance',
          message: strategyLabel,
        })
        addAlert(st.config.type, strategyLabel, 'info')
      }
      prevMaintenanceAtRef.current.set(i, st.lastMaintenanceAt)

      if (prev && prev !== current) {
        const prevStatus = prev.split('|')[0]
        const prevBlocked = prev.includes('true')

        if (st.status === 'fault' && prevStatus !== 'fault') {
          addAlert(st.config.type, st.faultMessage || 'Falha detectada', 'critical')
          pushEvent({ station: st.config.type as StationType, timestamp: Date.now(), elapsedAt, type: 'fault_start', message: st.faultMessage || 'Falha detectada' })
        }
        if (st.status === 'running' && prevStatus === 'fault') {
          addAlert(st.config.type, 'Falha corrigida automaticamente', 'info')
          pushEvent({ station: st.config.type as StationType, timestamp: Date.now(), elapsedAt, type: 'fault_end', message: 'Falha corrigida' })
        }
        if (st.blocked && !prevBlocked) {
          addAlert(st.config.type, `Bloqueado: ${st.blockedReason}`, 'warning')
          pushEvent({ station: st.config.type as StationType, timestamp: Date.now(), elapsedAt, type: 'blocked_start', message: st.blockedReason })
        }
        if (!st.blocked && prevBlocked) {
          pushEvent({ station: st.config.type as StationType, timestamp: Date.now(), elapsedAt, type: 'blocked_end', message: 'Bloqueio resolvido' })
        }
      }

      prevStatesRef.current.set(i, current)

      const isOverdue = st.elapsed - st.lastMaintenanceAt > st.maintenanceInterval
      const wearWarnKey = `wear-warn-${i}`
      const wearCritKey = `wear-crit-${i}`
      const wearRecoveredKey = `wear-rec-${i}`
      const maintKey = `maint-${i}`

      // Ao subir de novo, limpa o flag de recuperação para que o próximo ciclo dispare novamente
      if (st.wearLevel >= WEAR_WARNING_THRESHOLD && firedAlertsRef.current.has(wearRecoveredKey)) {
        firedAlertsRef.current.delete(wearRecoveredKey)
      }

      if (st.wearLevel >= WEAR_CRITICAL_THRESHOLD && !firedAlertsRef.current.has(wearCritKey)) {
        firedAlertsRef.current.add(wearCritKey)
        addAlert(st.config.type, `Desgaste crítico: ${st.wearLevel}% — manutenção necessária urgente`, 'critical')
      } else if (st.wearLevel >= WEAR_WARNING_THRESHOLD && st.wearLevel < WEAR_CRITICAL_THRESHOLD && !firedAlertsRef.current.has(wearWarnKey) && !firedAlertsRef.current.has(wearCritKey)) {
        firedAlertsRef.current.add(wearWarnKey)
        addAlert(st.config.type, `Desgaste elevado: ${st.wearLevel}% — programe manutenção`, 'warning')
      }

      if (st.wearLevel < WEAR_WARNING_THRESHOLD && (firedAlertsRef.current.has(wearWarnKey) || firedAlertsRef.current.has(wearCritKey)) && !firedAlertsRef.current.has(wearRecoveredKey)) {
        firedAlertsRef.current.delete(wearWarnKey)
        firedAlertsRef.current.delete(wearCritKey)
        firedAlertsRef.current.add(wearRecoveredKey)
        addAlert(st.config.type, `Desgaste reduzido para ${st.wearLevel}% após manutenção`, 'info')
        pushEvent({ station: st.config.type as StationType, timestamp: Date.now(), elapsedAt, type: 'recovery', message: `Desgaste reduzido para ${st.wearLevel}%` })
      }

      if (isOverdue && !firedAlertsRef.current.has(maintKey)) {
        firedAlertsRef.current.add(maintKey)
        addAlert(st.config.type, 'Manutenção em atraso — intervalo excedido', 'warning')
        pushEvent({ station: st.config.type as StationType, timestamp: Date.now(), elapsedAt, type: 'maintenance', message: 'Manutenção em atraso' })
      }

      if (!isOverdue && firedAlertsRef.current.has(maintKey)) {
        firedAlertsRef.current.delete(maintKey)
      }
    }
  }, [simulation.tick, simulation.running, simulation.stations, updateMetrics, addAlert, pushEvent])
}
