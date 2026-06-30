import { useCallback } from 'react'
import { useSimulation } from './hooks/useSimulation'
import { OverviewPanel } from './components/dashboard/OverviewPanel'
import { StationPanel } from './components/dashboard/StationPanel'
import { MetricsGrid } from './components/dashboard/MetricsGrid'
import { OEEIndicator } from './components/dashboard/OEEIndicator'
import { ProductionChart } from './components/dashboard/ProductionChart'
import { AlertsFeed } from './components/dashboard/AlertsFeed'
import { AlarmBanner } from './components/dashboard/AlarmBanner'
import { ProductionLossCard } from './components/dashboard/ProductionLossCard'
import { WearOverview } from './components/dashboard/WearOverview'
import { FinancialPanel } from './components/dashboard/FinancialPanel'
import { FactoryView2D } from './components/factory-view/FactoryView2D'
import { ControlPanel } from './components/controls/ControlPanel'
import { FaultInjector } from './components/controls/FaultInjector'
import { StationConfigPanel } from './components/controls/StationConfigPanel'
import { Card } from './components/ui/Card'
import { Activity, Monitor, Info, Maximize2 } from 'lucide-react'

export default function App() {
  useSimulation()

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
    } else {
      document.exitFullscreen().catch(() => {})
    }
  }, [])

  return (
    <div className="min-h-screen bg-black text-zinc-100 selection:bg-emerald-500/20">
      <AlarmBanner />

      <header className="sticky top-0 z-50 border-b border-[var(--color-border)] bg-black/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10">
              <Monitor size={18} className="text-emerald-400" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-white">Supervisório de Linha de Produção</h1>
              <p className="font-mono text-[10px] text-zinc-600">TCC — Engenharia Mecatrônica</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={toggleFullscreen}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/50 px-2.5 py-1.5 text-[10px] text-zinc-500 transition-colors hover:border-zinc-600 hover:text-zinc-300 active:scale-[0.97]"
              title="Tela cheia (NOC mode)"
            >
              <Maximize2 size={12} />
              NOC
            </button>
            <span className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-600">
              <Activity size={10} className="text-emerald-400" />
              Simulação em tempo real
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-6 py-5">
        <OverviewPanel />
        <ControlPanel />
        <FinancialPanel />
        <WearOverview />

        <div className="grid grid-cols-4 gap-4">
          <div className="col-span-3 space-y-4 self-start">
            <FactoryView2D />
            
            <div className="grid grid-cols-3 gap-4">
              <OEEIndicator />
              <div className="col-span-2">
                <ProductionChart />
              </div>
            </div>

            <MetricsGrid />
          </div>
          <div className="space-y-4">
            <ProductionLossCard />
            <AlertsFeed />
            <Card icon={<Info size={14} />} title="Sobre">
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between font-mono text-zinc-600">
                  <span>Estações</span>
                  <span className="text-zinc-400">6</span>
                </div>
                <div className="flex items-center justify-between font-mono text-zinc-600">
                  <span>Produto</span>
                  <span className="text-zinc-400">Biscoitos</span>
                </div>
                <div className="flex items-center justify-between font-mono text-zinc-600">
                  <span>Status</span>
                  <span className="flex items-center gap-1 text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Online
                  </span>
                </div>
                <p className="mt-3 border-t border-[var(--color-border)] pt-3 text-zinc-600 leading-relaxed">
                  Clique em uma estação para ver relatório completo. Pressione <span className="text-zinc-400">NOC</span> para tela cheia.
                </p>
              </div>
            </Card>
          </div>
        </div>

        <StationPanel />
        <FaultInjector />
      </main>

      <StationConfigPanel />
    </div>
  )
}
