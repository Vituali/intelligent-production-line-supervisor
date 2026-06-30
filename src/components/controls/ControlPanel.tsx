import { useState } from 'react'
import { useFactoryStore } from '../../store/factory-store'
import { useMetricsStore } from '../../store/metrics-store'
import { useStationHistoryStore } from '../../store/station-history-store'
import type { StationEvent } from '../../store/station-history-store'
import { Card } from '../ui/Card'
import { Play, Square, RotateCcw, Zap, Settings2, Wrench, Share2, Check, Gauge, FlameKindling } from 'lucide-react'

export function ControlPanel() {
  const simulation = useFactoryStore(s => s.simulation)
  const start = useFactoryStore(s => s.start)
  const stop = useFactoryStore(s => s.stop)
  const reset = useFactoryStore(s => s.reset)
  const setSpeed = useFactoryStore(s => s.setSpeed)
  const performGeneralMaintenance = useFactoryStore(s => s.performGeneralMaintenance)
  const metrics = useMetricsStore(s => s.current)
  const [copied, setCopied] = useState(false)

  const handleExportForAI = () => {
    const eventsList = useStationHistoryStore.getState().events
    
    const reportData = {
      timestamp: new Date().toISOString(),
      tempo_simulacao_segundos: Math.round(simulation.elapsed / 1000),
      configuracao: {
        chance_falha: simulation.config.baseFaultChance,
        chance_defeito: simulation.config.baseDefectChance,
        multiplicador_desgaste: simulation.config.wearMultiplier,
        manutencao_auto_desgaste: simulation.config.autoMaintenanceWear,
        manutencao_auto_tempo: simulation.config.autoMaintenanceTime,
        limite_manutencao_auto: simulation.config.autoMaintenanceThreshold
      },
      indicadores_globais: {
        oee_percent: metrics.oee,
        disponibilidade_percent: metrics.availability,
        performance_percent: metrics.performance,
        qualidade_percent: metrics.quality,
        throughput_un_min: metrics.throughput,
        takt_time_segundos: metrics.taktTime,
        total_produzido: metrics.totalProduced,
        total_defeitos: metrics.totalDefects,
      },
      estacoes: simulation.stations.map((st, index) => {
        const elapsed = st.elapsed || 1
        const cycleTime = st.cycleTimeOverride ?? st.config.cycleTime
        
        // Cálculos de OEE individual por máquina
        const disponibilidade = Math.max(0, 1 - st.totalDowntime / elapsed)
        const performance = cycleTime > 0 ? Math.min(1, (st.productsProcessed * cycleTime) / elapsed) : 0
        const qualidade = st.productsProcessed > 0 ? st.goodParts / st.productsProcessed : 1
        const oee = disponibilidade * performance * qualidade

        // Filtrar falhas específicas para esta máquina
        const stationEvents = eventsList.filter((e: StationEvent) => e.station === st.config.type)
        const failures = []
        let lastFaultStart = null
        for (let i = stationEvents.length - 1; i >= 0; i--) {
          const e = stationEvents[i]
          if (e.type === 'fault_start') {
            lastFaultStart = e.elapsedAt
          } else if (e.type === 'fault_end' && lastFaultStart !== null) {
            failures.push({
              mensagem: e.message,
              duracao_segundos: Math.round((e.elapsedAt - lastFaultStart) / 1000)
            })
            lastFaultStart = null
          }
        }
        // Se ainda estiver ativa
        if (st.status === 'fault' && lastFaultStart !== null) {
          failures.push({
            mensagem: st.faultMessage,
            duracao_segundos: Math.round((st.elapsed - lastFaultStart) / 1000),
            ativa: true
          })
        }

        return {
          id: index + 1,
          tipo: st.config.type,
          nome: st.config.label,
          ciclo_padrao_ms: st.config.cycleTime,
          ciclo_ajustado_ms: cycleTime,
          status: st.status,
          bloqueado: st.blocked,
          motivo_bloqueio: st.blockedReason,
          pecas_processadas: st.productsProcessed,
          pecas_boas: st.goodParts,
          pecas_rejeitadas: st.rejectedParts,
          desgaste_percent: Math.round(st.wearLevel),
          temperatura_celsius: st.temperature,
          forno_aquecendo: st.config.type === 'oven' ? st.ovenWarmingUp : undefined,
          tempo_total_parado_ms: Math.round(st.totalDowntime),
          consumo_total_kwh: parseFloat(st.energyConsumption.toFixed(3)),
          potencia_atual_kw: st.currentPowerKw,
          custo_energia_rs: st.energyCost,
          custo_manutencao_rs: st.maintenanceCost,
          custo_descarte_rs: st.scrapCost,
          custo_inatividade_rs: st.downtimeCost,
          custo_total_rs: st.totalCost,
          total_manutencoes_preventivas: st.preventiveMaintCount,
          total_manutencoes_corretivas: st.correctiveMaintCount,
          mtbf_segundos: Math.round(st.mtbf),
          mttr_segundos: Math.round(st.mttr),
          buffer_ocupacao: st.buffer ? st.buffer.length : 0,
          buffer_capacidade_maxima: 3,
          metricas_oee: {
            oee_percent: Math.round(oee * 10000) / 100,
            disponibilidade_percent: Math.round(disponibilidade * 10000) / 100,
            performance_percent: Math.round(performance * 10000) / 100,
            qualidade_percent: Math.round(qualidade * 10000) / 100
          },
          historico_falhas: failures
        }
      }),
      eventos: eventsList.map((e: StationEvent) => ({
        id: e.id,
        estacao: e.station,
        tipo: e.type,
        timestamp_abs: new Date(e.timestamp).toISOString(),
        elapsed_ms: e.elapsedAt,
        mensagem: e.message
      }))
    }

    navigator.clipboard.writeText(JSON.stringify(reportData, null, 2))
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
  }

  const updateConfig = useFactoryStore(s => s.updateConfig)
  const setSimulationMode = useFactoryStore(s => s.setSimulationMode)
  const [showConfig, setShowConfig] = useState(false)
  const currentMode = simulation.config.simulationMode

  return (
    <Card title="Controle da Linha" icon={<Settings2 size={14} />}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          {simulation.running ? (
            <button
              onClick={stop}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 transition-all duration-150 hover:bg-red-500/20 active:scale-[0.97]"
            >
              <Square size={14} className="fill-red-400" />
              Parar
            </button>
          ) : (
            <button
              onClick={start}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-400 transition-all duration-150 hover:bg-emerald-500/20 active:scale-[0.97]"
            >
              <Play size={14} className="fill-emerald-400" />
              Iniciar
            </button>
          )}

          <button
            onClick={reset}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800/50 px-4 py-2 text-sm font-medium text-zinc-400 transition-all duration-150 hover:border-zinc-600 hover:text-zinc-200 active:scale-[0.97]"
          >
            <RotateCcw size={14} />
            Reiniciar
          </button>

          <button
            onClick={performGeneralMaintenance}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-400 transition-all duration-150 hover:bg-blue-500/20 active:scale-[0.97]"
          >
            <Wrench size={14} />
            Manutenção Geral
          </button>

          <button
            onClick={handleExportForAI}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-all duration-150 active:scale-[0.97] ${
              copied
                ? 'border-emerald-500/30 bg-emerald-500/20 text-emerald-400'
                : 'border-purple-500/20 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20'
            }`}
          >
            {copied ? <Check size={14} /> : <Share2 size={14} />}
            {copied ? 'Copiado!' : 'Relatório IA (JSON)'}
          </button>

          <button
            onClick={() => setShowConfig(!showConfig)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-all duration-150 active:scale-[0.97] ${
              showConfig
                ? 'border-zinc-500 bg-zinc-800 text-white'
                : 'border-zinc-700 bg-zinc-800/20 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
            }`}
          >
            <Settings2 size={14} />
            {showConfig ? 'Fechar Configurações' : 'Configurações'}
          </button>

          <div className="ml-auto flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Zap size={12} />
              Velocidade
            </label>
            <input
              type="range"
              min="0.25"
              max="4"
              step="0.25"
              value={simulation.speed}
              onChange={e => setSpeed(parseFloat(e.target.value))}
              className="h-1 w-20 cursor-pointer appearance-none rounded-full bg-zinc-800 accent-emerald-500"
            />
            <span className="w-8 font-mono text-sm text-zinc-400 tabular-nums">{simulation.speed}x</span>
          </div>
        </div>

        {showConfig && (
          <div className="space-y-4 rounded-xl border border-[var(--color-border)] bg-zinc-900/30 p-4 animate-slide-up">
            {/* Seletor de Modo */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-zinc-500">Modo de Simulação</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  id="sim-mode-normal"
                  onClick={() => setSimulationMode('normal')}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-all duration-150 ${
                    currentMode === 'normal'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : 'border-zinc-700 bg-zinc-800/30 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  <Gauge size={15} className="shrink-0" />
                  <div>
                    <p className="text-xs font-medium">Normal</p>
                    <p className="text-[10px] opacity-60">Falha 0.01% · Defeito 1%</p>
                  </div>
                </button>
                <button
                  id="sim-mode-stress"
                  onClick={() => setSimulationMode('stress')}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-all duration-150 ${
                    currentMode === 'stress'
                      ? 'border-orange-500/40 bg-orange-500/10 text-orange-300'
                      : 'border-zinc-700 bg-zinc-800/30 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  <FlameKindling size={15} className="shrink-0" />
                  <div>
                    <p className="text-xs font-medium">Stress Test</p>
                    <p className="text-[10px] opacity-60">Falha 0.08% · Defeito 8%</p>
                  </div>
                </button>
              </div>
              {currentMode === 'stress' && (
                <p className="mt-1.5 text-[10px] text-orange-400/70">Modo caos: desgaste 3×, manutenção manual, falhas frequentes. Reinicia a simulação.</p>
              )}
            </div>

            <div className="border-t border-zinc-800/60 pt-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-500">Ajuste Fino</p>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-medium text-zinc-300">Frequência Base de Falhas</label>
                      <span className="font-mono text-xs text-zinc-400">
                        {(simulation.config.baseFaultChance * 100).toFixed(4)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.0000"
                      max="0.0010"
                      step="0.00005"
                      value={simulation.config.baseFaultChance}
                      onChange={e => updateConfig({ baseFaultChance: parseFloat(e.target.value) })}
                      className="h-1 w-full cursor-pointer appearance-none rounded-full bg-zinc-800 accent-emerald-500"
                    />
                    <p className="mt-1 text-[10px] text-zinc-500">Chance matemática de quebra a cada frame (tick).</p>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-medium text-zinc-300">Frequência Base de Defeitos</label>
                      <span className="font-mono text-xs text-zinc-400">
                        {(simulation.config.baseDefectChance * 100).toFixed(1)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.00"
                      max="0.15"
                      step="0.005"
                      value={simulation.config.baseDefectChance}
                      onChange={e => updateConfig({ baseDefectChance: parseFloat(e.target.value) })}
                      className="h-1 w-full cursor-pointer appearance-none rounded-full bg-zinc-800 accent-emerald-500"
                    />
                    <p className="mt-1 text-[10px] text-zinc-500">Taxa de erro padrão ajustável que afeta a qualidade das peças.</p>
                  </div>
                </div>

                <div className="space-y-4 border-l border-zinc-800/80 pl-6">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-medium text-zinc-300">Multiplicador de Desgaste</label>
                      <span className="font-mono text-xs text-zinc-400">
                        {simulation.config.wearMultiplier.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.1"
                      max="3.0"
                      step="0.1"
                      value={simulation.config.wearMultiplier}
                      onChange={e => updateConfig({ wearMultiplier: parseFloat(e.target.value) })}
                      className="h-1 w-full cursor-pointer appearance-none rounded-full bg-zinc-800 accent-emerald-500"
                    />
                    <p className="mt-1 text-[10px] text-zinc-500">Acelera ou reduz a taxa de fadiga mecânica das ferramentas.</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-800/40">
                    <div>
                       <label className="text-xs font-medium text-zinc-300 block">Manutenção por Desgaste (Condição)</label>
                       <p className="text-[10px] text-zinc-500">Troca peças preventivamente ao atingir o limite.</p>
                    </div>
                    <button
                      onClick={() => updateConfig({ autoMaintenanceWear: !simulation.config.autoMaintenanceWear })}
                      className={`relative inline-flex h-5 w-9 cursor-pointer items-center rounded-full transition-colors ${
                        simulation.config.autoMaintenanceWear ? 'bg-emerald-500' : 'bg-zinc-800'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          simulation.config.autoMaintenanceWear ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="pt-1">
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-medium text-zinc-300">Limite de Desgaste</label>
                      <span className="font-mono text-xs text-zinc-400">
                        {simulation.config.autoMaintenanceThreshold}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="30"
                      max="90"
                      step="5"
                      disabled={!simulation.config.autoMaintenanceWear}
                      value={simulation.config.autoMaintenanceThreshold}
                      onChange={e => updateConfig({ autoMaintenanceThreshold: parseInt(e.target.value, 10) })}
                      className={`h-1 w-full cursor-pointer appearance-none rounded-full bg-zinc-800 accent-emerald-500 ${
                        !simulation.config.autoMaintenanceWear ? 'opacity-40 cursor-not-allowed' : ''
                      }`}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-800/40">
                    <div>
                       <label className="text-xs font-medium text-zinc-300 block">Manutenção por Tempo (Intervalo)</label>
                       <p className="text-[10px] text-zinc-500">Lubrifica e limpa em intervalos de tempo.</p>
                    </div>
                    <button
                      onClick={() => updateConfig({ autoMaintenanceTime: !simulation.config.autoMaintenanceTime })}
                      className={`relative inline-flex h-5 w-9 cursor-pointer items-center rounded-full transition-colors ${
                        simulation.config.autoMaintenanceTime ? 'bg-emerald-500' : 'bg-zinc-800'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          simulation.config.autoMaintenanceTime ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Ordem de Produção (TCC) */}
                  <div className="border-t border-zinc-800/80 pt-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-xs font-medium text-zinc-300 block">Ativar Ordem de Produção</label>
                        <p className="text-[10px] text-zinc-500">Para a fábrica automaticamente ao atingir o lote meta.</p>
                      </div>
                      <button
                        onClick={() => updateConfig({ workOrderActive: !simulation.config.workOrderActive })}
                        className={`relative inline-flex h-5 w-9 cursor-pointer items-center rounded-full transition-colors ${
                          simulation.config.workOrderActive ? 'bg-emerald-500' : 'bg-zinc-800'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                            simulation.config.workOrderActive ? 'translate-x-4.5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {simulation.config.workOrderActive && (
                      <div className="animate-slide-up">
                        <div className="mb-1.5 flex items-center justify-between">
                          <label className="text-xs font-medium text-zinc-300">Meta do Lote (Peças Boas)</label>
                          <span className="font-mono text-xs font-bold text-emerald-400">
                            {simulation.config.workOrderTarget} un
                          </span>
                        </div>
                        <input
                          type="range"
                          min="10"
                          max="500"
                          step="10"
                          value={simulation.config.workOrderTarget}
                          onChange={e => updateConfig({ workOrderTarget: parseInt(e.target.value, 10) })}
                          className="h-1 w-full cursor-pointer appearance-none rounded-full bg-zinc-800 accent-emerald-500"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}
