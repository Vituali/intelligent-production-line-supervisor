import { useFactoryStore } from '../../store/factory-store'
import { useMetricsStore } from '../../store/metrics-store'
import { Card } from '../ui/Card'
import { DollarSign, ShieldAlert, Sparkles, AlertTriangle } from 'lucide-react'

export function FinancialPanel() {
  const stations = useFactoryStore(s => s.simulation.stations)
  const metrics = useMetricsStore(s => s.current)

  // Totais Acumulados
  const totalEnergyCost = stations.reduce((acc, s) => acc + s.energyCost, 0)
  const totalMaintCost = stations.reduce((acc, s) => acc + s.maintenanceCost, 0)
  const totalScrapCost = stations.reduce((acc, s) => acc + s.scrapCost, 0)
  const grandTotalCost = totalEnergyCost + totalMaintCost + totalScrapCost

  const preventiveCount = stations.reduce((acc, s) => acc + s.preventiveMaintCount, 0)
  const correctiveCount = stations.reduce((acc, s) => acc + s.correctiveMaintCount, 0)

  // Custo por peça boa produzida
  const costPerGoodUnit = metrics.totalProduced > 0 ? grandTotalCost / metrics.totalProduced : 0

  // Projeção teórica: E se operássemos apenas com Corretiva (sem Preventiva)?
  // Sem preventiva, as falhas cresceriam exponencialmente. Projetamos o cenário fictício para comparação de TCC.
  const estimatedCorretivaOnlyCost = (() => {
    // Estimativa: cada corretiva custaria R$ 1500 + desperdício de refugo adicional decorrente do desgaste alto
    const projectedFailures = Math.max(correctiveCount * 2.5, preventiveCount * 0.6 + correctiveCount)
    const maintCostProj = projectedFailures * 1500
    const scrapCostProj = totalScrapCost * 1.8 // Desgaste geraria 80% mais defeito
    return totalEnergyCost + maintCostProj + scrapCostProj
  })()

  const projectedCostPerGoodUnitCorrective = metrics.totalProduced > 0 ? estimatedCorretivaOnlyCost / metrics.totalProduced : 0
  const savings = Math.max(0, estimatedCorretivaOnlyCost - grandTotalCost)
  const savingsPct = estimatedCorretivaOnlyCost > 0 ? (savings / estimatedCorretivaOnlyCost) * 100 : 0

  return (
    <Card title="Financeiro & Eficiência da Manutenção" icon={<DollarSign size={14} />}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Coluna 1: Métricas Financeiras Atuais */}
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/20 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">Custos Atuais Acumulados</p>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500">Energia (kWh):</span>
              <span className="font-mono text-zinc-300 font-semibold">R$ {totalEnergyCost.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500">Manutenção (Ações):</span>
              <span className="font-mono text-blue-400 font-semibold">R$ {totalMaintCost.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500">Descarte / Refugo (Scrap):</span>
              <span className="font-mono text-red-400 font-semibold">R$ {totalScrapCost.toFixed(2)}</span>
            </div>
            <div className="border-t border-zinc-850 pt-2 flex items-center justify-between">
              <span className="text-xs font-bold text-white">Custo Total:</span>
              <span className="font-mono text-base font-bold text-amber-400">R$ {grandTotalCost.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Coluna 2: Custo Unitário */}
        <div className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/20 p-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">Custo Médio por Peça Boa</p>
            <div className="mt-2 font-mono text-3xl font-extrabold text-emerald-400">
              R$ {costPerGoodUnit.toFixed(2)}
              <span className="text-xs text-zinc-500 font-normal ml-1">/ unidade</span>
            </div>
            <p className="mt-2 text-[10px] text-zinc-500 leading-normal">
              Representa o custo total (energia, reposições e desperdício) diluído nas peças boas finalizadas pela paletização.
            </p>
          </div>
          
          <div className="mt-3 flex items-center gap-4 text-[10px] border-t border-zinc-850 pt-2 font-mono">
            <div className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-zinc-400">Prev.: <strong className="text-emerald-400">{preventiveCount}x</strong></span>
            </div>
            <div className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              <span className="text-zinc-400">Corr.: <strong className="text-red-400">{correctiveCount}x</strong></span>
            </div>
          </div>
        </div>

        {/* Coluna 3: Estudo de Caso / Comparativo de TCC */}
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400 flex items-center gap-1">
                <Sparkles size={11} /> Impacto da Manutenção
              </p>
              {savings > 0 && (
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-400">
                  -{savingsPct.toFixed(0)}% Custos
                </span>
              )}
            </div>
            
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-400">Custo com Preventiva:</span>
                <span className="font-mono text-emerald-400 font-bold">R$ {costPerGoodUnit.toFixed(2)}/un</span>
              </div>
              <div className="flex justify-between border-b border-zinc-800/60 pb-1.5">
                <span className="text-zinc-400 flex items-center gap-1">
                  <ShieldAlert size={11} className="text-red-400" /> Se apenas Corrigisse:
                </span>
                <span className="font-mono text-red-400 font-bold">R$ {projectedCostPerGoodUnitCorrective.toFixed(2)}/un</span>
              </div>
            </div>
          </div>

          <div className="mt-3 bg-zinc-950/40 rounded-lg p-2 flex items-start gap-1.5">
            <AlertTriangle size={12} className="text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[9px] text-zinc-500 leading-normal">
              {savings > 0 ? (
                <span>A estratégia de preventiva evitou um custo extra estimado de <strong className="text-emerald-400">R$ {savings.toFixed(2)}</strong> em paradas catastróficas e quebra de componentes.</span>
              ) : (
                <span>Aguardando produção de peças para realizar o cálculo comparativo.</span>
              )}
            </p>
          </div>
        </div>

      </div>
    </Card>
  )
}
