import { useFactoryStore } from '../../store/factory-store'
import { useStationHistoryStore } from '../../store/station-history-store'
import { STATIONS } from '../../lib/constants'
import type { ReactNode } from 'react'
import type { StationEvent, StationEventType } from '../../store/station-history-store'
import {
  FlaskConical, Wrench, Flame, Snowflake, Package, Bot,
  X, RotateCcw, Clock, Zap, Thermometer,
  CheckCircle2, XCircle, AlertTriangle, Wrench as WrenchIcon,
  Layers, Package as PackageIcon, Activity,
  ClipboardList, Ban,
} from 'lucide-react'

const stationIcons: Record<string, ReactNode> = {
  mixing: <FlaskConical size={18} />,
  molding: <Wrench size={18} />,
  oven: <Flame size={18} />,
  cooling: <Snowflake size={18} />,
  packaging: <Package size={18} />,
  palletizing: <Bot size={18} />,
}

const FIXED_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2]

export function StationConfigPanel() {
  const selectedStation = useFactoryStore(s => s.selectedStation)
  const simulation = useFactoryStore(s => s.simulation)
  const setStationCycleTime = useFactoryStore(s => s.setStationCycleTime)
  const setStationUseGlobalMaintenance = useFactoryStore(s => s.setStationUseGlobalMaintenance)
  const setStationMaintenancePolicy = useFactoryStore(s => s.setStationMaintenancePolicy)
  const setStationMaintenanceMode = useFactoryStore(s => s.setStationMaintenanceMode)
  const updateStationMaintenanceRule = useFactoryStore(s => s.updateStationMaintenanceRule)
  const setStationScheduledInterval = useFactoryStore(s => s.setStationScheduledInterval)
  const performMaintenance = useFactoryStore(s => s.performMaintenance)
  const selectStation = useFactoryStore(s => s.selectStation)
  const history = useStationHistoryStore(s => s.getByStation)

  if (selectedStation === null || selectedStation === undefined) return null

  const idx = selectedStation
  const station = simulation.stations[idx]
  const config = STATIONS[idx]
  if (!station || !config) return null

  const effectiveCycle = station.cycleTimeOverride ?? station.config.cycleTime
  const multiplier = effectiveCycle / station.config.cycleTime
  const availability = station.elapsed > 0
    ? Math.round((1 - station.totalDowntime / station.elapsed) * 10000) / 100
    : 100
  const isMaintenanceDue = station.elapsed - station.lastMaintenanceAt > station.maintenanceInterval
  const stationHistory = history(config.type)

  function setMultiplier(m: number) {
    const newTime = Math.round(station.config.cycleTime * m)
    setStationCycleTime(idx, m === 1 ? null : newTime)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => selectStation(null)}>
      <div
        className="w-[520px] max-h-[90vh] overflow-y-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-elevated)] p-5 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${getIconBg(config.type)}`}>
              {stationIcons[config.type]}
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">{config.label}</h2>
              <p className="font-mono text-[10px] text-zinc-600">Relatório de desempenho</p>
            </div>
          </div>
          <button
            onClick={() => selectStation(null)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-300"
          >
            <X size={14} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <MetricCard icon={<Activity size={14} />} label="Disponibilidade" value={`${availability}%`} color={availability >= 95 ? 'text-emerald-400' : availability >= 80 ? 'text-amber-400' : 'text-red-400'} />
          <MetricCard icon={<Clock size={14} />} label="Tempo de Ciclo" value={`${(effectiveCycle / 1000).toFixed(2)}s`} color="text-zinc-200" />
          <MetricCard icon={<PackageIcon size={14} />} label="Produção" value={`${station.productsProcessed} un`} color="text-zinc-200" />
          <MetricCard icon={<CheckCircle2 size={14} />} label="Peças Boas" value={`${station.goodParts}`} color="text-emerald-400" />
          <MetricCard icon={<XCircle size={14} />} label="Peças Rejeitadas" value={`${station.rejectedParts}`} color="text-red-400" />
          <MetricCard icon={<Thermometer size={14} />} label="Temperatura" value={station.ovenWarmingUp ? `${station.temperature}°C ↑` : `${station.temperature}°C`} color={
            station.config.type === 'oven'
              ? (station.ovenWarmingUp ? 'text-amber-400' : station.temperature > 200 ? 'text-red-400' : station.temperature >= 175 ? 'text-emerald-400' : 'text-amber-400')
              : station.config.type === 'cooling'
                ? (station.temperature > 28 ? 'text-red-400' : station.temperature >= 15 ? 'text-emerald-400' : 'text-blue-400')
              : station.config.type === 'mixing'
                ? (station.temperature > 65 ? 'text-red-400' : station.temperature >= 50 ? 'text-amber-400' : 'text-zinc-200')
              : station.config.type === 'molding'
                ? (station.temperature > 75 ? 'text-red-400' : station.temperature >= 55 ? 'text-amber-400' : 'text-zinc-200')
              : station.config.type === 'packaging'
                ? (station.temperature > 55 ? 'text-red-400' : station.temperature >= 40 ? 'text-amber-400' : 'text-zinc-200')
              : station.temperature > 55 ? 'text-red-400' : station.temperature >= 40 ? 'text-amber-400' : 'text-zinc-200'
          } />
          <MetricCard icon={<Zap size={14} />} label="Potência Atual" value={`${station.currentPowerKw.toFixed(1)} kW`} color={station.currentPowerKw === 0 ? 'text-zinc-600' : station.wearLevel >= 80 ? 'text-red-400' : station.wearLevel >= 50 ? 'text-amber-400' : 'text-emerald-400'} />
          <MetricCard icon={<Zap size={14} />} label="Energia Total" value={`${station.energyConsumption.toFixed(2)} kWh`} color="text-zinc-400" />
          <MetricCard icon={<Layers size={14} />} label="Fila (WIP)" value={`${station.buffer.length + (station.currentProduct ? 1 : 0)}`} color={station.buffer.length >= station.maxBufferSize ? 'text-red-400' : station.buffer.length > 0 ? 'text-amber-400' : 'text-zinc-400'} />
          
          {/* Confiabilidade (MTBF/MTTR) */}
          <MetricCard icon={<Activity size={14} />} label="MTBF (Conf.)" value={`${station.mtbf.toFixed(1)}s`} color="text-sky-400" />
          <MetricCard icon={<Clock size={14} />} label="MTTR (Reparo)" value={`${station.mttr.toFixed(1)}s`} color="text-orange-400" />
          <MetricCard icon={<AlertTriangle size={14} />} label="Falhas" value={`${station.failureCount}x`} color="text-zinc-400" />
          
          {/* Custos Operacionais Reais */}
          <MetricCard icon={<svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>} label="Custo Energia" value={`R$ ${station.energyCost.toFixed(2)}`} color="text-zinc-300" />
          <MetricCard icon={<svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>} label="Custo Maint." value={`R$ ${station.maintenanceCost.toFixed(2)}`} color="text-blue-300" />
          <MetricCard icon={<svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>} label="Custo Scrap" value={`R$ ${station.scrapCost.toFixed(2)}`} color="text-red-400" />
          <MetricCard icon={<svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>} label="Custo Inativ." value={`R$ ${station.downtimeCost.toFixed(2)}`} color="text-orange-400" />
          
          <MetricCard icon={<svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>} label="Custo Total" value={`R$ ${station.totalCost.toFixed(2)}`} color="text-amber-400 font-bold" />
          <div className="col-span-1 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2 flex flex-col justify-center text-[10px]">
            <div className="flex justify-between items-center">
              <span className="text-zinc-400 font-medium">Prev:</span>
              <span className="font-mono font-bold text-emerald-400">{station.preventiveMaintCount}x</span>
            </div>
            <div className="flex justify-between items-center mt-1">
              <span className="text-zinc-400 font-medium">Corr:</span>
              <span className="font-mono font-bold text-red-400">{station.correctiveMaintCount}x</span>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <BarCard label="Desgaste" value={station.wearLevel} max={100} unit="%" color={station.wearLevel >= 80 ? 'bg-red-500' : station.wearLevel >= 50 ? 'bg-amber-500' : 'bg-emerald-500'} />
          <BarCard
            label="Manutenção"
            value={Math.min(100, ((station.elapsed - station.lastMaintenanceAt) / station.maintenanceInterval) * 100)}
            max={100}
            unit="%"
            color={isMaintenanceDue ? 'bg-red-500' : 'bg-emerald-500'}
            warning={isMaintenanceDue ? 'Manutenção em atraso' : `Próx. em ${formatInterval(station.maintenanceInterval - (station.elapsed - station.lastMaintenanceAt))}`}
          />
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-zinc-600">
                <Clock size={12} /> Ajuste de Ciclo
              </div>
              <span className="font-mono text-xs text-zinc-500 tabular-nums">{multiplier.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.25"
              max="3"
              step="0.05"
              value={multiplier}
              onChange={e => setMultiplier(parseFloat(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-zinc-800 accent-emerald-500"
            />
            <div className="mt-1 flex justify-between text-[10px] text-zinc-600">
              <span>0.25x</span><span>1x (padrão)</span><span>3x</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FIXED_PRESETS.map(m => (
              <button
                key={m}
                onClick={() => setMultiplier(m)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-xs transition-all duration-150 active:scale-[0.97] ${
                  Math.abs(multiplier - m) < 0.01
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-zinc-700 bg-zinc-800/50 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                }`}
              >{m}x</button>
            ))}
          </div>
        </div>

        {/* Configurações de Manutenção e Automação */}
        <div className="mt-4 border-t border-zinc-800/80 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-zinc-500">
              <WrenchIcon size={12} /> Automação de Manutenção
            </div>
            
            <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={station.useGlobalMaintenance}
                onChange={e => setStationUseGlobalMaintenance(idx, e.target.checked)}
                className="h-3.5 w-3.5 rounded border-zinc-700 bg-zinc-800 text-emerald-500 accent-emerald-500"
              />
              <span>Usar Limites Globais</span>
            </label>
          </div>

          {station.useGlobalMaintenance ? (
            <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-2.5 text-center font-mono text-[11px] text-zinc-500">
              {simulation.config.autoMaintenance ? (
                <span>Manutenção Global Ativa: Desgaste &gt;= <strong className="text-emerald-400 font-semibold">{simulation.config.autoMaintenanceThreshold}%</strong></span>
              ) : (
                <span className="text-amber-400/80">A automação global de manutenção está desativada no controle geral.</span>
              )}
            </div>
          ) : (
            <div className="space-y-3 animate-slide-up rounded-lg border border-zinc-800 bg-zinc-900/10 p-3">
              {/* Políticas */}
              <div>
                <p className="mb-1.5 text-[10px] uppercase tracking-wider text-zinc-600 font-medium">Política de Manutenção</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'AUTO', label: 'AUTO', desc: 'Por Regras' },
                    { id: 'SCHEDULED', label: 'SCHED', desc: 'Tempo Fixo' },
                    { id: 'MANUAL', label: 'MANUAL', desc: 'Desativado' },
                  ].map(policy => (
                    <button
                      key={policy.id}
                      onClick={() => setStationMaintenancePolicy(idx, policy.id as any)}
                      className={`flex flex-col cursor-pointer items-center justify-center rounded-lg border py-1.5 text-center transition-all duration-150 active:scale-[0.97] ${
                        station.maintenancePolicy === policy.id
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                          : 'border-zinc-800 bg-zinc-800/20 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
                      }`}
                    >
                      <span className="text-xs font-semibold">{policy.label}</span>
                      <span className="text-[8px] opacity-60">{policy.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Se SCHEDULED */}
              {station.maintenancePolicy === 'SCHEDULED' && (
                <div className="space-y-1.5 animate-slide-up">
                  <div className="flex justify-between items-center text-[10px] text-zinc-500">
                    <span className="uppercase tracking-wider font-medium">Intervalo de Tempo Planejado</span>
                    <span className="font-mono text-xs font-bold text-emerald-400">{station.scheduledInterval}s</span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="300"
                    step="5"
                    value={station.scheduledInterval}
                    onChange={e => setStationScheduledInterval(idx, parseInt(e.target.value))}
                    className="h-1 w-full cursor-pointer appearance-none rounded-full bg-zinc-800 accent-emerald-500"
                  />
                </div>
              )}

              {/* Se AUTO (Regras) */}
              {station.maintenancePolicy === 'AUTO' && (
                <div className="space-y-3 animate-slide-up">
                  <div className="flex items-center justify-between border-b border-zinc-800/80 pb-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-zinc-600 font-medium">Operador Lógico</span>
                    <div className="flex rounded-md bg-zinc-800/40 p-0.5 border border-zinc-800">
                      {(['ANY', 'ALL'] as const).map(mode => (
                        <button
                          key={mode}
                          onClick={() => setStationMaintenanceMode(idx, mode)}
                          className={`cursor-pointer rounded px-2.5 py-1 font-mono text-[9px] font-bold transition-all duration-150 ${
                            station.maintenanceMode === mode
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
                          }`}
                        >
                          {mode === 'ANY' ? 'ANY (OR)' : 'ALL (AND)'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Lista de regras */}
                  <div className="space-y-2.5">
                    {station.maintenanceRules.map(rule => {
                      const isTime = rule.type === 'time'
                      const isWear = rule.type === 'wear'

                      // Limites dinâmicos
                      const minLimit = isWear ? 30 : isTime ? 30 : config.type === 'cooling' ? 10 : 100
                      const maxLimit = isWear ? 95 : isTime ? 95 : config.type === 'cooling' ? 45 : 220
                      const unit = isWear ? '%' : isTime ? '%' : '°C'
                      const title = isWear ? 'Desgaste' : isTime ? 'Tempo Limite' : 'Temperatura'

                      return (
                        <div key={rule.type} className="space-y-1 rounded border border-zinc-800/50 bg-zinc-900/20 p-2">
                          <div className="flex items-center justify-between">
                            <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-zinc-300">
                              <input
                                type="checkbox"
                                checked={rule.enabled}
                                onChange={e => updateStationMaintenanceRule(idx, rule.type, e.target.checked, rule.limit)}
                                className="h-3 w-3 rounded border-zinc-700 bg-zinc-800 text-emerald-500 accent-emerald-500"
                              />
                              <span>Gatilho por {title}</span>
                            </label>
                            {rule.enabled && (
                              <span className="font-mono text-[10px] font-bold text-emerald-400">{rule.limit}{unit}</span>
                            )}
                          </div>
                          {rule.enabled && (
                            <input
                              type="range"
                              min={minLimit}
                              max={maxLimit}
                              step="1"
                              value={rule.limit}
                              onChange={e => updateStationMaintenanceRule(idx, rule.type, true, parseFloat(e.target.value))}
                              className="h-1 w-full cursor-pointer appearance-none rounded-full bg-zinc-800 accent-emerald-500"
                            />
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 flex gap-2">
          <button
            onClick={() => setMultiplier(1)}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-xs text-zinc-400 transition-all duration-150 hover:border-zinc-600 hover:text-zinc-200 active:scale-[0.97]"
          >
            <RotateCcw size={12} />
            Padrão ({(station.config.cycleTime / 1000).toFixed(1)}s)
          </button>
          <button
            onClick={() => performMaintenance(idx)}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-medium transition-all duration-150 active:scale-[0.97] ${
              isMaintenanceDue
                ? 'border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20'
                : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
            }`}
          >
            <WrenchIcon size={12} />
            {isMaintenanceDue ? 'Realizar Manutenção' : 'Fazer Manutenção'}
          </button>
        </div>

        {station.status === 'fault' && station.faultMessage && (
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-red-500/5 px-3 py-2.5">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-red-400" />
            <div>
              <div className="text-xs font-medium text-red-300">Falha ativa</div>
              <div className="font-mono text-[11px] text-zinc-500">{station.faultMessage}</div>
            </div>
          </div>
        )}

        <div className="mt-5">
          <div className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-zinc-600">
            <ClipboardList size={12} /> Histórico de Eventos
          </div>
          <EventTimeline events={stationHistory} />
        </div>
      </div>
    </div>
  )
}

function formatElapsed(ms: number): string {
  const sec = Math.floor(ms / 1000)
  const min = Math.floor(sec / 60)
  const s = sec % 60
  return `${min.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

function MetricCard({ icon, label, value, color }: { icon: ReactNode; label: string; value: string; color: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-[var(--color-border)] bg-zinc-800/20 p-3">
      <div className="text-zinc-500">{icon}</div>
      <div className="min-w-0">
        <div className={`font-mono text-sm font-bold tabular-nums ${color}`}>{value}</div>
        <div className="text-[10px] uppercase tracking-wider text-zinc-600">{label}</div>
      </div>
    </div>
  )
}

function BarCard({ label, value, max, unit, color, warning }: { label: string; value: number; max: number; unit: string; color: string; warning?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-zinc-800/20 p-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wider text-zinc-600">{label}</span>
        <span className={`font-mono text-xs font-bold tabular-nums ${color.includes('red') ? 'text-red-400' : color.includes('amber') ? 'text-amber-400' : 'text-emerald-400'}`}>
          {Math.round(value)}{unit}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.max(pct, 2)}%` }} />
      </div>
      {warning && <div className="mt-1 font-mono text-[9px] text-zinc-600">{warning}</div>}
    </div>
  )
}

function getIconBg(type: string): string {
  const map: Record<string, string> = {
    mixing: 'bg-indigo-500/10 text-indigo-400',
    molding: 'bg-violet-500/10 text-violet-400',
    oven: 'bg-red-500/10 text-red-400',
    cooling: 'bg-cyan-500/10 text-cyan-400',
    packaging: 'bg-amber-500/10 text-amber-400',
    palletizing: 'bg-emerald-500/10 text-emerald-400',
  }
  return map[type] || 'bg-zinc-800 text-zinc-400'
}

function formatInterval(ms: number): string {
  if (ms <= 0) return 'agora'
  const min = Math.floor(ms / 60000)
  if (min < 60) return `${min}min`
  return `${Math.floor(min / 60)}h${min % 60}min`
}

const eventIconMap: Record<StationEventType, ReactNode> = {
  fault_start: <AlertTriangle size={13} />,
  fault_end: <CheckCircle2 size={13} />,
  blocked_start: <Ban size={13} />,
  blocked_end: <CheckCircle2 size={13} />,
  maintenance: <WrenchIcon size={13} />,
  recovery: <Activity size={13} />,
}

const eventLabelMap: Record<StationEventType, string> = {
  fault_start: 'Falha',
  fault_end: 'Falha Resolvida',
  blocked_start: 'Bloqueio',
  blocked_end: 'Bloqueio Resolvido',
  maintenance: 'Manutenção',
  recovery: 'Recuperação',
}

type DisplayEvent = {
  id: string
  type: StationEventType
  label: string
  elapsedAt: number
  timestamp: number
  message: string
  durationMs: number | null
  active: boolean
}

function processEvents(events: StationEvent[]): DisplayEvent[] {
  const sorted = [...events].reverse()
  const result: DisplayEvent[] = []
  const faultStack: StationEvent[] = []
  const blockedStack: StationEvent[] = []

  function pushDisplay(
    type: StationEventType,
    elapsedAt: number,
    timestamp: number,
    message: string,
    durationMs: number | null,
    active: boolean,
    id: string,
  ) {
    result.push({ id, type, label: eventLabelMap[type] || type, elapsedAt, timestamp, message, durationMs, active })
  }

  for (const evt of sorted) {
    switch (evt.type) {
      case 'fault_start':
        faultStack.push(evt)
        break
      case 'blocked_start':
        blockedStack.push(evt)
        break
      case 'fault_end': {
        const start = faultStack.pop()
        if (start) {
          pushDisplay('fault_start', start.elapsedAt, start.timestamp, start.message, evt.elapsedAt - start.elapsedAt, false, start.id)
        }
        break
      }
      case 'blocked_end': {
        const start = blockedStack.pop()
        if (start) {
          pushDisplay('blocked_start', start.elapsedAt, start.timestamp, start.message, evt.elapsedAt - start.elapsedAt, false, start.id)
        }
        break
      }
      default:
        pushDisplay(evt.type, evt.elapsedAt, evt.timestamp, evt.message, null, false, evt.id)
    }
  }

  for (const evt of faultStack) {
    pushDisplay('fault_start', evt.elapsedAt, evt.timestamp, evt.message, null, true, evt.id)
  }
  for (const evt of blockedStack) {
    pushDisplay('blocked_start', evt.elapsedAt, evt.timestamp, evt.message, null, true, evt.id)
  }

  result.sort((a, b) => b.timestamp - a.timestamp)
  return result
}

function EventTimeline({ events }: { events: StationEvent[] }) {
  const displayEvents = processEvents(events)

  if (displayEvents.length === 0) {
    return (
      <div className="py-3 text-center font-mono text-[11px] text-zinc-700">
        Nenhum evento registrado ainda
      </div>
    )
  }

  return (
    <div className="max-h-52 overflow-y-auto">
      <div className="relative space-y-0">
        {displayEvents.slice(0, 30).map((evt, i) => (
          <EventRow key={evt.id} evt={evt} isFirst={i === 0} />
        ))}
      </div>
    </div>
  )
}

function EventRow({ evt, isFirst }: { evt: DisplayEvent; isFirst: boolean }) {
  const icon = eventIconMap[evt.type] || <Activity size={13} />

  const colorMap: Record<string, string> = {
    fault_start: 'border-red-500/30 bg-red-500/10 text-red-400',
    blocked_start: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
    fault_end: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
    blocked_end: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
    maintenance: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
    recovery: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  }

  const barColor = evt.type.startsWith('fault')
    ? 'bg-red-500/40'
    : evt.type.startsWith('blocked')
      ? 'bg-amber-500/40'
      : 'bg-emerald-500/40'

  return (
    <div className="relative flex items-start gap-3 pb-3 pl-5">
      {!isFirst && (
        <div className={`absolute left-[11px] top-0 h-full w-px ${barColor}`} />
      )}

      <div className={`absolute left-[5px] top-[2px] flex h-3 w-3 items-center justify-center rounded-full border ${colorMap[evt.type] || 'border-zinc-700 bg-zinc-800 text-zinc-500'}`}>
        {icon}
      </div>

      <div className={`min-w-0 flex-1 rounded-lg border px-3 py-2 ${evt.active ? 'ring-1 ring-red-500/30' : ''} ${colorMap[evt.type] ? colorMap[evt.type].replace(/text-\w+-\d+/, 'text-zinc-200').replace(/bg-\w+-\d+\/\d+/, 'bg-zinc-800/30') : 'border-zinc-800 bg-zinc-800/10'}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className={`text-[11px] font-semibold ${evt.active ? 'text-red-300' : 'text-zinc-100'}`}>
              {evt.label}
            </span>
            {evt.active && (
              <span className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-500/10 px-1.5 font-mono text-[8px] font-bold uppercase tracking-wider text-red-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                Ativo
              </span>
            )}
          </div>
          <span className="shrink-0 font-mono text-[9px] text-zinc-600 tabular-nums">
            {formatElapsed(evt.elapsedAt)}
          </span>
        </div>
        <div className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">
          {evt.message}
        </div>
        {evt.durationMs !== null && (
          <div className="mt-1 flex items-center gap-1 font-mono text-[9px] text-zinc-600">
            <Clock size={9} />
            <span className="tabular-nums">{formatDuration(evt.durationMs)}</span>
          </div>
        )}
      </div>
    </div>
  )
}

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  if (min > 0) return `${min}m ${sec}s`
  return `${sec}s`
}
